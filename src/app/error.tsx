"use client";

import Link from "next/link";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
      <h1 className="font-display text-4xl font-semibold">Something went wrong</h1>
      <p className="mx-auto mt-4 max-w-xl leading-relaxed text-ink-soft">
        This page could not be loaded. Try again, and if it keeps happening,
        come back in a few minutes.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-[3px] bg-ink px-6 py-3 font-medium text-white hover:bg-seal-dark"
        >
          Try again
        </button>
        <Link
          href="/"
          className="rounded-[3px] border border-ink bg-white px-6 py-3 font-medium hover:bg-paper-2"
        >
          Back to home
        </Link>
      </div>
    </div>
  );
}
