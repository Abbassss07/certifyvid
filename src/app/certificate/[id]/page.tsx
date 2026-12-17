import { notFound } from "next/navigation";
import CertificateCard from "@/components/CertificateCard";
import { getSupabaseAdmin } from "@/lib/supabase";
import { qrDataUrl, VERIFY_ID_PATTERN } from "@/lib/types";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

async function loadCertificate(rawId: string) {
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
}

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
  const admin = getSupabaseAdmin();
  if (!admin) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h1 className="font-serif text-3xl">Certificate not available yet</h1>
        <p className="mt-4 leading-relaxed text-ink-soft">
          Certificate verification is temporarily unavailable. Please try again later.
        </p>
      </div>
    );
  }
  const data = await loadCertificate(id);
  if (!data) notFound();
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://certifyvid.vercel.app";
  const verifyUrl = `${baseUrl}/verify/${data.verify_id}`;
  const qr = await qrDataUrl(verifyUrl);
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 print:m-0 print:max-w-none print:p-0 sm:px-6">
      <h1 className="text-center text-sm font-semibold tracking-[0.2em] text-leaf print:hidden">Passed, your certificate</h1>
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
