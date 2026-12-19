begin;

-- Keep the existing text[] and save_setup RPC. Existing rows need no rewrite.
create function public.kinetix_equipment_valid(items text[])
returns boolean language sql immutable strict security invoker set search_path = '' as $$
  select cardinality(items) <= 24
    and not exists (
      select from unnest(items) as item
      where item is null or (item not in (
        'Bodyweight','Resistance bands','Gym access',
        'bodyweight','exercise_mat','jump_rope',
        'dumbbells','adjustable_dumbbells','kettlebells','barbell','weight_plates',
        'resistance_bands','mini_bands','cable_machine',
        'gym_access','flat_bench','adjustable_bench','pull_up_bar','squat_rack','assisted_pull_up_machine',
        'treadmill','stationary_bike','rowing_machine','elliptical',
        'shadowboxing_space','footwork_space',
        'other'
      ) and item !~ '^other:[^[:cntrl:]]{1,80}$')
    )
    and (select count(*) from unnest(items) as item where item = 'other' or item like 'other:%') <= 1;
$$;
revoke all on function public.kinetix_equipment_valid(text[]) from public, anon;
grant execute on function public.kinetix_equipment_valid(text[]) to authenticated;

alter table public.fitness_preferences
  add constraint equipment_catalogue check (public.kinetix_equipment_valid(equipment));
alter table public.fitness_preferences
  drop constraint fitness_preferences_equipment_check;

commit;
