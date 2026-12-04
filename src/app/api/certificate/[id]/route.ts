import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, missingConfigMessage } from "@/lib/supabase";

export const dynamic = "force-dynamic";

/**
 * GET /api/certificate/[id]
 * Public lookup by verification ID (for example CV-8K2N-41) or by row id.
 * Returns only the public certificate fields, never user emails or answers.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ error: missingConfigMessage() }, { status: 503 });
  }
  const { id } = await params;
  const { data, error } = await admin
    .from("certificates")
    .select("verify_id, name, video_title, creator, score, total, issued_at")
    .or(`verify_id.eq.${id},id.eq.${id}`)
    .single();
  if (error || !data) {
    return NextResponse.json(
      { valid: false, error: "No certificate found with that ID." },
      { status: 404 },
    );
  }
  return NextResponse.json({ valid: true, certificate: data });
}
