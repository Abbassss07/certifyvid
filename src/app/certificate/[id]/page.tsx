import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { cache } from "react";
import { rateLimited, clientIp } from "@/lib/rate-limit";
import CertificateCard from "@/components/CertificateCard";
import { getSupabaseAdmin } from "@/lib/supabase";
import { qrDataUrl, VERIFY_ID_PATTERN } from "@/lib/types";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

// cache(): metadata and page share one DB lookup per request.
const loadCertificate = cache(async (rawId: string) => {
  const id = rawId.trim().toUpperCase();
  if (!VERIFY_ID_PATTERN.test(id)) return null;
  const admin = getSupabaseAdmin();
  if (!admin) return null;
  const { data } = await admin
    .from("certificates")
    .select("verify_id, name, video_title, creator, score, total, issued_at")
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
  if (!data) return { title: "Certificate, CertifyVid" };
  const title = `${data.name} passed ${data.video_title}, CertifyVid`;
  const description = `Verified CertifyVid certificate: ${data.score} of ${data.total} on a timed test about ${data.video_title} by ${data.creator}.`;
  return { title, description, openGraph: { title, description }, twitter: { card: "summary", title, description } };
}

export default async function CertificatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (rateLimited(`cert-page:${clientIp(await headers())}`, 60)) {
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
        <h1 className="font-display text-3xl font-extrabold">Certificate not available yet</h1>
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
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 print:m-0 print:max-w-none print:p-0 sm:px-6">
      <h1 className="mx-auto max-w-3xl font-display text-6xl font-extrabold tracking-tight print:hidden">Passed<span className="text-seal">.</span></h1>
      <p className="mx-auto mt-3 max-w-3xl text-ink-soft print:hidden">Your certificate is on record. Share the verification link, or download the PDF.</p>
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
        />
      </div>
    </div>
  );
}
