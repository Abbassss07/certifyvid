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
  const [ready, setReady] = useState(false);
  const [current, setCurrent] = useState(0);
  const [maxWatched, setMaxWatched] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  const storageKey = `certifyvid:watch:${video.videoId}`;
  const progress = video.durationSeconds > 0 ? maxWatched / video.durationSeconds : 0;
  const unlocked = progress >= RULES.watchRequired;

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
        }
        setCurrent(now);
      } catch {
        // Player not ready yet.
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [ready, storageKey]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) playerRef.current?.pauseVideo();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const startTest = useCallback(async () => {
    setError("");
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
  }, [questionsReady, router, video.videoId]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="text-sm font-semibold tracking-[0.2em] text-leaf">WATCH</p>
      <h1 className="mt-3 font-serif text-3xl leading-tight sm:text-4xl">{video.title}</h1>
      <p className="mt-2 text-muted">
        by {video.creator} · {formatTime(video.durationSeconds)}
      </p>

      <div className="mt-8 overflow-hidden rounded-2xl border border-line bg-black">
        <div id="yt-player" className="aspect-video w-full" />
      </div>

      <div className="mt-6 rounded-2xl border border-line bg-white p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="font-semibold">
            Watched {formatTime(maxWatched)} of {formatTime(video.durationSeconds)}
          </p>
          <p className="font-mono text-sm text-leaf">{Math.floor(progress * 100)}%</p>
        </div>
        <div
          className="mt-3 h-3 overflow-hidden rounded-full bg-cream-dark"
          role="progressbar"
          aria-valuenow={Math.floor(progress * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Watch progress"
        >
          <div
            className="h-full rounded-full bg-leaf transition-all"
            style={{ width: `${Math.min(100, progress * 100)}%` }}
          />
        </div>
        <p className="mt-3 text-sm text-muted">
          You need {Math.round(RULES.watchRequired * 100)}% to unlock the test. Speed up to {RULES.maxPlaybackRate}x counts in full. Skipping forward does not count, and hiding this tab pauses the player.
        </p>
        {note && (
          <p role="status" className="mt-3 rounded-xl bg-cream-dark px-4 py-3 text-sm">
            {note}
          </p>
        )}
        {error && (
          <p role="alert" className="mt-3 rounded-xl bg-danger-light px-4 py-3 text-sm text-danger">
            {error}
          </p>
        )}
        <button
          type="button"
          onClick={startTest}
          disabled={!unlocked || generating}
          className="mt-6 rounded-full bg-leaf px-7 py-3 font-medium text-white hover:bg-leaf-dark disabled:cursor-not-allowed disabled:opacity-50"
        >
          {generating
            ? "Generating questions..."
            : unlocked
              ? "Start test, fullscreen"
              : `Watch ${Math.round(RULES.watchRequired * 100)}% to unlock the test`}
        </button>
        {!unlocked && (
          <p className="mt-3 text-sm text-muted">
            Current time: {formatTime(current)}. The test unlocks at {formatTime(video.durationSeconds * RULES.watchRequired)} watched.
          </p>
        )}
      </div>
    </div>
  );
}
