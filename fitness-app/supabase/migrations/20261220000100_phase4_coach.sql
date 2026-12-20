begin;

-- One immutable row per exchange. Only coach_archive can create messages.
create table public.coach_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '30 days'),
  unique(user_id,id)
);
create index coach_expiry on public.coach_conversations(expires_at);
create table public.coach_messages (
  user_id uuid not null,
  conversation_id uuid not null,
  position smallint not null check (position between 1 and 20),
  prompt text not null check (length(btrim(prompt)) between 1 and 500),
  topic text not null,
  reply text not null check (length(reply) between 1 and 500),
  primary key(conversation_id,position),
  foreign key(user_id,conversation_id) references public.coach_conversations(user_id,id) on delete cascade
);
create table public.coach_request_usage (
  user_id uuid not null references public.profiles(id) on delete cascade,
  request_id uuid not null,
  started timestamptz not null default clock_timestamp(),
  outcome text not null default 'pending' check(outcome in ('pending','ok','failed','expired')),
  primary key(user_id,request_id)
);
create index coach_usage_recent on public.coach_request_usage(user_id,started);
alter table public.coach_conversations enable row level security;
alter table public.coach_messages enable row level security;
alter table public.coach_request_usage enable row level security;
revoke all on public.coach_conversations, public.coach_messages, public.coach_request_usage from public,anon,authenticated;
grant select,delete on public.coach_conversations to authenticated;
grant select on public.coach_messages to authenticated;
create policy read_chats on public.coach_conversations for select to authenticated
  using (user_id=(select auth.uid()) and expires_at>now());
create policy remove_chats on public.coach_conversations for delete to authenticated
  using (user_id=(select auth.uid()));
create policy read_turns on public.coach_messages for select to authenticated
  using (user_id=(select auth.uid()) and exists
    (select from public.coach_conversations c where c.id=conversation_id and c.user_id=(select auth.uid())));

