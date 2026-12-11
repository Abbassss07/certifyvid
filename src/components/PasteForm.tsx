"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { extractVideoId } from "@/lib/youtube";
import { getAccessToken } from "@/lib/supabase-client";

export default function PasteForm() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const videoId = extractVideoId(url);
    if (!videoId) {
      setError("Paste a valid YouTube link, for example https://www.youtube.com/watch?v=...");
      return;
    }
    setLoading(true);
    try {
      // /api/video requires a signed-in user, so the video check
      // cannot be used anonymously to burn transcript credits.
      const token = await getAccessToken();
      const res = await fetch("/api/video", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ videoId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          (data as { error?: string }).error ??
            "Could not check this video. Try again.",
        );
        return;
      }
      router.push(`/watch/${videoId}`);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="w-full">
      <label htmlFor="youtube-url" className="text-sm font-medium">
        YouTube URL
      </label>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row">
        <input
          id="youtube-url"
          type="url"
          inputMode="url"
          autoComplete="off"
          placeholder="https://www.youtube.com/watch?v=..."
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          required
          className="min-w-0 flex-1 rounded-full border border-line bg-white px-5 py-3 text-base outline-none placeholder:text-muted focus:border-leaf focus:ring-2 focus:ring-leaf/20"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-full bg-leaf px-7 py-3 text-base font-medium text-white hover:bg-leaf-dark disabled:opacity-60"
        >
          {loading ? "Checking video..." : "Check video"}
        </button>
      </div>
      <p className="mt-3 text-sm text-muted">
        Sign in with Google to start. 10 minutes to 6 hours only. The video must have captions, and you must watch 80 percent of it first.
      </p>
      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-danger-light px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
