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
    <div className="certificate-sheet mx-auto max-w-2xl">
      <div className="certificate-card rounded-2xl border-2 border-leaf bg-white px-6 py-10 text-center shadow-sm sm:px-12">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-leaf text-2xl print:h-11 print:w-11 print:text-xl font-bold text-leaf" aria-hidden="true">
          C
        </div>
        <p className="mt-4 text-xs font-semibold tracking-[0.25em] text-leaf print:mt-3">
          CERTIFYVID · VERIFIED ASSESSMENT
        </p>
        <h2 className="mt-3 font-serif text-4xl leading-tight sm:text-5xl print:text-4xl">
          Certificate of Completion
        </h2>
        <div className="mx-auto mt-5 h-px w-24 bg-leaf print:mt-3" />
        <p className="mt-6 text-sm text-muted print:mt-4">This is to certify that</p>
        <p className="mt-2 break-words border-b-2 border-leaf pb-2 font-serif text-3xl font-semibold print:mx-auto print:max-w-md">
          {name}
        </p>
        <p className="mt-6 text-sm text-muted print:mt-4">has completed the video</p>
        <p className="mt-2 break-words text-lg font-semibold leading-snug">{videoTitle}</p>
        <p className="mt-1 text-sm text-muted">by {creator}</p>
        <dl className="mt-8 grid grid-cols-1 gap-4 border-t border-line pt-6 text-center print:mt-5 print:grid-cols-3 print:pt-4 sm:grid-cols-3">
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
        <div className="mt-8 flex items-center justify-center gap-4 border-t border-line pt-6 print:mt-5 print:pt-4">
          {qrUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qrUrl} alt={`QR code to verify certificate ${verifyId}`} width={96} height={96} className="print:h-20 print:w-20" />
          ) : (
            <div className="flex h-24 w-24 items-center justify-center border border-line font-mono text-[10px] text-muted">
              {verifyId}
            </div>
          )}
          <p className="text-left text-sm text-muted">
            Verify at
            <br />
            <Link href={verifyUrl} className="break-all font-mono text-xs text-leaf underline">
              {verifyUrl.replace("https://", "")}
            </Link>
          </p>
        </div>
      </div>
      <div className="mt-6 flex flex-col items-center justify-center gap-3 print:hidden sm:flex-row">
        {mode === "owner" ? (
          <>
            <a
              href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(verifyUrl)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center rounded-full bg-leaf px-6 py-3 text-sm font-medium text-white hover:bg-leaf-dark"
            >
              Share on LinkedIn
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-11 items-center rounded-full border border-ink bg-white px-6 py-3 text-sm font-medium hover:bg-cream-dark"
            >
              Download PDF
            </button>
          </>
        ) : (
          <Link
            href="/#overview"
            className="inline-flex min-h-11 items-center rounded-full bg-leaf px-6 py-3 text-sm font-medium text-white hover:bg-leaf-dark"
          >
            Earn your own certificate
          </Link>
        )}
        <button
          type="button"
          onClick={copyLink}
          className="inline-flex min-h-11 items-center rounded-full border border-ink bg-white px-6 py-3 text-sm font-medium hover:bg-cream-dark"
        >
          {copied ? "Link copied" : "Copy verification link"}
        </button>
      </div>
      <p className="mt-4 text-center text-xs text-muted print:mt-3">
        This certificate confirms completion of a timed assessment on this video. It is not an accredited qualification.
      </p>
    </div>
  );
}
