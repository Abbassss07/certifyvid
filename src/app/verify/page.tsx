"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function VerifyPage() {
  const router = useRouter();
  const [id, setId] = useState("");
  const [error, setError] = useState("");

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const raw = id.trim().toUpperCase();
    const match = raw.match(/CV-[A-Z0-9]{4,}-[A-Z0-9]{2,}/);
    const value = match ? match[0] : raw.replace(/\s+/g, "");
    if (!/^CV-[A-Z0-9]+-[A-Z0-9]+$/.test(value)) {
      setError("That does not look like a verification ID. It looks like CV-8K2N4-1QX7P and is printed on the certificate. You can also paste the full verification link.");
      return;
    }
    router.push(`/verify/${encodeURIComponent(value)}`);
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6"><div aria-hidden="true" className="mb-6 flex items-center gap-5"><span className="dot-grid h-10 w-16" /><span className="text-2xl font-extrabold text-seal">+</span><span className="h-2.5 w-20 bg-seal" /></div>
      <h1 className="font-display text-5xl font-extrabold tracking-tight">Verify a <span className="marker-underline">certificate</span></h1>
      <p className="mt-4 leading-relaxed text-ink-soft">
        Every CertifyVid certificate has a unique verification ID and a QR code. Enter the ID to check it against the record on file.
      </p>
      <form onSubmit={onSubmit} className="mt-8 border-t-2 border-ink pt-6">
        <label htmlFor="verify-id" className="text-sm font-bold">
          Verification ID
        </label>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <input
            id="verify-id"
            type="text"
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            placeholder="CV-8K2N4-1QX7P"
            value={id}
            onChange={(e) => setId(e.target.value)}
            required
            aria-describedby={error ? "verify-id-hint verify-id-error" : "verify-id-hint"}
            aria-invalid={Boolean(error)}
            className="min-h-12 min-w-0 flex-1 rounded-[12px] border-2 border-ink bg-white px-4 py-3 font-mono text-base shadow-[4px_4px_0_0_var(--color-cobalt-light)] placeholder:text-muted focus:border-cobalt"
          />
          <button type="submit" className="inline-flex min-h-11 items-center justify-center rounded-[10px] bg-ink px-7 py-3 font-medium text-white hover:bg-cobalt">
            Verify
          </button>
        </div>
        <p id="verify-id-hint" className="mt-3 text-sm text-muted">
          The ID is printed on the certificate and in its QR code link, for example CV-8K2N4-1QX7P.
        </p>
        {error && (
          <p id="verify-id-error" role="alert" className="mt-3 rounded-[10px] bg-danger-light px-4 py-3 text-sm text-danger">
            {error}
          </p>
        )}
      </form>
      <section className="mt-12 border-t border-line pt-8">
        <h2 className="font-display text-2xl font-bold">What a result shows</h2>
        <dl className="mt-4 divide-y divide-line">
          <div className="grid gap-1 py-3 sm:grid-cols-[200px_1fr]">
            <dt className="font-semibold">It shows</dt>
            <dd className="text-ink-soft">The name, video, creator, score, and date on the record, and the rules the test was taken under.</dd>
          </div>
          <div className="grid gap-1 py-3 sm:grid-cols-[200px_1fr]">
            <dt className="font-semibold">It does not show</dt>
            <dd className="text-ink-soft">An accredited qualification. CertifyVid certificates are self-issued records of a timed test. They are not issued or endorsed by YouTube or the video creator.</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
