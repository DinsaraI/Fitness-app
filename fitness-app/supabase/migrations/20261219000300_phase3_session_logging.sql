begin;

-- Lock one profile for the whole save. A retry cannot restart a finished challenge.
create function public.save_setup(p_user uuid, p_profile jsonb, p_baseline jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  profile public.profiles;
  today date;
begin
  if auth.uid() is distinct from p_user or p_user is null then raise exception 'Unauthorized'; end if;
  select * into strict profile from public.profiles where id = p_user for update;
  today := (now() at time zone profile.timezone)::date;
  if jsonb_typeof(p_profile) is distinct from 'object'
     or jsonb_typeof(p_profile->'goals') is distinct from 'array'
     or jsonb_typeof(p_profile->'equipment') is distinct from 'array'
     or jsonb_typeof(p_profile->'days') is distinct from 'array'
     or p_profile->>'experience' is null then raise exception 'Invalid preferences'; end if;

  insert into public.fitness_preferences (user_id,goals,priority,equipment,preferred_days,time_slot,activities,dislikes)
  values (p_user,array(select jsonb_array_elements_text(p_profile->'goals')),p_profile->>'priority',
    array(select jsonb_array_elements_text(p_profile->'equipment')),array(select jsonb_array_elements_text(p_profile->'days')),
    p_profile->>'time',p_profile->>'activities',p_profile->>'dislikes')
  on conflict (user_id) do update set goals=excluded.goals, priority=excluded.priority, equipment=excluded.equipment,
    preferred_days=excluded.preferred_days, time_slot=excluded.time_slot, activities=excluded.activities, dislikes=excluded.dislikes;

  -- NULL means skip this step. [] explicitly clears it. Unchanged observations keep their date.
  if p_baseline is not null then
    if jsonb_typeof(p_baseline) <> 'array' or jsonb_array_length(p_baseline) > 4 then
      raise exception 'Invalid observations';
    end if;
    delete from public.baseline_records b where b.user_id = p_user
      and not exists (select from jsonb_array_elements(p_baseline) e where e->>'movement' = b.movement_id);
    insert into public.baseline_records as b (user_id,movement_id,variation,repetitions,recorded_on)
    select p_user,e->>'movement',e->>'variation',(e->>'repetitions')::integer,today
      from jsonb_array_elements(p_baseline) e
    on conflict (user_id,movement_id) do update set variation=excluded.variation,
      repetitions=excluded.repetitions, recorded_on=excluded.recorded_on
    where (b.variation,b.repetitions) is distinct from (excluded.variation,excluded.repetitions);
  end if;

  if profile.onboarding_completed_at is null and not exists (select from public.challenges where user_id = p_user) then
    insert into public.challenges (user_id,start_date) values (p_user,today);
  end if;
  update public.profiles set display_name=btrim(p_profile->>'name'), experience=p_profile->>'experience',
    onboarding_completed_at=coalesce(onboarding_completed_at,now()) where id=p_user;
end $$;

-- Only choices explicitly made in Training are scheduled. No generated plan or fixtures.
create function public.schedule_session(p_user uuid,p_challenge uuid,p_date date,p_choices jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  sid uuid;
  rest boolean;
begin
  if auth.uid() is distinct from p_user or p_user is null then raise exception 'Unauthorized'; end if;
  if jsonb_typeof(p_choices) is distinct from 'array' or jsonb_array_length(p_choices) > 7 then
    raise exception 'Invalid selection';
  end if;
  rest := jsonb_array_length(p_choices) = 0;
  insert into public.training_sessions(user_id,challenge_id,scheduled_date,title,category,plan)
  values (p_user,p_challenge,p_date,case when rest then 'Recovery day' else 'My session' end,
    case when rest then 'Planned recovery' else 'Activity' end,case when rest then 'rest' else 'upcoming' end)
  returning id into sid;
  insert into public.session_activities(user_id,session_id,activity_key,label,variation,sort_order)
    select p_user,sid,e->>'key',e->>'name',e->>'variation',n-1
    from jsonb_array_elements(p_choices) with ordinality as choices(e,n);
  return sid;
end $$;

-- Each save is a full snapshot, including unmarked rows. The unique log's outcome
-- IS the displayed session status. There is no second mutable completion flag.
create function public.save_session(p_user uuid,p_session uuid,p_seconds integer,p_outcome text,p_results jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  lid uuid;
  n integer;
  plan text;
begin
  if auth.uid() is distinct from p_user or p_user is null then raise exception 'Unauthorized'; end if;
  select s.plan into strict plan from public.training_sessions s
    where s.id=p_session and s.user_id=p_user for update;
  if plan='rest' and p_outcome not in ('recovery','skipped') then raise exception 'Invalid recovery outcome'; end if;
  select count(*) into n from public.session_activities where session_id=p_session and user_id=p_user;
  if jsonb_typeof(p_results) is distinct from 'array' or jsonb_array_length(p_results) <> n then
    raise exception 'Incomplete activity snapshot';
  end if;

  insert into public.session_logs(user_id,session_id,elapsed_seconds,outcome)
    values (p_user,p_session,p_seconds,p_outcome)
    on conflict (session_id) do update set elapsed_seconds=excluded.elapsed_seconds,outcome=excluded.outcome
    returning id into lid;
  -- Composite foreign keys reject a different session or owner. Duplicate input IDs
  -- also abort the transaction because ON CONFLICT cannot touch a row twice.
  insert into public.activity_logs(user_id,session_id,session_log_id,session_activity_id,repetitions,elapsed_seconds,status)
    select p_user,p_session,lid,(e->>'id')::uuid,(e->>'repetitions')::integer,(e->>'seconds')::integer,e->>'status'
    from jsonb_array_elements(p_results) e
    on conflict (session_log_id,session_activity_id) do update set repetitions=excluded.repetitions,
      elapsed_seconds=excluded.elapsed_seconds,status=excluded.status;
  return lid;
end $$;

revoke all on function public.save_setup(uuid,jsonb,jsonb), public.schedule_session(uuid,uuid,date,jsonb),
  public.save_session(uuid,uuid,integer,text,jsonb) from public,anon,authenticated;
grant execute on function public.save_setup(uuid,jsonb,jsonb), public.schedule_session(uuid,uuid,date,jsonb),
  public.save_session(uuid,uuid,integer,text,jsonb) to authenticated;
commit;
