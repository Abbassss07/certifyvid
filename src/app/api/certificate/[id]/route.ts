import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, missingConfigMessage } from "@/lib/supabase";
import { VERIFY_ID_PATTERN } from "@/lib/types";
import { rateLimited, clientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

// Rate limit against verify-ID enumeration; the real defence is
// the lengthened ID. See lib/rate-limit for the limits of this.

/**
 * GET /api/certificate/[id]
 * Public lookup by verification ID (for example CV-8K2N-41).
 * Returns only the public certificate fields, never user emails or answers.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (rateLimited(`cert-api:${clientIp(req.headers)}`, 30)) {
    return NextResponse.json(
      { valid: false, error: "Too many lookups. Try again in a minute." },
      { status: 429 },
    );
  }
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
