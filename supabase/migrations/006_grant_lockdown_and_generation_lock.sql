-- Security fix, 2026-12-18 (pre-launch audit + independent review).
--
-- 1. Defence in depth on grants. RLS policies already deny every
--    write and every unintended read (verified live with the anon
--    key), but Supabase's default table grants still gave anon and
--    authenticated INSERT/UPDATE/DELETE/TRUNCATE/REFERENCES/TRIGGER
--    on every table, plus SELECT on questions and usage_events.
--    RLS was the sole barrier. Revoke everything the browser never
--    needs, so a future policy mistake cannot become a write.
--    Browser reads that must keep working:
--      videos        authenticated, public columns (Continue Watching join)
--      certificates  authenticated, own rows via RLS (profile)
--      watch_progress authenticated, own rows via RLS (profile)
--      attempts      authenticated, id/user_id own rows (profile count)
--    Anon needs no table access at all: public pages and APIs read
--    through the service role.
revoke all on videos, questions, attempts, certificates, watch_progress,
  usage_events from anon;
revoke insert, update, delete, truncate, references, trigger
  on videos, questions, attempts, certificates, watch_progress,
  usage_events from authenticated;
revoke select on questions, usage_events from authenticated;

-- 2. Generation lock: parallel /api/generate calls for one video
--    both passed the question-count check, double-burned Groq
--    quota and inserted up to 80 questions. The route claims this
--    timestamp with a conditional update; it expires after
--    2 minutes so a crashed generation cannot wedge the video.
alter table videos add column if not exists generation_started_at timestamptz;
