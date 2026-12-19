-- Read-only preflight and postflight. Safe to run repeatedly in SQL Editor.
select
  to_regclass('public.user_profiles') is not null as initial_schema,
  exists (select 1 from storage.buckets where id='water-photos' and not public) as private_bucket,
  (select count(*) from pg_policies where schemaname='storage' and tablename='objects'
    and policyname in ('water_photos_storage_owner_select','water_photos_storage_owner_insert',
                       'water_photos_storage_owner_delete')) as initial_photo_policies,
  to_regclass('public.wellness_workspaces') is not null as workspace_table,
  exists(select from pg_class where oid=to_regclass('public.wellness_workspaces')
    and relrowsecurity) as workspace_rls,
  exists(select from pg_policies where schemaname='public' and tablename='wellness_workspaces'
    and policyname='workspace_owner') as owner_policy,
  (select count(*) from pg_policies where schemaname='storage' and tablename='objects'
    and policyname in ('evidence_read','evidence_insert','evidence_delete')) as workspace_photo_policies,
  to_regprocedure('public.shared_wellness()') is not null as sharing_function,
  to_regprocedure('public.resolve_recipient(text,uuid)') is not null as recipient_function;
