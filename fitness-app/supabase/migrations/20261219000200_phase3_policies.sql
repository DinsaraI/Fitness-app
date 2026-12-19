begin;

-- All writes use the caller's role. Ownership keys are insert-only, never editable.
do $$
declare t text; owner_column text;
begin
  foreach t in array array['profiles','fitness_preferences','baseline_records','challenges','training_sessions',
    'session_activities','session_logs','activity_logs','muscle_milestones'] loop
    owner_column := case when t = 'profiles' then 'id' else 'user_id' end;
    execute format('grant select on public.%I to authenticated',t);
    execute format('create policy own_read on public.%I for select to authenticated using ((select auth.uid()) = %I)',t,owner_column);
    if t <> 'muscle_milestones' then
      execute format('create policy own_create on public.%I for insert to authenticated with check ((select auth.uid()) = %I)',t,owner_column);
    end if;
    if t in ('profiles','fitness_preferences','baseline_records','training_sessions','session_logs','activity_logs') then
      execute format('create policy own_edit on public.%I for update to authenticated using ((select auth.uid()) = %I) with check ((select auth.uid()) = %I)',t,owner_column,owner_column);
    end if;
  end loop;
end $$;

grant insert (id,timezone), update (display_name,experience,onboarding_completed_at)
  on public.profiles to authenticated;
grant insert (user_id,goals,priority,equipment,preferred_days,time_slot,activities,dislikes),
  update (goals,priority,equipment,preferred_days,time_slot,activities,dislikes)
  on public.fitness_preferences to authenticated;
grant insert (user_id,movement_id,variation,repetitions,recorded_on),
  update (variation,repetitions,recorded_on), delete on public.baseline_records to authenticated;
create policy own_clear on public.baseline_records for delete to authenticated using ((select auth.uid()) = user_id);
grant insert (user_id,start_date) on public.challenges to authenticated;
grant insert (user_id,challenge_id,scheduled_date,category,title,plan), update (scheduled_date,plan)
  on public.training_sessions to authenticated;
grant insert (user_id,session_id,activity_key,label,variation,sort_order) on public.session_activities to authenticated;
grant insert (user_id,session_id,elapsed_seconds,outcome), update (elapsed_seconds,outcome)
  on public.session_logs to authenticated;
grant insert (user_id,session_id,session_log_id,session_activity_id,repetitions,elapsed_seconds,status),
  update (repetitions,elapsed_seconds,status) on public.activity_logs to authenticated;

-- Validate the timezone at first sign-in. Enforce date boundaries for direct API writes too.
create function public.kinetix_check_zone() returns trigger language plpgsql security invoker
set search_path = '' as $$
begin
  if not exists (select from pg_catalog.pg_timezone_names where name = new.timezone) then
    raise exception 'Unknown time zone';
  end if;
  return new;
end $$;
create trigger check_zone before insert or update of timezone on public.profiles
  for each row execute function public.kinetix_check_zone();
revoke all on function public.kinetix_check_zone() from public,anon,authenticated;

create function public.kinetix_check_date() returns trigger language plpgsql security invoker
set search_path = '' as $$
begin
  if not exists (select from public.challenges where id = new.challenge_id and user_id = new.user_id
      and status = 'active' and new.scheduled_date between start_date and start_date + length_days - 1) then
    raise exception 'Unavailable date';
  end if;
  return new;
end $$;
create trigger check_date before insert or update of scheduled_date on public.training_sessions
  for each row execute function public.kinetix_check_date();
revoke all on function public.kinetix_check_date() from public,anon,authenticated;
commit;
