-- Security fix, 2026-12-11 (audit + independent review).
--
-- 1. watch_progress: a signed-in user could write max_watched_seconds
--    directly to Supabase with the public anon key and their own token,
--    bypassing the /api/watch/progress rate bound and the 80% watch
--    gate entirely. The client never writes this table directly:
--    WatchClient writes through the API (service role), and the
--    profile page only reads. Drop the write policy, keep own-read.
drop policy if exists "users write own watch progress" on watch_progress;

-- 2. certificates: the public-read policy exposed every column of
--    every certificate to anyone with the anon key, including user_id
--    and attempt_id, which the privacy policy never discloses. Public
--    verification goes through the server (service role) and returns
--    only public fields. The profile page reads the signed-in user's
--    own certificates, so replace public read with own-read.
drop policy if exists "certificates are public to read" on certificates;
drop policy if exists "users read own certificates" on certificates;
create policy "users read own certificates" on certificates
  for select using (auth.uid() = user_id);

-- videos stays public-read: the profile Continue Watching query joins
-- watch_progress to videos from the browser, and video metadata is
-- public YouTube data with no personal fields.
