import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
      <p className="font-mono text-sm text-muted">404 · No record at this address</p>
      <h1 className="mt-3 font-display text-4xl font-semibold">Page not found</h1>
      <p className="mx-auto mt-4 max-w-xl leading-relaxed text-ink-soft">
        This page does not exist. If you were checking a certificate, there is
        no certificate with that ID. Check the ID and try again.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/verify"
          className="rounded-[3px] bg-ink px-6 py-3 font-medium text-white hover:bg-seal-dark"
        >
          Verify a certificate
        </Link>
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
