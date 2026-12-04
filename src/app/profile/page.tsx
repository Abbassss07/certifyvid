"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getSupabaseBrowser } from "@/lib/supabase-client";

interface Cert {
  verify_id: string;
  video_title: string;
  creator: string;
  score: number;
  total: number;
  issued_at: string;
}

interface InProgress {
  max_watched_seconds: number;
  updated_at: string;
  videos: {
    youtube_id: string;
    title: string;
    creator: string;
    duration_seconds: number;
  } | null;
}

function formatClock(total: number): string {
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = Math.floor(total % 60);
  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
    : `${m}:${String(s).padStart(2, "0")}`;
}

export default function ProfilePage() {
  const [loading, setLoading] = useState(() => getSupabaseBrowser() !== null);
  const [configured] = useState(() => getSupabaseBrowser() !== null);
  const [email, setEmail] = useState<string | null>(null);
  const [name, setName] = useState<string | null>(null);
  const [certs, setCerts] = useState<Cert[]>([]);
  const [inProgress, setInProgress] = useState<InProgress[]>([]);
  const [testsTaken, setTestsTaken] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    const client = getSupabaseBrowser();
    if (!client) return;
    (async () => {
      const { data: sessionData } = await client.auth.getSession();
      const session = sessionData.session;
      if (!session) {
        setLoading(false);
        return;
      }
      setEmail(session.user.email ?? null);
      const meta = session.user.user_metadata as Record<string, unknown> | null;
      setName(
        (typeof meta?.full_name === "string" && meta.full_name) ||
          session.user.email?.split("@")[0] ||
          null,
      );
      const { data: certData, error: certError } = await client
        .from("certificates")
        .select("verify_id, video_title, creator, score, total, issued_at")
        .eq("user_id", session.user.id)
        .order("issued_at", { ascending: false });
      if (certError) {
        setError("Could not load your certificates. Check the Supabase setup.");
      } else {
        setCerts((certData ?? []) as Cert[]);
      }
      // Videos started but not yet certified. Account-saved progress only;
      // progress saved only in this browser while signed out does not show here.
      const certifiedTitles = new Set(((certData ?? []) as Cert[]).map((c) => c.video_title));
      const { data: progData } = await client
        .from("watch_progress")
        .select("max_watched_seconds, updated_at, videos(youtube_id, title, creator, duration_seconds)")
        .eq("user_id", session.user.id)
        .order("updated_at", { ascending: false });
      const rows = ((progData ?? []) as unknown as InProgress[]).filter(
        (row) => row.videos && row.max_watched_seconds > 0 && !certifiedTitles.has(row.videos.title),
      );
      setInProgress(rows);
      const { count } = await client
        .from("attempts")
        .select("id", { count: "exact", head: true })
        .eq("user_id", session.user.id);
      setTestsTaken(count ?? 0);
      setLoading(false);
    })();
  }, []);

  async function signIn() {
    const client = getSupabaseBrowser();
    if (!client) return;
    await client.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback?next=/profile` },
    });
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <p className="text-muted">Loading your profile...</p>
      </div>
    );
  }

  if (!configured) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h1 className="font-serif text-4xl">Profile</h1>
        <p className="mt-4 leading-relaxed text-ink-soft">
          Supabase is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to your env, run the SQL in supabase/migrations/001_init.sql, then sign in with Google.
        </p>
      </div>
    );
  }

  if (!email) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h1 className="font-serif text-4xl">Your profile</h1>
        <p className="mt-4 leading-relaxed text-ink-soft">
          Sign in with Google to see your certificates and stats. Your certificate name is locked to your account name.
        </p>
        <button
          type="button"
          onClick={signIn}
          className="mt-6 rounded-full bg-leaf px-7 py-3 font-medium text-white hover:bg-leaf-dark"
        >
          Sign in with Google
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="font-serif text-4xl">Your profile, your proof.</h1>
      <div className="mt-8 grid gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-line bg-white p-6">
          <h2 className="font-semibold">Account</h2>
          <p className="mt-3 text-lg font-semibold">{name}</p>
          <p className="text-sm text-muted">{email}</p>
          <p className="mt-3 text-sm text-muted">Google login only. Certificate names use your account name.</p>
        </div>
        <div className="rounded-2xl border border-line bg-white p-6">
          <h2 className="font-semibold">Tests taken</h2>
          <p className="mt-3 font-mono text-4xl font-semibold text-leaf">{testsTaken}</p>
          <p className="mt-1 text-sm text-muted">Max 3 tests per day, 1 attempt per video per 24 hours.</p>
        </div>
        <div className="rounded-2xl border border-line bg-white p-6">
          <h2 className="font-semibold">Certificates earned</h2>
          <p className="mt-3 font-mono text-4xl font-semibold text-leaf">{certs.length}</p>
          <p className="mt-1 text-sm text-muted">Each certificate is verifiable by anyone.</p>
        </div>
      </div>

      <h2 className="mt-12 font-serif text-3xl">Continue watching</h2>
      {inProgress.length === 0 ? (
        <p className="mt-4 leading-relaxed text-ink-soft">
          No videos in progress. Paste a YouTube link on the home page to start one.
        </p>
      ) : (
        <ul className="mt-6 space-y-4">
          {inProgress.map((row) => {
            const video = row.videos!;
            const total = video.duration_seconds > 0 ? video.duration_seconds : 0;
            const pct = total > 0 ? Math.min(100, Math.floor((row.max_watched_seconds / total) * 100)) : 0;
            const ready = pct >= 80;
            return (
              <li
                key={video.youtube_id}
                className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 sm:flex-row sm:items-center"
              >
                <img
                  src={`https://i.ytimg.com/vi/${video.youtube_id}/hqdefault.jpg`}
                  alt=""
                  width={160}
                  height={90}
                  loading="lazy"
                  className="h-auto w-full rounded-xl object-cover sm:w-40"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{video.title}</p>
                  <p className="text-sm text-muted">
                    by {video.creator} · Watched {formatClock(row.max_watched_seconds)} of {formatClock(total)}
                  </p>
                  <div
                    className="mt-3 h-2 overflow-hidden rounded-full bg-cream-dark"
                    role="progressbar"
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Watch progress"
                  >
                    <div className="h-full rounded-full bg-leaf" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-2 font-mono text-sm text-leaf">
                    {ready ? "Ready for the test" : `${pct}% watched`}
                  </p>
                </div>
                <Link
                  href={`/watch/${video.youtube_id}`}
                  className="shrink-0 rounded-full bg-leaf px-5 py-2 text-center text-sm font-medium text-white hover:bg-leaf-dark"
                >
                  Continue watching
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <h2 className="mt-12 font-serif text-3xl">My certificates</h2>
      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-danger-light px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}
      {certs.length === 0 ? (
        <p className="mt-4 leading-relaxed text-ink-soft">
          No certificates yet. Paste a YouTube link on the home page, watch 80 percent, and pass the test.
        </p>
      ) : (
        <ul className="mt-6 space-y-4">
          {certs.map((c) => (
            <li key={c.verify_id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-white p-5">
              <div>
                <p className="font-semibold">{c.video_title}</p>
                <p className="text-sm text-muted">
                  by {c.creator} · {c.score} / {c.total} ·{" "}
                  {new Date(c.issued_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                </p>
                <p className="mt-1 font-mono text-sm text-leaf">{c.verify_id}</p>
              </div>
              <Link
                href={`/certificate/${c.verify_id}`}
                className="rounded-full bg-leaf px-5 py-2 text-sm font-medium text-white hover:bg-leaf-dark"
              >
                View certificate
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
