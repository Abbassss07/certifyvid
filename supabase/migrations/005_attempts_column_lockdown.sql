-- Score-oracle lockdown (2026-12-17 audit): the own-read row policy on
-- attempts let a signed-in user read score, answers and question_ids
-- directly, bypassing the API rule that instant-fail, abandoned and
-- incomplete attempts return no score. The profile page only needs a
-- head count, so grant just id and user_id. Same treatment for the
-- internal columns of certificates and watch_progress.
revoke select on attempts from anon, authenticated;
grant select (id, user_id) on attempts to authenticated;

revoke select on certificates from anon, authenticated;
grant select (verify_id, video_id, video_title, creator, score, total, issued_at, user_id)
  on certificates to authenticated;

revoke select on watch_progress from anon, authenticated;
grant select (user_id, video_id, max_watched_seconds, updated_at)
  on watch_progress to authenticated;
