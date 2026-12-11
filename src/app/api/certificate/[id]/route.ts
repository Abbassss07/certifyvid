import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, missingConfigMessage } from "@/lib/supabase";
import { VERIFY_ID_PATTERN } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * GET /api/certificate/[id]
 * Public lookup by verification ID (for example CV-8K2N-41).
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
  const { id: rawId } = await params;
  const id = rawId.trim().toUpperCase();
  if (!VERIFY_ID_PATTERN.test(id)) {
    return NextResponse.json(
      { valid: false, error: "No certificate found with that ID." },
      { status: 404 },
    );
  }
  const { data, error } = await admin
    .from("certificates")
    .select("verify_id, name, video_title, creator, score, total, issued_at")
    .eq("verify_id", id)
    .single();
  if (error || !data) {
    return NextResponse.json(
      { valid: false, error: "No certificate found with that ID." },
      { status: 404 },
    );
  }
  return NextResponse.json({ valid: true, certificate: data });
}
