# CertifyVid

Learn from YouTube. Get certified for it.

CertifyVid turns a YouTube video into a timed, verifiable certificate. Paste a
video link, watch 80 percent of it, pass a 20 question test in 25 seconds per
question, and earn a certificate anyone can verify. No shortcuts, no
certificate shopping.

## Locked rules

- Eligible videos: public, 10 minutes to 6 hours, English captions required, made for teaching videos. Music, gaming, comedy and similar categories are blocked.
- Watch gate: 80 percent watched in the site player, playback speed up to 2x counts in full, no skipping forward. Hiding the tab pauses the player.
- Questions: 40 application-based MCQs generated per video from the transcript only, random 20 in each test, 4 options, no "all of the above", each answer traceable to a transcript timestamp.
- Test: one question at a time, random order, no back, no pause, no review, wrong answers are never shown. 25 seconds per question, enforced server-side, timeout counts as wrong. 75 percent to pass, 15 out of 20, no negative marking.
- Attempts: 1 per video per 24 hours, max 3 tests per day site-wide.
- Anti-cheat: fullscreen required to start. Tab switch, minimise, exit fullscreen, or DevTools is an instant fail. Copy, right-click, and text selection are disabled during the test. Refresh, close, or crash uses the attempt and counts as a fail, no resume. Losing internet is not an instant fail, but the server timer keeps running.
- Certificate: issued only on a pass, first pass locks the score. Shows name, video title and creator, date, score, unique verification ID, QR code, and a public verify page. It is not an accredited qualification.
- Cost: questions are generated once per video ID and cached forever in Supabase. Max 3 new videos per user per day. Answering a test costs 0 Groq tokens once questions are cached.
- Login: Google only, certificate name is locked to the account name.

## Tech stack

- Next.js 16, React 19, TypeScript, Tailwind CSS 4
- Supabase Postgres + Auth (Google), Row Level Security on
- Groq free tier: `openai/gpt-oss-120b`, `openai/gpt-oss-20b`, `qwen/qwen3-8-27b` (each 200,000 tokens/day). Llama models left the free tier on 2026-08-16 and are not used.
- YouTube IFrame API for watch tracking, transcript API for captions
- Vercel for hosting

## Routes

| Route | What it does |
| --- | --- |
| `/` | Landing, paste a YouTube URL, steps, locked stats, rules |
| `/watch/[videoId]` | Video player, watch progress, 80 percent unlock |
| `/test/[videoId]` | Timed test, 25 second server-side countdown, instant fail |
| `/test/demo` | Demo test with 5 sample questions, no certificate issued |
| `/certificate/[id]` | Certificate page |
| `/verify` and `/verify/[id]` | Public certificate verification |
| `/profile` | Account, stats, My certificates |
| `/api/video` | Validate a link, duration, and captions |
| `/api/generate` | Generate and cache 40 questions with Groq |
| `/api/test/start`, `/api/test/answer`, `/api/test/finish` | Server-side attempt, timer, scoring, certificate issue |
| `/api/certificate/[id]` | Public certificate lookup |
| `/auth/callback` | Supabase Google sign-in callback |

## Setup

### 1. Supabase

1. Create a project at supabase.com.
2. In the SQL editor, run `supabase/migrations/001_init.sql`.
3. In Authentication, Providers, enable Google and add your Google OAuth client ID and secret. Set the redirect URL to `https://YOUR-PROJECT.supabase.co/auth/v1/callback`.
4. Copy the project URL, anon key, and service role key into `.env.local`.

### 2. Groq and YouTube

1. Create a free account at console.groq.com and make an API key.
2. Put it in `.env.local` as `GROQ_API_KEY`.
3. Optional but recommended: make a YouTube Data API v3 key in Google Cloud Console (enable YouTube Data API v3) and set `YOUTUBE_API_KEY`. Without it, video metadata is read from the public watch page, which YouTube sometimes blocks with a bot check.

### 3. Run locally

```bash
cp .env.example .env.local
# fill in the values in .env.local
npm install
npm run dev
```

Open http://localhost:3000.

Without Supabase and Groq keys, the public pages still render, and the demo test at `/test/demo` still works. The real video check, question generation, and timed test return a clear setup message until the keys are added.

### 4. Deploy to Vercel

1. Import this repo in Vercel.
2. Add the same env vars in Vercel project settings: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GROQ_API_KEY`, `YOUTUBE_API_KEY`, `NEXT_PUBLIC_SITE_URL`.
3. Deploy. Every push to `main` deploys to production.

## Project structure

```
src/
  app/
    page.tsx                 Landing
    watch/[videoId]/         Watch gate
    test/[videoId]/          Timed test
    certificate/[id]/        Certificate
    verify/                  Public verification
    profile/                 Account and certificates
    api/                     Server-side video, generation, test, certificate
    auth/callback/           Google sign-in callback
  components/                Header, Footer, CertificateCard, PasteForm,
                             WatchClient, TestClient
  lib/
    rules.ts                 Locked rules, single source of truth
    youtube.ts               Video ID, metadata, transcript
    groq.ts                  Question generation, model rotation
    supabase.ts              Server Supabase clients
    supabase-client.ts       Browser Supabase client
    auth.ts                  Server-side user from Bearer token
    demo.ts                  Demo questions, UI only, no certificate
    types.ts                 Row types, verify IDs, QR codes
supabase/migrations/001_init.sql   Tables and RLS policies
```

## Security notes

- The timer, the answers, watch percent, and pass or fail are all decided on the server. The browser never receives correct answers during a test.
- Attempts are rate limited server-side: 1 per video per 24 hours, max 3 tests per day.
- Never commit `.env.local` or any key. The repo ships with `.env.example` only.
