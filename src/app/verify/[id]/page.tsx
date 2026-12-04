import { notFound } from "next/navigation";
import CertificateCard from "@/components/CertificateCard";
import { getSupabaseAdmin } from "@/lib/supabase";
import { qrDataUrl } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function VerifyIdPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const admin = getSupabaseAdmin();
  if (!admin) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h1 className="font-serif text-3xl">Verification is not available yet</h1>
        <p className="mt-4 leading-relaxed text-ink-soft">
          Supabase is not configured yet, so certificates cannot be checked. Add your env vars and run the migration in supabase/migrations/001_init.sql.
        </p>
      </div>
    );
  }
  const { data, error } = await admin
    .from("certificates")
    .select("verify_id, name, video_title, creator, score, total, issued_at")
    .eq("verify_id", id.toUpperCase())
    .single();
  if (error || !data) notFound();
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://certifyvid.com";
  const verifyUrl = `${baseUrl}/verify/${data.verify_id}`;
  const qr = await qrDataUrl(verifyUrl);
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <p className="text-center font-semibold text-leaf">VALID CERTIFICATE</p>
      <p className="mt-2 text-center text-sm text-muted">
        This certificate was issued by CertifyVid and matches the record on file.
      </p>
      <div className="mt-6">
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
