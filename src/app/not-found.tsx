import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
      <p className="text-sm font-semibold tracking-[0.2em] text-leaf">404</p>
      <h1 className="mt-3 font-serif text-4xl">Page not found</h1>
      <p className="mx-auto mt-4 max-w-xl leading-relaxed text-ink-soft">
        This page does not exist. If you were checking a certificate, there is
        no certificate with that ID. Check the ID and try again.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/verify"
          className="rounded-full bg-leaf px-6 py-3 font-medium text-white hover:bg-leaf-dark"
        >
          Verify a certificate
        </Link>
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
