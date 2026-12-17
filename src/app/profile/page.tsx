"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabaseBrowser } from "@/lib/supabase-client";

interface Cert {
  verify_id: string;
  video_id: string;
  video_title: string;
  creator: string;
  score: number;
  total: number;
  issued_at: string;
}

interface InProgress {
  video_id: string;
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
  const router = useRouter();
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
        .select("verify_id, video_id, video_title, creator, score, total, issued_at")
        .eq("user_id", session.user.id)
        .order("issued_at", { ascending: false });
      if (certError) {
        setError("Your certificates could not be loaded. Check your connection and try again.");
      } else {
        setCerts((certData ?? []) as Cert[]);
      }
      // Videos started but not yet certified. Account-saved progress only;
      // progress saved only in this browser while signed out does not show here.
      const certifiedVideoIds = new Set(((certData ?? []) as Cert[]).map((c) => c.video_id));
      const { data: progData } = await client
        .from("watch_progress")
        .select("video_id, max_watched_seconds, updated_at, videos(youtube_id, title, creator, duration_seconds)")
        .eq("user_id", session.user.id)
        .order("updated_at", { ascending: false });
      const rows = ((progData ?? []) as unknown as InProgress[]).filter(
        (row) => row.videos && row.max_watched_seconds > 0 && !certifiedVideoIds.has(row.video_id),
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

  async function signOut() {
    const client = getSupabaseBrowser();
    if (!client) return;
    await client.auth.signOut();
    router.push("/");
    router.refresh();
  }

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
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6" aria-busy="true">
        <h1 className="font-display text-4xl font-extrabold">Your profile</h1>
        <p className="mt-4 text-muted" role="status">Loading your certificates and progress...</p>
      </div>
    );
  }

  if (!configured) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h1 className="font-display text-4xl font-extrabold">Profile</h1>
        <p className="mt-4 leading-relaxed text-ink-soft">
          Your profile is temporarily unavailable. Please try again later.
        </p>
      </div>
    );
  }

  if (!email) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h1 className="font-display text-4xl font-extrabold">Your profile</h1>
        <p className="mt-4 leading-relaxed text-ink-soft">
          Sign in with Google to see your certificates and stats. Your certificate name is locked to your account name.
        </p>
        <button
          type="button"
          onClick={signIn}
          className="mt-6 inline-flex min-h-11 items-center rounded-[10px] bg-ink px-7 py-3 font-medium text-white hover:bg-cobalt"
        >
          Sign in with Google
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-4xl font-extrabold">Your profile, your <span className="marker-underline">proof.</span></h1>
      <div className="mt-8 grid border-y border-line md:grid-cols-3">
        <div className="border-line py-6 md:border-l md:px-6 md:first:border-l-0 md:first:pl-0">
          <h2 className="font-semibold">Account</h2>
          <p className="mt-3 break-words text-lg font-semibold">{name}</p>
          <p className="break-all text-sm text-muted">{email}</p>
          <p className="mt-3 text-sm text-muted">Sign in is with Google only. Certificate names use your Google account name.</p>
          <button type="button" onClick={signOut} className="mt-5 inline-flex min-h-11 items-center rounded-[10px] border border-ink bg-white px-5 text-sm font-medium hover:bg-paper-2">
            Sign out
          </button>
        </div>
        <div className="border-line py-6 md:border-l md:px-6 md:first:border-l-0 md:first:pl-0">
          <h2 className="font-semibold">Tests taken</h2>
          <p className="mt-3 font-mono text-4xl font-semibold text-ink">{testsTaken}</p>
          <p className="mt-1 text-sm text-muted">Counts every test you started, passed or failed. Max 3 tests per day, 1 attempt per video per 24 hours.</p>
        </div>
        <div className="border-line py-6 md:border-l md:px-6 md:first:border-l-0 md:first:pl-0">
          <h2 className="font-semibold">Certificates earned</h2>
          <p className="mt-3 font-mono text-4xl font-semibold text-ink">{certs.length}</p>
          <p className="mt-1 text-sm text-muted">Each certificate is verifiable by anyone.</p>
        </div>
      </div>

      <h2 className="mt-12 font-display text-3xl font-extrabold">Continue watching</h2>
      {inProgress.length === 0 ? (
        <div className="mt-4 border-y border-line py-6">
          <p className="leading-relaxed text-ink-soft">No videos in progress yet.</p>
          <Link href="/#overview" className="mt-4 inline-flex min-h-11 items-center rounded-[10px] bg-ink px-6 py-3 font-medium text-white hover:bg-cobalt">Certify a video</Link>
        </div>
      ) : (
        <ul className="mt-6 border-t border-line">
          {inProgress.map((row) => {
            const video = row.videos!;
            const total = video.duration_seconds > 0 ? video.duration_seconds : 0;
            const pct = total > 0 ? Math.min(100, Math.floor((row.max_watched_seconds / total) * 100)) : 0;
            const ready = pct >= 80;
            return (
              <li
                key={video.youtube_id}
                className="flex flex-col gap-4 border-b border-line py-5 sm:flex-row sm:items-center"
              >
                <img
                  src={`https://i.ytimg.com/vi/${video.youtube_id}/hqdefault.jpg`}
                  alt=""
                  width={160}
                  height={90}
                  loading="lazy"
                  className="h-auto w-full object-cover sm:w-40"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{video.title}</p>
                  <p className="text-sm text-muted">
                    by {video.creator} · Watched {formatClock(row.max_watched_seconds)} of {formatClock(total)}
                  </p>
                  <div
                    className="mt-3 h-1.5 overflow-hidden bg-paper-2"
                    role="progressbar"
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Watch progress for ${video.title}`}
                  >
                    <div className="h-full bg-cobalt" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-2 font-mono text-sm text-ink-soft">
                    {ready ? "Ready for the test" : `${pct}% watched`}
                  </p>
                </div>
                <Link
                  href={ready ? `/test/${video.youtube_id}` : `/watch/${video.youtube_id}`}
                  className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-[10px] bg-ink px-5 py-2 text-center text-sm font-medium text-white hover:bg-cobalt"
                >
                  {ready ? "Take the test" : "Continue watching"}
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <h2 className="mt-12 font-display text-3xl font-extrabold">My certificates</h2>
      {error && (
        <div role="alert" className="mt-4 rounded-[10px] bg-danger-light px-4 py-3 text-sm text-danger">
          <p>{error}</p>
          <button type="button" onClick={() => window.location.reload()} className="mt-3 inline-flex min-h-11 items-center rounded-[10px] border border-danger bg-white px-5 font-medium text-danger">
            Try again
          </button>
        </div>
      )}
      {certs.length === 0 ? (
        <div className="mt-4 border-y border-line py-6">
          <p className="leading-relaxed text-ink-soft">No certificates yet. Paste a teaching video, watch 80 percent, and pass the timed test.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/#overview" className="inline-flex min-h-11 items-center rounded-[10px] bg-ink px-6 py-3 font-medium text-white hover:bg-cobalt">Certify a video</Link>
            <Link href="/test/demo" className="inline-flex min-h-11 items-center rounded-[10px] border border-ink bg-white px-6 py-3 font-medium hover:bg-paper-2">Try the demo test</Link>
          </div>
        </div>
      ) : (
        <ul className="mt-6 border-t border-line">
          {certs.map((c) => (
            <li key={c.verify_id} className="flex flex-wrap items-center justify-between gap-4 border-b border-line py-5">
              <div className="min-w-0">
                <p className="break-words font-semibold">{c.video_title}</p>
                <p className="text-sm text-muted">
                  by {c.creator} · {c.score} / {c.total} ·{" "}
                  {new Date(c.issued_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                </p>
                <p className="mt-1 font-mono text-sm text-ink-soft">{c.verify_id}</p>
              </div>
              <Link
                href={`/certificate/${c.verify_id}`}
                className="inline-flex min-h-11 items-center rounded-[10px] bg-ink px-5 py-2 text-sm font-medium text-white hover:bg-cobalt"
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
