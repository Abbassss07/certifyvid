"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { RULES } from "@/lib/rules";
import { getAccessToken } from "@/lib/supabase-client";

interface YTPlayer {
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlaybackRate: () => number;
  setPlaybackRate: (rate: number) => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  pauseVideo: () => void;
  playVideo: () => void;
  destroy: () => void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        id: string,
        opts: {
          videoId: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: () => void;
            onStateChange?: (e: { data: number }) => void;
          };
        },
      ) => YTPlayer;
      PlayerState?: { PLAYING: number; PAUSED: number; ENDED: number };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

export interface WatchVideo {
  videoId: string;
  title: string;
  creator: string;
  durationSeconds: number;
  thumbnail: string;
}

function formatTime(s: number): string {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`
    : `${m}:${String(sec).padStart(2, "0")}`;
}

export default function WatchClient({
  video,
  questionsReady,
}: {
  video: WatchVideo;
  questionsReady: boolean;
}) {
  const router = useRouter();
  const playerRef = useRef<YTPlayer | null>(null);
  const maxWatchedRef = useRef(0);
  const lastSavedServerRef = useRef(-1);
  const lastSaveAttemptRef = useRef(0);
  const [ready, setReady] = useState(false);
  const [current, setCurrent] = useState(0);
  const [maxWatched, setMaxWatched] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [signedIn, setSignedIn] = useState<boolean | null>(null);

  const storageKey = `certifyvid:watch:${video.videoId}`;
  const progress = video.durationSeconds > 0 ? maxWatched / video.durationSeconds : 0;
  const unlocked = progress >= RULES.watchRequired;

  /**
   * Save the furthest watched point to the signed-in user's account.
   * Silent on failure or when not signed in: localStorage still holds
   * the progress, and the next save retries. Never saves a smaller
   * value than the last one the server confirmed.
   */
  const saveToServer = useCallback(
    async (seconds: number, keepalive = false): Promise<number | null> => {
      if (seconds <= lastSavedServerRef.current) return lastSavedServerRef.current;
      try {
        const token = await getAccessToken();
        if (!token) return null;
        const res = await fetch("/api/watch/progress", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ videoId: video.videoId, maxWatchedSeconds: Math.floor(seconds) }),
          keepalive,
        });
        if (!res.ok) return null;
        const data = (await res.json().catch(() => ({}))) as { maxWatchedSeconds?: number };
        if (typeof data.maxWatchedSeconds === "number") {
          lastSavedServerRef.current = data.maxWatchedSeconds;
          return data.maxWatchedSeconds;
        }
        return null;
      } catch {
        // Offline or server error: localStorage still has it, retry later.
        return null;
      }
    },
    [video.videoId],
  );

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(storageKey) ?? 0);
      if (Number.isFinite(saved) && saved > 0) {
        maxWatchedRef.current = Math.min(saved, video.durationSeconds);
        setMaxWatched(maxWatchedRef.current);
      }
    } catch {
      // Private mode, ignore.
    }
    // The account copy is authoritative when signed in: a locally
    // edited value must not unlock the test. Silent when not signed
    // in: localStorage-only behaviour, no error shown.
    let cancelled = false;
    (async () => {
      try {
        const token = await getAccessToken();
        if (!cancelled) setSignedIn(Boolean(token));
        if (!token || cancelled) return;
        const res = await fetch(
          `/api/watch/progress?videoId=${encodeURIComponent(video.videoId)}`,
          { headers: { Authorization: `Bearer ${token}` } },
        );
        if (!res.ok || cancelled) return;
        const data = (await res.json().catch(() => ({}))) as { maxWatchedSeconds?: number };
        const server = Number(data.maxWatchedSeconds) || 0;
        lastSavedServerRef.current = server;
        maxWatchedRef.current = Math.min(server, video.durationSeconds);
        setMaxWatched(maxWatchedRef.current);
        try {
          localStorage.setItem(storageKey, String(Math.floor(maxWatchedRef.current)));
        } catch {
          // Ignore.
        }
      } catch {
        // Ignore: localStorage progress still applies.
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    const initPlayer = () => {
      if (cancelled || !window.YT || playerRef.current) return;
      playerRef.current = new window.YT.Player("yt-player", {
        videoId: video.videoId,
        playerVars: { rel: 0, modestbranding: 1 },
        events: { onReady: () => setReady(true) },
      });
    };
    if (window.YT) {
      initPlayer();
    } else {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      document.body.appendChild(script);
      window.onYouTubeIframeAPIReady = initPlayer;
    }
    return () => {
      cancelled = true;
    };
  }, [video.videoId]);

  useEffect(() => {
    if (!ready) return;
    const timer = window.setInterval(() => {
      const player = playerRef.current;
      if (!player) return;
      try {
        const now = player.getCurrentTime();
        const rate = player.getPlaybackRate();
        if (rate > RULES.maxPlaybackRate) {
          player.setPlaybackRate(RULES.maxPlaybackRate);
          setNote(`Playback is capped at ${RULES.maxPlaybackRate}x. Faster speeds do not count.`);
        }
        if (now > maxWatchedRef.current + 2) {
          player.seekTo(maxWatchedRef.current, true);
          setNote("Skipping forward does not count. The player was moved back to where you left off.");
          return;
        }
        if (now > maxWatchedRef.current) {
          maxWatchedRef.current = now;
          setMaxWatched(now);
          try {
            localStorage.setItem(storageKey, String(Math.floor(now)));
          } catch {
            // Ignore.
          }
          // Save to the account at most every 10 seconds while watching.
          const nowMs = Date.now();
          if (nowMs - lastSaveAttemptRef.current >= 10_000) {
            lastSaveAttemptRef.current = nowMs;
            void saveToServer(now);
          }
        }
        setCurrent(now);
      } catch {
        // Player not ready yet.
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [ready, storageKey, saveToServer]);

  useEffect(() => {
    if (!note) return;
    const timer = window.setTimeout(() => setNote(""), 6000);
    return () => window.clearTimeout(timer);
  }, [note]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        playerRef.current?.pauseVideo();
        // Save the account copy when the tab is hidden, so progress is
        // not lost if the tab is closed from the background.
        void saveToServer(maxWatchedRef.current, true);
      }
    };
    const onBeforeUnload = () => {
      void saveToServer(maxWatchedRef.current, true);
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [saveToServer]);

  const startTest = useCallback(async () => {
    setError("");
    // Flush the final watch progress first, so the server gate and the
    // screen agree. A stale save used to strand users at a 403.
    const saved = await saveToServer(maxWatchedRef.current);
    if (saved !== null && saved < video.durationSeconds * RULES.watchRequired) {
      setError(
        "Your watch progress is still saving to your account. Keep watching for a few seconds, then tap Continue to the test again.",
      );
      return;
    }
    if (!questionsReady) {
      setGenerating(true);
      try {
        const token = await getAccessToken();
        const res = await fetch("/api/generate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ videoId: video.videoId }),
        });
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        if (!res.ok) {
          setError(data.error ?? "Questions could not be generated. Sign in and try again.");
          return;
        }
      } catch {
        setError("Could not generate questions. Check your connection and try again.");
        return;
      } finally {
        setGenerating(false);
      }
    }
    router.push(`/test/${video.videoId}`);
  }, [questionsReady, router, video.videoId, video.durationSeconds, saveToServer]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">Watch · 80 percent to unlock the test</p>
      <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight sm:text-4xl">{video.title}</h1>
      <p className="mt-2 text-muted">
        by {video.creator} · {formatTime(video.durationSeconds)}
      </p>

      {signedIn === false && (
        <p role="status" className="mt-6 rounded-[14px] border-2 border-cobalt bg-paper-2 px-5 py-4 text-sm leading-relaxed text-ink">
          You are not signed in. Watch progress is saved only in this browser, and the test needs a Google account. Use Sign in with Google in the header to save progress to your account.
        </p>
      )}
      <div className="poster-shadow relative mt-8 overflow-hidden rounded-[18px] border-2 border-ink bg-black">
        {!ready && (
          <p role="status" className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-white">
            Loading the video player. If this stays blank, YouTube may be blocked on this network.
          </p>
        )}
        <div id="yt-player" className="aspect-video w-full" />
      </div>

      <div className="mt-6 border-t-2 border-ink py-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="font-semibold">
            Watched {formatTime(maxWatched)} of {formatTime(video.durationSeconds)}
          </p>
          <p className="font-mono text-sm text-ink-soft">{Math.floor(progress * 100)}%</p>
        </div>
        <div
          className="mt-3 h-1.5 overflow-hidden bg-paper-2"
          role="progressbar"
          aria-valuenow={Math.floor(progress * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Watch progress"
        >
          <div
            className="h-full bg-cobalt transition-all"
            style={{ width: `${Math.min(100, progress * 100)}%` }}
          />
        </div>
        <p className="mt-3 text-sm text-muted">
          You need {Math.round(RULES.watchRequired * 100)}% to unlock the test. Speed up to {RULES.maxPlaybackRate}x counts in full. Skipping forward does not count, and hiding this tab pauses the player.
          {!unlocked && (
            <> About {Math.max(1, Math.ceil((video.durationSeconds * RULES.watchRequired - maxWatched) / 60))} more minutes of watching to go, half that at 2x.</>
          )}
        </p>
        {note && (
          <p role="status" className="mt-3 rounded-[10px] bg-paper-2 px-4 py-3 text-sm">
            {note}
          </p>
        )}
        {error && (
          <p role="alert" className="mt-3 rounded-[10px] bg-danger-light px-4 py-3 text-sm text-danger">
            {error}
          </p>
        )}
        <button
          type="button"
          onClick={startTest}
          disabled={!unlocked || generating}
          className="mt-6 inline-flex min-h-11 items-center rounded-[10px] bg-ink px-7 py-3 font-medium text-white hover:bg-cobalt disabled:cursor-not-allowed disabled:opacity-50"
        >
          {generating
            ? "Generating questions..."
            : unlocked
              ? "Continue to the test"
              : `Watch ${Math.round(RULES.watchRequired * 100)}% to unlock the test`}
        </button>
        {!unlocked && (
          <p className="mt-3 text-sm text-muted">
            Current time: {formatTime(current)}. The test unlocks at {formatTime(video.durationSeconds * RULES.watchRequired)} watched.
          </p>
        )}
        {generating && (
          <p role="status" className="mt-3 text-sm text-muted">
            Questions are being generated from the captions. This can take up to a minute. Keep this tab open.
          </p>
        )}
        {unlocked && !generating && (
          <p className="mt-3 text-sm text-muted">
            Next you will see the test rules and confirm them before the timer starts. Nothing is timed yet.
          </p>
        )}
      </div>
    </div>
  );
}
