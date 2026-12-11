"use client";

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
}: CertificateCardProps) {
  return (
    <div className="mx-auto max-w-2xl">
      <div className="rounded-2xl border-2 border-leaf bg-white px-6 py-10 text-center shadow-sm sm:px-12">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-leaf text-2xl font-bold text-leaf" aria-hidden="true">
          C
        </div>
        <p className="mt-4 text-xs font-semibold tracking-[0.25em] text-leaf">
          CERTIFYVID · VERIFIED ASSESSMENT
        </p>
        <h2 className="mt-3 font-serif text-4xl leading-tight sm:text-5xl">
          Certificate of Completion
        </h2>
        <div className="mx-auto mt-5 h-px w-24 bg-leaf" />
        <p className="mt-6 text-sm text-muted">This is to certify that</p>
        <p className="mt-2 border-b-2 border-leaf pb-2 font-serif text-3xl font-semibold">
          {name}
        </p>
        <p className="mt-6 text-sm text-muted">has completed the video course</p>
        <p className="mt-2 text-lg font-semibold leading-snug">{videoTitle}</p>
        <p className="mt-1 text-sm text-muted">by {creator}</p>
        <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-line pt-6 text-center">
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
        <div className="mt-8 flex items-center justify-center gap-4 border-t border-line pt-6">
          {qrUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qrUrl} alt={`QR code to verify certificate ${verifyId}`} width={96} height={96} />
          ) : (
            <div className="flex h-24 w-24 items-center justify-center border border-line font-mono text-[10px] text-muted">
              {verifyId}
            </div>
          )}
          <p className="text-left text-sm text-muted">
            Verify at
            <br />
            <Link href={verifyUrl} className="font-mono text-xs text-leaf underline">
              {verifyUrl.replace("https://", "")}
            </Link>
          </p>
        </div>
      </div>
      <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <a
          href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(verifyUrl)}`}
          target="_blank"
          rel="noreferrer"
          className="rounded-full bg-leaf px-6 py-3 text-sm font-medium text-white hover:bg-leaf-dark"
        >
          Share on LinkedIn
        </a>
        <button
          type="button"
          onClick={() => window.print()}
          className="rounded-full border border-ink bg-white px-6 py-3 text-sm font-medium hover:bg-cream-dark"
        >
          Download PDF
        </button>
      </div>
      <p className="mt-4 text-center text-xs text-muted">
        This certificate confirms completion of a timed assessment on this video. It is not an accredited qualification.
      </p>
    </div>
  );
}
