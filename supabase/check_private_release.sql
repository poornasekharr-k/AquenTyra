select
  not has_function_privilege('authenticated','public.shared_wellness()','EXECUTE') as sharing_paused,
  not has_function_privilege('authenticated','public.resolve_recipient(text,uuid)','EXECUTE') as invitations_paused,
  exists(select from pg_trigger where tgrelid='public.wellness_workspaces'::regclass and tgname='private_release' and tgenabled='O') as private_release,
  exists(select from storage.buckets where id='water-photos' and not public) as private_photos;
