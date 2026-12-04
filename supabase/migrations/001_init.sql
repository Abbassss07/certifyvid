-- CertifyVid schema. Run this in the Supabase SQL editor.
-- Tables: videos, questions, attempts, certificates, watch_progress.
-- All tables have Row Level Security on. The API routes use the service
-- role key, which bypasses RLS. Browser reads go through RLS.

create extension if not exists pgcrypto;

create table if not exists videos (
  id uuid primary key default gen_random_uuid(),
  youtube_id text not null unique,
  title text not null,
  creator text not null default 'Unknown creator',
  duration_seconds integer not null default 0,
  transcript_status text not null default 'unknown',
  created_by uuid,
  created_at timestamptz not null default now()
);

create table if not exists questions (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references videos(id) on delete cascade,
  question text not null,
  options jsonb not null,
  correct_index integer not null check (correct_index between 0 and 3),
  timestamp_seconds integer not null default 0,
  explanation text,
  created_at timestamptz not null default now()
);
create index if not exists questions_video_id_idx on questions(video_id);

create table if not exists attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  video_id uuid not null references videos(id) on delete cascade,
  question_ids uuid[] not null default '{}',
  answers jsonb not null default '{}',
  question_started_at timestamptz,
  current_index integer not null default 0,
  status text not null default 'in_progress'
    check (status in ('in_progress', 'passed', 'failed')),
  score integer,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  fail_reason text
);
create index if not exists attempts_user_video_idx on attempts(user_id, video_id, started_at desc);
create index if not exists attempts_user_started_idx on attempts(user_id, started_at desc);

create table if not exists certificates (
  id uuid primary key default gen_random_uuid(),
  verify_id text not null unique,
  user_id uuid not null,
  video_id uuid not null references videos(id) on delete cascade,
  attempt_id uuid not null references attempts(id) on delete cascade,
  name text not null,
  video_title text not null,
  creator text not null,
  score integer not null,
  total integer not null default 20,
  issued_at timestamptz not null default now(),
  unique (user_id, video_id)
);
create index if not exists certificates_user_idx on certificates(user_id, issued_at desc);

create table if not exists watch_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  video_id uuid not null references videos(id) on delete cascade,
  max_watched_seconds integer not null default 0,
  updated_at timestamptz not null default now(),
  unique (user_id, video_id)
);

alter table videos enable row level security;
alter table questions enable row level security;
alter table attempts enable row level security;
alter table certificates enable row level security;
alter table watch_progress enable row level security;

-- Videos and certificates are public to read, so anyone can verify.
create policy "videos are public to read" on videos
  for select using (true);
create policy "certificates are public to read" on certificates
  for select using (true);

-- Questions can be read by signed-in users only. Correct answers are never
-- sent to the browser, the API routes strip them before responding.
create policy "questions readable by signed-in users" on questions
  for select using (auth.role() = 'authenticated');

-- Attempts and watch progress belong to the signed-in user.
create policy "users read own attempts" on attempts
  for select using (auth.uid() = user_id);
create policy "users read own watch progress" on watch_progress
  for select using (auth.uid() = user_id);
create policy "users write own watch progress" on watch_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Writes to videos, questions, attempts and certificates go through the
-- API routes with the service role key, never directly from the browser.
