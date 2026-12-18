import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { cache } from "react";
import { rateLimited, clientIp } from "@/lib/rate-limit";
import type { Metadata } from "next";
import CertificateCard from "@/components/CertificateCard";
import { getSupabaseAdmin } from "@/lib/supabase";
import { qrDataUrl, VERIFY_ID_PATTERN } from "@/lib/types";
import { RULES } from "@/lib/rules";

export const dynamic = "force-dynamic";

// cache(): metadata and page share one DB lookup per request.
const loadCertificate = cache(async (rawId: string) => {
  const id = rawId.trim().toUpperCase();
  if (!VERIFY_ID_PATTERN.test(id)) return null;
  const admin = getSupabaseAdmin();
  if (!admin) return null;
  const { data } = await admin
    .from("certificates")
    .select(
      "verify_id, name, video_title, creator, score, total, issued_at, duration_seconds, videos(duration_seconds)",
    )
    .eq("verify_id", id)
    .single();
  return data;
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const data = await loadCertificate(id);
  if (!data) return { title: "Verify a certificate, CertifyVid" };
  const title = `${data.name} passed ${data.video_title}, CertifyVid`;
  const description = `Verified CertifyVid certificate: ${data.score} of ${data.total} on a timed test about ${data.video_title} by ${data.creator}.`;
  return {
    title,
    description,
    openGraph: { title, description },
    twitter: { card: "summary", title, description },
  };
}

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.round((seconds % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m} minutes`;
}

export default async function VerifyIdPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  // Slow verify-ID enumeration through the page itself; the API
  // limit alone was bypassable here (2026-12-18).
  if (rateLimited(`verify-page:${clientIp(await headers())}`, 60)) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h1 className="font-display text-3xl font-extrabold">Too many lookups</h1>
        <p className="mt-4 leading-relaxed text-ink-soft">
          Please wait a minute and try again.
        </p>
      </div>
    );
  }
  const admin = getSupabaseAdmin();
  if (!admin) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h1 className="font-display text-3xl font-extrabold">Verification is not available yet</h1>
        <p className="mt-4 leading-relaxed text-ink-soft">
          Certificate verification is temporarily unavailable. Please try again later.
        </p>
      </div>
    );
  }
  const data = await loadCertificate(id);
  if (!data) notFound();
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://certifyvid.online";
  const verifyUrl = `${baseUrl}/verify/${data.verify_id}`;
  const qr = await qrDataUrl(verifyUrl);
  const video = data.videos as unknown as { duration_seconds: number } | null;
  const durationSeconds =
    (data as { duration_seconds?: number | null }).duration_seconds ??
    video?.duration_seconds ??
    0;
  const rules: [string, string][] = [
    ...(durationSeconds
      ? [["Video length", formatDuration(durationSeconds)] as [string, string]]
      : []),
    ["Watch gate", "Recorded watch progress reached at least 80 percent before the test unlocked, speed up to 2x"],
    [
      "Questions",
      `${RULES.questionsPerTest} questions drawn at random from ${RULES.questionsPerVideo} generated for this video`,
    ],
    ["Time per question", `${RULES.secondsPerQuestion} seconds, timed on the server`],
    ["Pass mark", `75 percent, ${RULES.passScore} of ${RULES.questionsPerTest}`],
    ["Attempts", "1 attempt per video per 24 hours, first pass locks the score"],
    [
      "Anti-cheat",
      "In the browser, switching tabs, minimising, leaving fullscreen, or opening developer tools ends the test as a fail. Correct answers are never shown.",
    ],
  ];
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 print:m-0 print:max-w-none print:p-0 sm:px-6">
      <h1 className="mx-auto max-w-3xl font-display text-6xl font-extrabold tracking-tight print:hidden">Verified<span className="text-seal">.</span></h1>
      <p className="mx-auto mt-3 max-w-3xl text-ink-soft print:hidden">
        This certificate was issued by CertifyVid and matches the record on file.
      </p>
      <div className="mt-6 print:m-0">
        <CertificateCard
          name={data.name}
          videoTitle={data.video_title}
          creator={data.creator}
          score={data.score}
          total={data.total}
          issuedAt={new Date(data.issued_at).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
          verifyId={data.verify_id}
          verifyUrl={verifyUrl}
          qrUrl={qr || undefined}
          mode="verifier"
        />
      </div>
      <section className="mx-auto mt-12 max-w-3xl border-t-2 border-ink pt-8 print:hidden">
        <h2 className="font-display text-2xl font-bold">How this certificate was earned</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          These are the rules the test was taken under. They are the same for
          every CertifyVid certificate.
        </p>
        <dl className="mt-4 divide-y divide-line">
          {rules.map(([k, v]) => (
            <div key={k} className="grid gap-1 py-3 sm:grid-cols-[180px_1fr]">
              <dt className="font-semibold">{k}</dt>
              <dd className="text-ink-soft">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-sm text-muted">
          A CertifyVid certificate is not an accredited qualification. It
          records that this account reached the watch gate and passed this
          timed test about the video.
        </p>
      </section>
    </div>
  );
}