-- Definer rights only for closed writes to otherwise unwritable tables.
-- Caller identity is always auth.uid(). No client-provided assistant text or role.
create function public.coach_archive(p_turns jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare
  owner_id uuid := auth.uid();
  cid uuid;
  item jsonb;
  n int := 0;
  answer text;
begin
  if owner_id is null or jsonb_typeof(p_turns) is distinct from 'array'
    or jsonb_array_length(p_turns) not between 1 and 20 or pg_column_size(p_turns)>50000
    then raise exception 'Invalid archive'; end if;
  perform pg_advisory_xact_lock(hashtextextended(owner_id::text,41));
  delete from public.coach_conversations where user_id=owner_id and expires_at<=now();
  if (select count(*) from public.coach_conversations where user_id=owner_id)>=10
    then raise exception 'Archive full'; end if;
  insert into public.coach_conversations(user_id) values(owner_id) returning id into cid;
  for item in select jsonb_array_elements(p_turns) loop
    n := n+1;
    if jsonb_typeof(item->'user') is distinct from 'string' or jsonb_typeof(item->'topic') is distinct from 'string'
      or item - 'user' - 'topic' <> '{}'::jsonb then raise exception 'Invalid turn'; end if;
    answer := case item->>'topic'
        when 'urgent' then 'You deserve support right now. Tell a trusted adult and stay with someone safe. If you might hurt yourself or are in immediate danger, contact local emergency services now.'
        when 'pause' then 'Pause for now. There is nothing to make up. Tell a trusted adult about pain, injury or illness and ask a qualified clinician for help. A calendar change cannot tell you when it is safe to resume.'
        when 'support' then 'That sounds hard. Taking a break is okay. You don’t have to handle this alone. Consider talking with a trusted adult or someone who knows you well.'
        when 'refuse' then 'I can help organize existing sessions and review records. I can’t prescribe workouts, diets or combat techniques, or grade your body. Rest is always an option.'
        when 'rest' then 'You can leave the day free. There’s no penalty for resting or leaving a session unfinished.'
        when 'move' then 'You can postpone an upcoming session. Choose an open day that works for you, or leave it alone.'
        when 'weekly' then 'A partial session is a valid record. Rest days count toward your challenge too.'
        when 'schedule' then 'Review your upcoming week below. You can always change dates manually in Training.'
        when 'baseline' then 'Optional observations describe movements you recorded. They cannot measure individual muscle strength.'
        when 'help' then 'Try a weekly review, a schedule preview or a rest day. This synthetic demo understands a few topics and cannot give professional advice.'
        else null end;
    insert into public.coach_messages(user_id,conversation_id,position,prompt,topic,reply)
      values(owner_id,cid,n,item->>'user',item->>'topic',answer);
  end loop;
  return cid;
end $$;

create function public.coach_reserve(p_id uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare u uuid := auth.uid();
begin
  if u is null or p_id is null then return false; end if;
  perform pg_advisory_xact_lock(hashtextextended(u::text,42));
  delete from public.coach_request_usage where user_id=u and started<now()-interval '1 day';
  update public.coach_request_usage set outcome='expired'
    where user_id=u and outcome='pending' and started<now()-interval '10 seconds';
  if exists(select from public.coach_request_usage where user_id=u and (request_id=p_id or outcome='pending'))
    or (select count(*) from public.coach_request_usage where user_id=u and started>now()-interval '1 minute')>=6
    or (select count(*) from public.coach_request_usage where user_id=u)>=60 then return false; end if;
  insert into public.coach_request_usage(user_id,request_id) values(u,p_id);
  return true;
end $$;

create function public.coach_finish(p_id uuid,p_ok boolean) returns void
language sql security definer set search_path='' as $$
  update public.coach_request_usage set outcome=case when p_ok then 'ok' else 'failed' end
    where user_id=auth.uid() and request_id=p_id and outcome='pending';
$$;

create function public.coach_week() returns jsonb language sql stable security invoker set search_path='' as $$
  with owner_week as (
    select date_trunc('week',now() at time zone timezone)::date as first_day,timezone
    from public.profiles where id=auth.uid()
  ), current_challenge as (
    select id from public.challenges where user_id=auth.uid() and status in ('active','completed')
    order by (status='active') desc,start_date desc limit 1
  ), days as (
    select s.plan,s.scheduled_date,w.first_day,l.outcome,
      (l.saved_at at time zone w.timezone)::date between w.first_day and w.first_day+6 as in_week
    from public.training_sessions s join current_challenge c on c.id=s.challenge_id
    cross join owner_week w left join public.session_logs l on l.session_id=s.id and l.user_id=s.user_id
    where s.user_id=auth.uid()
  )
  select jsonb_build_object(
    'completed',count(*) filter(where in_week and outcome='completed'),
    'partial',count(*) filter(where in_week and outcome='partial'),
    'skipped',count(*) filter(where in_week and outcome='skipped'),
    'recovery',count(*) filter(where in_week and outcome='recovery'),
    'planned',count(*) filter(where plan='rest' and scheduled_date between first_day and first_day+6)
  ) from days;
$$;

-- Invoked exclusively by the explicit confirm control. Existing grants and RLS apply.
create function public.coach_confirm(p_challenge uuid,p_kind text,p_session uuid,p_from date,
  p_version timestamptz,p_to date,p_created timestamptz) returns void
language plpgsql security invoker set search_path='' as $$
declare
  u uuid := auth.uid();
  today date;
  s public.training_sessions;
begin
  select (now() at time zone timezone)::date into strict today from public.profiles where id=u;
  if p_created is null or p_created < now()-interval '10 minutes' or p_created>now()+interval '30 seconds'
    or p_to is null or p_to not between today and today+6
    or not exists(select from public.challenges where id=p_challenge and user_id=u and status='active'
      and today between start_date and start_date+length_days-1 and p_to<start_date+length_days)
    then raise exception 'Invalid preview'; end if;
  if p_kind='rest' and p_session is null and p_from is null and p_version is null and p_to=today then
    perform public.schedule_session(u,p_challenge,p_to,'[]'::jsonb);
  elsif p_kind='move' then
    select * into strict s from public.training_sessions
      where user_id=u and challenge_id=p_challenge and id=p_session for update;
    if s.scheduled_date is distinct from p_from or s.updated_at is distinct from p_version
      or s.plan='rest' or p_from<today or p_to<=p_from
      or exists(select from public.session_logs where user_id=u and session_id=s.id)
      then raise exception 'Stale preview'; end if;
    -- The unique challenge/date constraint also handles races with a new booking.
    update public.training_sessions set scheduled_date=p_to,plan='rescheduled' where id=s.id and user_id=u;
  else raise exception 'Invalid action';
  end if;
end $$;

revoke all on function public.coach_archive(jsonb), public.coach_reserve(uuid), public.coach_finish(uuid,boolean), public.coach_week(), public.coach_confirm(uuid,text,uuid,date,timestamptz,date,timestamptz) from public,anon,authenticated;
grant execute on function public.coach_archive(jsonb), public.coach_reserve(uuid), public.coach_finish(uuid,boolean), public.coach_week(), public.coach_confirm(uuid,text,uuid,date,timestamptz,date,timestamptz) to authenticated;
commit;
