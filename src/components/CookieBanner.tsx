"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const STORAGE_KEY = "certifyvid:cookie-choice";

export default function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Defer the first read so the banner only appears after mount,
    // when localStorage is available. No server render shows the banner.
    const timer = window.setTimeout(() => {
      try {
        if (!localStorage.getItem(STORAGE_KEY)) setVisible(true);
      } catch {
        setVisible(true);
      }
    }, 0);
    const onReset = () => setVisible(true);
    window.addEventListener("certifyvid:cookie-reset", onReset);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("certifyvid:cookie-reset", onReset);
    };
  }, []);

  function choose(choice: "accepted" | "declined") {
    try {
      localStorage.setItem(STORAGE_KEY, choice);
    } catch {
      // Private mode, ignore.
    }
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Cookie consent"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-white shadow-[0_-4px_24px_rgba(0,0,0,0.08)]"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="text-sm leading-relaxed text-ink-soft">
          We use cookies to keep you signed in and save your watch progress. Declining still lets you browse, but
          sign-in and saving progress need cookies.{" "}
          <Link href="/cookies" className="font-medium text-leaf underline">
            Cookie policy
          </Link>
        </p>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => choose("declined")}
            className="rounded-full border border-line bg-white px-5 py-2 text-sm font-medium hover:text-ink"
          >
            Decline
          </button>
          <button
            type="button"
            onClick={() => choose("accepted")}
            className="rounded-full bg-leaf px-5 py-2 text-sm font-medium text-white hover:bg-leaf-dark"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}
