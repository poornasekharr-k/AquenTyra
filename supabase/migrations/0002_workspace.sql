begin;
-- Atomic versioned snapshots match the existing dashboard's multi-record edits.
create table public.wellness_workspaces (
  owner_id uuid primary key references auth.users on delete cascade,
  revision uuid not null default gen_random_uuid(),
  body jsonb not null check (jsonb_typeof(body) = 'object' and octet_length(body::text) <= 8000000)
);
alter table public.wellness_workspaces enable row level security;
revoke all on public.wellness_workspaces from public, anon, authenticated;
grant select,insert,update,delete on public.wellness_workspaces to authenticated;
create policy workspace_owner on public.wellness_workspaces to authenticated
using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create function public.workspace_allowed(doc jsonb, pid text, category text)
returns boolean language sql stable set search_path = '' as $$
  select exists (
    select 1 from jsonb_array_elements(doc->'profiles') p
    where p->>'id'=pid and p->>'privacyConsentGiven'='true'
      and (p->>'dateOfBirth')::date <= current_date - interval '18 years'
      and exists (select from jsonb_array_elements(doc->'consents') c
        where c->>'profileId'=pid and c->>'consentType'=category and c->>'granted'='true')
      and not exists (select from jsonb_array_elements(doc->'consents') c
        where c->>'profileId'=pid and c->>'consentType' in (category,'health_data') and c->>'granted'='false')
  )
$$;

create function public.check_workspace() returns trigger language plpgsql set search_path = '' as $$
declare p jsonb; dob date; pid text;
begin
  if (new.body->>'onboardingCompleted') is distinct from 'true'
     or coalesce(jsonb_array_length(new.body->'profiles'),0)=0 then
    raise exception 'Complete onboarding first';
  end if;
  for p in select value from jsonb_array_elements(new.body->'profiles') loop
    pid := p->>'id';
    dob := (p->>'dateOfBirth')::date;
    if pid is null or dob is null or dob > current_date or (p->>'privacyConsentGiven') is distinct from 'true'
      or (dob > current_date - interval '18 years' and (
         (p->>'guardianConsentGiven') is distinct from 'true' or
         (p->>'guardianManaged') is distinct from 'true' or exists (
          select from jsonb_array_elements(new.body->'activityLogs') a
          where a->>'profileId'=pid and a->>'estimatedCalories' is not null))) then
      raise exception 'Invalid profile or missing consent';
    end if;
  end loop;
  new.revision := gen_random_uuid();
  return new;
end $$;
create trigger validate_workspace before insert or update on public.wellness_workspaces
for each row execute function public.check_workspace();

drop policy water_photos_storage_owner_select on storage.objects;
drop policy water_photos_storage_owner_insert on storage.objects;
drop policy water_photos_storage_owner_delete on storage.objects;
create policy evidence_read on storage.objects for select to authenticated using (
  bucket_id='water-photos' and split_part(name,'/',1)=auth.uid()::text);
create policy evidence_delete on storage.objects for delete to authenticated using (
  bucket_id='water-photos' and split_part(name,'/',1)=auth.uid()::text);
create policy evidence_insert on storage.objects for insert to authenticated with check (
  bucket_id='water-photos' and split_part(name,'/',1)=auth.uid()::text
  and name ~ '^[^/]+/[^/]+/[a-f0-9-]+\.jpg$'
  and exists (select from public.wellness_workspaces w where w.owner_id=auth.uid()
    and public.workspace_allowed(w.body,split_part(name,'/',2),'photo_storage')));

-- Bind access to a specific confirmed account at invitation time.
create function public.resolve_recipient(address text, account uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select id from auth.users where id=account and lower(email)=lower(address) and email_confirmed_at is not null
    and id <> auth.uid() and deleted_at is null
$$;
revoke all on function public.resolve_recipient(text,uuid) from public,anon;
grant execute on function public.resolve_recipient(text,uuid) to authenticated;

create function public.shared_wellness() returns setof jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('name',p->>'fullName',
    'water',case when link->'permissions'->>'viewWater'='true' then
      (select jsonb_agg(jsonb_build_object('ml',v->'amountMl','time',v->'loggedAt'))
       from jsonb_array_elements(body->'waterLogs') v where v->>'profileId'=p->>'id') end,
    'medicines',case when link->'permissions'->>'viewMedicines'='true' then
      (select jsonb_agg(jsonb_build_object('name',v->'name','times',v->'times','active',v->'active'))
       from jsonb_array_elements(body->'medicineSchedules') v where v->>'profileId'=p->>'id') end,
    'activity',case when link->'permissions'->>'viewActivity'='true' then
      (select jsonb_agg(jsonb_build_object('minutes',v->'durationMinutes','time',v->'performedAt'))
       from jsonb_array_elements(body->'activityLogs') v where v->>'profileId'=p->>'id') end)
  from public.wellness_workspaces w, jsonb_array_elements(body->'caregivers') link,
    jsonb_array_elements(body->'profiles') p
  where link->>'recipientId'=auth.uid()::text and link->>'status'='active'
    and link->>'ownerProfileId'=p->>'id'
    and public.workspace_allowed(body,p->>'id','caregiver_sharing')
    and exists(select from auth.users u where u.id=auth.uid() and u.email_confirmed_at is not null
      and lower(u.email)=lower(link->>'caregiverEmail') and u.deleted_at is null)
$$;
revoke all on function public.shared_wellness from public,anon;
grant execute on function public.shared_wellness to authenticated;
commit;
