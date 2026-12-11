"use client";

import Link from "next/link";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
      <h1 className="font-serif text-4xl">Something went wrong</h1>
      <p className="mx-auto mt-4 max-w-xl leading-relaxed text-ink-soft">
        This page could not be loaded. Try again, and if it keeps happening,
        come back in a few minutes.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-full bg-leaf px-6 py-3 font-medium text-white hover:bg-leaf-dark"
        >
          Try again
        </button>
        <Link
          href="/"
          className="rounded-full border border-ink bg-white px-6 py-3 font-medium hover:bg-cream-dark"
        >
          Back to home
        </Link>
      </div>
    </div>
  );
}
