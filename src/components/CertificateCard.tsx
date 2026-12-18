"use client";

import { useState } from "react";
import Link from "next/link";

export interface CertificateCardProps {
  name: string;
  videoTitle: string;
  creator: string;
  score: number;
  total: number;
  issuedAt: string;
  verifyId: string;
  verifyUrl: string;
  qrUrl?: string;
  /** owner: share/download. verifier: copy link and earn your own. */
  mode?: "owner" | "verifier";
}

export default function CertificateCard({
  name,
  videoTitle,
  creator,
  score,
  total,
  issuedAt,
  verifyId,
  verifyUrl,
  qrUrl,
  mode = "owner",
}: CertificateCardProps) {
  const [copied, setCopied] = useState(false);
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(verifyUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }
  return (
    <div className="certificate-sheet mx-auto max-w-3xl">
      <div className="certificate-card poster-shadow relative overflow-hidden rounded-[18px] border-2 border-ink bg-white p-1.5 print:shadow-none">
        <div aria-hidden="true" className="h-2.5 rounded-t-[12px] bg-cobalt" />
        <div className="certificate-inner px-6 py-8 sm:px-10 print:px-8 print:py-6">
          <div className="flex items-start justify-between gap-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
              CertifyVid · Verified assessment
            </p>
            <span aria-hidden="true" className="stamp flex h-[88px] w-[88px] shrink-0 rotate-[-10deg] flex-col items-center justify-center text-center">
              <span className="whitespace-nowrap font-mono text-[8px] font-bold uppercase leading-tight tracking-[0.12em]">Verified</span>
              <span className="text-xl font-extrabold leading-none">✓</span>
              <span className="whitespace-nowrap font-mono text-[7.5px] font-bold uppercase leading-tight tracking-[0.1em]">CertifyVid</span>
            </span>
          </div>
          <h2 className="mt-5 font-serif text-4xl leading-tight sm:text-5xl print:text-4xl">
            Certificate of Completion
          </h2>
          <p className="mt-8 text-sm text-muted print:mt-5">This is to certify that</p>
          <p className="mt-1 break-words border-b border-ink pb-2 font-serif text-3xl font-semibold sm:text-4xl print:text-3xl">
            {name}
          </p>
          <p className="mt-6 text-sm text-muted print:mt-4">has completed the video</p>
          <p className="mt-1 break-words text-lg font-semibold leading-snug">{videoTitle}</p>
          <p className="mt-1 text-sm text-muted">by {creator}</p>
          <div className="mt-8 flex flex-wrap items-end justify-between gap-6 border-t border-line pt-6 print:mt-5 print:pt-4">
            <dl className="grid grid-cols-3 gap-6 sm:gap-10">
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted">Score</dt>
                <dd className="mt-1 font-mono text-lg font-semibold">
                  {score} / {total}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted">Date</dt>
                <dd className="mt-1 text-sm font-semibold">{issuedAt}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted">Verify ID</dt>
                <dd className="mt-1 font-mono text-sm font-semibold">{verifyId}</dd>
              </div>
            </dl>
            <div className="flex items-center gap-4">
              {qrUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qrUrl} alt={`QR code to verify certificate ${verifyId}`} width={96} height={96} className="print:h-20 print:w-20" />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center border border-line font-mono text-[10px] text-muted">
                  {verifyId}
                </div>
              )}
              <p className="text-sm text-muted">
                Verify at
                <br />
                <Link href={verifyUrl} className="break-all font-mono text-xs text-ink underline decoration-marker decoration-4 underline-offset-2">
                  {verifyUrl.replace("https://", "")}
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-6 flex flex-col items-center justify-center gap-3 print:hidden sm:flex-row">
        {mode === "owner" ? (
          <>
            <a
              href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(verifyUrl)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center rounded-[10px] bg-ink px-6 py-3 text-sm font-medium text-white hover:bg-cobalt"
            >
              Share on LinkedIn
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-11 items-center rounded-[10px] border border-ink bg-white px-6 py-3 text-sm font-medium hover:bg-paper-2"
            >
              Download PDF
            </button>
          </>
        ) : (
          <Link
            href="/#overview"
            className="inline-flex min-h-11 items-center rounded-[10px] bg-ink px-6 py-3 text-sm font-medium text-white hover:bg-cobalt"
          >
            Earn your own certificate
          </Link>
        )}
        <button
          type="button"
          onClick={copyLink}
          className="inline-flex min-h-11 items-center rounded-[10px] border border-ink bg-white px-6 py-3 text-sm font-medium hover:bg-paper-2"
        >
          {copied ? "Link copied" : "Copy verification link"}
        </button>
      </div>
      <p className="mt-4 text-[13px] text-ink-soft print:mt-3">
        Self-issued record of a CertifyVid timed test. Not an accredited qualification, and not issued or endorsed by YouTube or the video creator.
      </p>
    </div>
  );
}
