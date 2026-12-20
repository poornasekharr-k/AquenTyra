-- Apply once after 0002. Restrict sharing while acceptance is unverified.
-- No existing account, workspace or photograph is changed.
begin;
do $$
begin
  if not exists (select 1 from pg_class where oid='public.wellness_workspaces'::regclass and relrowsecurity)
     or not exists (select 1 from pg_policies where schemaname='public' and tablename='wellness_workspaces' and policyname='workspace_owner')
     or not exists (select 1 from storage.buckets where id='water-photos' and not public)
  then raise exception 'Check 0002 and private storage before continuing'; end if;
end $$;

revoke execute on function public.shared_wellness() from public, anon, authenticated;
revoke execute on function public.resolve_recipient(text, uuid) from public, anon, authenticated;

-- These legacy tables are not used to sign up or save the owner's workspace.
revoke insert, update on public.family_profiles, public.caregiver_relationships,
  public.guardian_permissions from public, anon, authenticated;

-- Keep the existing owner policies. Pause delegated access in the original
-- normalized tables as well as the workspace summary function.
create or replace function public.caregiver_can_access(target_profile_id uuid, scope text)
returns boolean language sql stable security definer set search_path = '' as $$ select false $$;

create function public.check_private_release() returns trigger
language plpgsql set search_path = '' as $$
declare
  prior jsonb := case when tg_op='UPDATE' then old.body else '{}'::jsonb end;
  profile jsonb;
  previous jsonb;
  link jsonb;
  field text;
begin
  for profile in select value from jsonb_array_elements(new.body->'profiles') loop
    select value into previous from jsonb_array_elements(prior->'profiles')
      where value->>'id'=profile->>'id' limit 1;
    if previous is null and (profile->>'id' is distinct from new.owner_id::text
      or profile->>'relationship' is distinct from 'self') then
      raise exception 'New family profiles are paused';
    end if;
    if (profile->>'dateOfBirth')::date > current_date - interval '18 years'
      and profile is distinct from previous then
      raise exception 'Minor profile changes are paused';
    end if;
  end loop;
  for previous in select value from jsonb_array_elements(prior->'profiles')
    where (value->>'dateOfBirth')::date > current_date - interval '18 years' loop
    if exists(select from jsonb_array_elements(new.body->'profiles')
      where value->>'id'=previous->>'id' and value<>previous) then
      raise exception 'Minor profile changes are paused';
    end if;
    foreach field in array array['waterLogs','activityLogs','medicineSchedules','medicineDoses','refillLogs','notificationHistory'] loop
      if exists (
        select value from jsonb_array_elements(new.body->field) where value->>'profileId'=previous->>'id'
        except all
        select value from jsonb_array_elements(prior->field) where value->>'profileId'=previous->>'id'
      ) then raise exception 'Minor tracking is paused'; end if;
    end loop;
  end loop;
  for link in select value from jsonb_array_elements(new.body->'caregivers') loop
    if link->>'status' is distinct from 'revoked' and not exists (
      select from jsonb_array_elements(prior->'caregivers') where value=link
    ) then raise exception 'Sharing is paused'; end if;
  end loop;
  return new;
end $$;
revoke all on function public.check_private_release() from public,anon,authenticated;
create trigger private_release before insert or update on public.wellness_workspaces
for each row execute function public.check_private_release();
commit;
