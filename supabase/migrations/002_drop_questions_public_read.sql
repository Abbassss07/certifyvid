-- Security fix (2026-12-04): drop the public questions read policy.
-- The questions table holds correct_index and explanation. With the
-- policy, any signed-in user could read every correct answer straight
-- from Supabase, bypassing the API routes that strip correct answers
-- before responding. RLS denies by default, so after this change only
-- the service-role API routes can read questions. No other policy
-- is touched.
drop policy if exists "questions readable by signed-in users" on questions;
