-- Security fix, 2026-12-12 (fresh audit + independent review).
--
-- 1. usage_events: ledger written BEFORE spending Supadata/Groq quota,
--    so failed fetches and generation retries count against the daily
--    cap instead of draining the shared allowance for free. Service
--    role only: RLS on, no policies, browser roles get nothing.
create table if not exists usage_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  kind text not null check (kind in ('transcript', 'generation')),
  youtube_id text not null,
  created_at timestamptz not null default now()
);
create index if not exists usage_events_user_kind_idx
  on usage_events (user_id, kind, created_at desc);
create index if not exists usage_events_kind_idx
  on usage_events (kind, created_at desc);
alter table usage_events enable row level security;

-- 2. Cache the transcript fetched by /api/video so /api/generate does
--    not spend a second Supadata credit on the same video. Cleared
--    after questions are generated. transcript_checked_at enables
--    negative caching of videos with no captions.
alter table videos add column if not exists transcript_text text;
alter table videos add column if not exists transcript_checked_at timestamptz;

-- 3. Snapshot video duration on the certificate at issuance, so the
--    verify page shows the duration the test was taken under, not
--    whatever the video row says later.
alter table certificates add column if not exists duration_seconds integer;

-- 4. One in-progress attempt per user, enforced by the database.
--    Parallel test starts previously bypassed the 24h cooldown and
--    the daily cap and let students harvest the question pool.
--    Expire stale attempts first so the index can be created and
--    nobody is locked out by an abandoned attempt.
update attempts
set status = 'failed', fail_reason = 'abandoned', finished_at = now()
where status = 'in_progress' and started_at < now() - interval '20 minutes';
create unique index if not exists attempts_one_in_progress_per_user
  on attempts (user_id) where status = 'in_progress';

-- 5. videos stays public-read for Continue Watching, but created_by
--    (a user UUID) must not be readable with the anon key.
revoke select on videos from anon, authenticated;
grant select (id, youtube_id, title, creator, duration_seconds, transcript_status, created_at)
  on videos to anon, authenticated;
