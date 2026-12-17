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
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="font-display text-4xl font-semibold">Verify a certificate</h1>
      <p className="mt-4 leading-relaxed text-ink-soft">
        Every CertifyVid certificate has a unique verification ID and a QR code. Enter the ID to check whether it is real.
      </p>
      <form onSubmit={onSubmit} className="mt-8 border-t-2 border-ink pt-6">
        <label htmlFor="verify-id" className="text-sm font-medium">
          Verification ID
        </label>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <input
            id="verify-id"
            type="text"
            autoComplete="off"
            placeholder="CV-8K2N4-1QX7P"
            value={id}
            onChange={(e) => setId(e.target.value)}
            required
            aria-describedby={error ? "verify-id-hint verify-id-error" : "verify-id-hint"}
            aria-invalid={Boolean(error)}
            className="min-h-11 min-w-0 flex-1 rounded-[3px] border border-line-strong bg-white px-4 py-3 font-mono placeholder:text-muted focus:border-ink"
          />
          <button type="submit" className="inline-flex min-h-11 items-center justify-center rounded-[3px] bg-ink px-7 py-3 font-medium text-white hover:bg-seal-dark">
            Verify
          </button>
        </div>
        <p id="verify-id-hint" className="mt-3 text-sm text-muted">
          The ID is printed on the certificate and in its QR code link, for example CV-8K2N4-1QX7P.
        </p>
        {error && (
          <p id="verify-id-error" role="alert" className="mt-3 rounded-[3px] bg-danger-light px-4 py-3 text-sm text-danger">
            {error}
          </p>
        )}
      </form>
    </div>
  );
}
