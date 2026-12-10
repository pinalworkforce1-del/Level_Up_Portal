-- Participant-client protection for Career Tree v1.
-- Does not change existing records, RLS, XP, or trusted staff reset permissions.
create or replace function public.guard_career_tree_client_progress()
returns trigger language plpgsql security invoker set search_path = '' as $$
declare
  old_data jsonb := coalesce(old.journey_state->'data','{}'::jsonb);
  new_data jsonb := coalesce(new.journey_state->'data','{}'::jsonb);
  old_answers jsonb;
  new_answers jsonb;
  old_reflections jsonb;
  new_reflections jsonb;
  old_count integer;
  new_count integer;
  old_item jsonb;
  old_time text;
  new_time text;
begin
  if old.module_id not in ('discover-me','explore-careers') or old.journey_state->>'contract' is distinct from 'career-tree/v1' then
    return new;
  end if;
  if new.journey_state->>'contract' is distinct from 'career-tree/v1' or new.module_id is distinct from old.module_id or new.user_id is distinct from old.user_id then
    raise exception using errcode='23514', message='Career Tree progress contract cannot be replaced';
  end if;
  if old.is_complete and not coalesce(new.is_complete,false) then
    raise exception using errcode='23514', message='Career Tree completed progress cannot be replaced by an incomplete snapshot';
  end if;
  if old.module_id='discover-me' then
    old_answers := case when jsonb_typeof(old_data->'answers')='object' then old_data->'answers' else '{}'::jsonb end;
    new_answers := case when jsonb_typeof(new_data->'answers')='object' then new_data->'answers' else '{}'::jsonb end;
    select count(*) into old_count from jsonb_each(old_answers) a where a.key ~ '^([1-9]|[12][0-9]|30)$' and a.value #>> '{}' in ('1','2','3','4','5');
    select count(*) into new_count from jsonb_each(new_answers) a where a.key ~ '^([1-9]|[12][0-9]|30)$' and a.value #>> '{}' in ('1','2','3','4','5');
    if new_count<old_count then
      raise exception using errcode='23514', message='Career Tree assessment answers cannot regress';
    end if;
    if old.is_complete and (new_answers is distinct from old_answers or new_data->'riasec_scores' is distinct from old_data->'riasec_scores' or new_data->'top_3' is distinct from old_data->'top_3') then
      old_time:=coalesce(old_data->>'completion_timestamp',old.completed_at::text);
      new_time:=new_data->>'completion_timestamp';
      if new_count<>30 or not coalesce(pg_input_is_valid(new_time,'timestamp with time zone'),false) or not coalesce(pg_input_is_valid(old_time,'timestamp with time zone'),false) then
        raise exception using errcode='23514', message='Career Tree assessment replacement requires a full completed retake';
      end if;
      if new_time::timestamptz<=old_time::timestamptz then
        raise exception using errcode='23514', message='Career Tree assessment replacement requires a newer completed retake';
      end if;
    end if;
  else
    old_reflections:=case when jsonb_typeof(old_data->'occupation_reflections')='array' then old_data->'occupation_reflections' else '[]'::jsonb end;
    new_reflections:=case when jsonb_typeof(new_data->'occupation_reflections')='array' then new_data->'occupation_reflections' else '[]'::jsonb end;
    for old_item in select value from jsonb_array_elements(old_reflections) loop
      if not exists(select 1 from jsonb_array_elements(new_reflections) n(value)
        where n.value=old_item or (
          n.value->>'code'=old_item->>'code' and n.value->>'geographyKey'=old_item->>'geographyKey'
          and case when pg_input_is_valid(n.value->>'savedAt','timestamp with time zone') and pg_input_is_valid(old_item->>'savedAt','timestamp with time zone')
            then (n.value->>'savedAt')::timestamptz>(old_item->>'savedAt')::timestamptz else false end
        )) then
        raise exception using errcode='23514', message='Career Tree saved reflections cannot be removed or replaced by older versions';
      end if;
    end loop;
    -- Older clients may not erase the shortlist. New clients allow intentional deselection.
    if new.journey_state->>'write_protocol' is distinct from '2' and
      not (coalesce(new_data->'saved_careers','[]'::jsonb) @> coalesce(old_data->'saved_careers','[]'::jsonb)) then
      raise exception using errcode='23514', message='Career Tree legacy client cannot remove saved careers';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.guard_career_tree_client_progress() from public, anon, authenticated;
create trigger aa_career_tree_client_progress_guard
before update on public.module_progress
for each row when (current_user in ('authenticated','anon'))
execute function public.guard_career_tree_client_progress();
