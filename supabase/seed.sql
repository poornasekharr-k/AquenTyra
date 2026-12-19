-- AQUENTYRA Synthetic Demonstration Seed Template
-- Safe to run ONLY after creating a dedicated synthetic test user in Supabase Auth.
-- Replace <TEST_USER_UUID> with the UUID from Authentication -> Users.

-- Example (commented out intentionally so it never inserts against a missing user):
/*
insert into public.user_profiles (id, full_name, date_of_birth, onboarding_completed)
values ('<TEST_USER_UUID>', 'Ananya Rao (Demo)', '1992-05-14', true);

insert into public.family_profiles (id, owner_user_id, full_name, relationship, date_of_birth, avatar_color, guardian_managed)
values
  ('00000000-0000-0000-0000-000000000101', '<TEST_USER_UUID>', 'Ananya Rao (Demo)', 'self', '1992-05-14', '#0891b2', false),
  ('00000000-0000-0000-0000-000000000102', '<TEST_USER_UUID>', 'Aarav Rao (Demo)', 'child', '2018-09-20', '#0d9488', true);

insert into public.water_goals (profile_id, goal_ml, goal_source)
values ('00000000-0000-0000-0000-000000000101', 2000, 'user_defined');

insert into public.water_intake_logs (profile_id, amount_ml, source, note)
values
  ('00000000-0000-0000-0000-000000000101', 250, 'quick_add', 'Morning glass (demo)'),
  ('00000000-0000-0000-0000-000000000101', 500, 'custom', 'Desk bottle (demo)');
*/
