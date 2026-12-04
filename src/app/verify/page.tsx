"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function VerifyPage() {
  const router = useRouter();
  const [id, setId] = useState("");
  const [error, setError] = useState("");

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const value = id.trim().toUpperCase();
    if (!value) {
      setError("Enter a verification ID, for example CV-8K2N-41.");
      return;
    }
    router.push(`/verify/${encodeURIComponent(value)}`);
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="font-serif text-4xl">Verify a certificate</h1>
      <p className="mt-4 leading-relaxed text-ink-soft">
        Every CertifyVid certificate has a unique verification ID and a QR code. Enter the ID to check whether it is real.
      </p>
      <form onSubmit={onSubmit} className="mt-8 rounded-2xl border border-line bg-white p-6">
        <label htmlFor="verify-id" className="text-sm font-medium">
          Verification ID
        </label>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <input
            id="verify-id"
            type="text"
            autoComplete="off"
            placeholder="CV-8K2N-41"
            value={id}
            onChange={(e) => setId(e.target.value)}
            required
            className="min-w-0 flex-1 rounded-full border border-line bg-white px-5 py-3 font-mono outline-none placeholder:text-muted focus:border-leaf focus:ring-2 focus:ring-leaf/20"
          />
          <button type="submit" className="rounded-full bg-leaf px-7 py-3 font-medium text-white hover:bg-leaf-dark">
            Verify
          </button>
        </div>
        {error && (
          <p role="alert" className="mt-3 rounded-xl bg-danger-light px-4 py-3 text-sm text-danger">
            {error}
          </p>
        )}
      </form>
    </div>
  );
}
