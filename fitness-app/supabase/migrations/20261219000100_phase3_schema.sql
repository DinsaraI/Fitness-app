begin;

-- Fail closed on a name collision. Nothing here drops or replaces an existing object.
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null default '' check (length(display_name) <= 40),
  experience text check (experience in ('Getting started','Returning to training','Regularly active')),
  timezone text not null default 'UTC' check (length(timezone) between 1 and 80),
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (onboarding_completed_at is null or experience is not null)
);

create table public.fitness_preferences (
  user_id uuid primary key references public.profiles on delete cascade,
  goals text[] not null check (cardinality(goals) between 1 and 5 and goals <@
    array['Build general strength','Improve endurance','Improve mobility and coordination',
      'Keep a consistent exercise and recovery routine','Enjoy non-contact boxing conditioning']),
  priority text not null check (priority = '' or priority = any(goals)),
  equipment text[] not null check (cardinality(equipment) <= 3 and equipment <@
    array['Bodyweight','Resistance bands','Gym access']),
  preferred_days text[] not null check (cardinality(preferred_days) <= 7 and preferred_days <@
    array['Mon','Tue','Wed','Thu','Fri','Sat','Sun']),
  time_slot text not null check (time_slot in
    ('Flexible','Under 15 min','15–30 min','30–45 min','45–60 min','Over 60 min')),
  activities text not null check (length(activities) <= 120),
  dislikes text not null check (length(dislikes) <= 120),
  updated_at timestamptz not null default now()
);

create table public.baseline_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  movement_id text not null,
  variation text not null,
  repetitions integer check (repetitions >= 0),
  recorded_on date not null,
  updated_at timestamptz not null default now(),
  unique (user_id, movement_id),
  check ((movement_id = 'push' and variation in ('Wall','Incline','Knee','Standard'))
      or (movement_id = 'squat' and variation in ('Chair','Bodyweight','Supported'))
      or (movement_id = 'core' and variation in ('Dead bug','Bird dog','Heel tap'))
      or (movement_id = 'pull' and variation in ('Assisted','Band-assisted','Unassisted')))
);

create table public.challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  start_date date not null,
  length_days integer not null default 100 check (length_days = 100),
  status text not null default 'active' check (status in ('active','completed','archived')),
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (user_id,id),
  check ((status = 'completed') = (completed_at is not null))
);
create unique index one_active_challenge on public.challenges(user_id) where status = 'active';
create index challenge_history on public.challenges(user_id,start_date desc);

-- One card per local date, as in Phase 2. Moving a session never replaces its identity.
create table public.training_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  challenge_id uuid not null,
  scheduled_date date not null,
  category text not null check (category in ('Activity','Planned recovery')),
  title text not null check (length(btrim(title)) between 1 and 60),
  plan text not null check (plan in ('upcoming','rest','rescheduled')),
  source text not null default 'manual' check (source in ('manual','approved')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (user_id,challenge_id) references public.challenges(user_id,id) on delete cascade,
  unique (user_id,id),
  unique (challenge_id,scheduled_date),
  check ((category = 'Planned recovery') = (plan = 'rest'))
);
create index training_dates on public.training_sessions(user_id,challenge_id,scheduled_date);
comment on column public.training_sessions.plan is 'Calendar state before logging. A saved log outcome takes precedence.';

create table public.session_activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  session_id uuid not null,
  activity_key text not null check (activity_key in ('push','squat','core','pull','row','walk','cardio')),
  label text not null check (length(btrim(label)) between 1 and 60),
  variation text not null check (length(btrim(variation)) between 1 and 60),
  sort_order integer not null check (sort_order between 0 and 19),
  foreign key (user_id,session_id) references public.training_sessions(user_id,id) on delete cascade,
  unique (user_id,session_id,id),
  unique (session_id,sort_order)
);

create table public.session_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  session_id uuid not null unique,
  saved_at timestamptz not null default now(),
  elapsed_seconds integer not null check (elapsed_seconds >= 0),
  outcome text not null check (outcome in ('completed','partial','skipped','recovery')),
  updated_at timestamptz not null default now(),
  foreign key (user_id,session_id) references public.training_sessions(user_id,id) on delete cascade,
  unique (user_id,session_id,id)
);
create index saved_history on public.session_logs(user_id,saved_at desc);

create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  session_id uuid not null,
  session_log_id uuid not null,
  session_activity_id uuid not null,
  repetitions integer check (repetitions >= 0),
  elapsed_seconds integer check (elapsed_seconds >= 0),
  status text not null check (status in ('completed','skipped','unmarked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (user_id,session_id,session_log_id) references public.session_logs(user_id,session_id,id) on delete cascade,
  foreign key (user_id,session_id,session_activity_id) references public.session_activities(user_id,session_id,id) on delete cascade,
  unique (session_log_id,session_activity_id)
);
create index activity_history on public.activity_logs(user_id,session_id,session_activity_id);

create table public.muscle_milestones (
  user_id uuid not null references public.profiles on delete cascade,
  muscle_group_id text not null check (muscle_group_id in
    ('chest','shoulders','biceps','triceps','forearms','core','upperBack','lowerBack',
      'glutes','quadriceps','hamstrings','calves')),
  milestone text not null check (milestone in ('foundation','developing','consistent','advanced','achieved')),
  updated_at timestamptz not null default now(),
  primary key (user_id,muscle_group_id)
);

create function public.kinetix_touch() returns trigger language plpgsql security invoker
set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
revoke all on function public.kinetix_touch() from public, anon, authenticated;

-- Lock everything down in the same transaction, even if the next migration is delayed.
do $$
declare t text;
begin
  foreach t in array array['profiles','fitness_preferences','baseline_records','challenges','training_sessions',
    'session_activities','session_logs','activity_logs','muscle_milestones'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public, anon, authenticated',t);
    if t not in ('challenges','session_activities') then
      execute format('create trigger touch before update on public.%I for each row execute function public.kinetix_touch()',t);
    end if;
  end loop;
end $$;
commit;
