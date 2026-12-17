"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { extractVideoId } from "@/lib/youtube";
import { getAccessToken, getSupabaseBrowser } from "@/lib/supabase-client";

export default function PasteForm() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const auth = new URLSearchParams(window.location.search).get("auth");
      if (auth === "failed") {
        setError("Sign-in did not complete. Try Sign in with Google again.");
      } else if (auth === "setup-needed") {
        setError("Sign-in is temporarily unavailable. Please try again later.");
      }
      try {
        const saved = sessionStorage.getItem("certifyvid:pending-url");
        if (saved) setUrl(saved);
      } catch {
        // Private mode, ignore.
      }
    }, 0);
    const client = getSupabaseBrowser();
    if (!client) {
      const t2 = window.setTimeout(() => setSignedIn(false), 0);
      return () => {
        window.clearTimeout(timer);
        window.clearTimeout(t2);
      };
    }
    client.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)));
    const { data: listener } = client.auth.onAuthStateChange((_e, session) =>
      setSignedIn(Boolean(session)),
    );
    return () => {
      window.clearTimeout(timer);
      listener.subscription.unsubscribe();
    };
  }, []);

  async function signIn() {
    const client = getSupabaseBrowser();
    if (!client) return;
    try {
      if (url.trim()) sessionStorage.setItem("certifyvid:pending-url", url.trim());
    } catch {
      // Private mode, ignore.
    }
    await client.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (signedIn !== true) {
      const existing = await getAccessToken();
      if (!existing) {
        await signIn();
        return;
      }
      setSignedIn(true);
    }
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
      try {
        sessionStorage.removeItem("certifyvid:pending-url");
      } catch {
        // Ignore.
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
      <label htmlFor="youtube-url" className="text-sm font-bold">
        Paste a YouTube teaching video link
      </label>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row">
        <input
          id="youtube-url"
          type="text"
          inputMode="url"
          autoComplete="off"
          placeholder="youtube.com/watch?v=..."
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          required
          aria-describedby={error ? "youtube-url-hint youtube-url-error" : "youtube-url-hint"}
          aria-invalid={Boolean(error)}
          className="min-h-12 min-w-0 flex-1 rounded-[12px] border-2 border-ink bg-white px-4 py-3 text-base shadow-[4px_4px_0_0_var(--color-cobalt-light)] placeholder:text-muted focus:border-cobalt"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[12px] bg-ink px-7 py-3 text-base font-bold text-white hover:bg-cobalt disabled:opacity-60"
        >
          {loading
            ? "Checking video..."
            : signedIn === false
              ? "Sign in with Google to start"
              : "Check video"}
        </button>
      </div>
      <p id="youtube-url-hint" className="mt-3 text-sm leading-relaxed text-ink-soft">
        Public teaching videos only, 10 minutes to 6 hours, with English captions. Shorts, music, gaming, comedy, and live streams are not eligible. You watch 80 percent before the test unlocks.
      </p>
      {error && (
        <p id="youtube-url-error" role="alert" className="mt-3 rounded-[10px] bg-danger-light px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
