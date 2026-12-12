import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, missingConfigMessage } from "@/lib/supabase";
import { VERIFY_ID_PATTERN } from "@/lib/types";

export const dynamic = "force-dynamic";

// Best-effort per-instance rate limit against verify-ID enumeration.
// Serverless instances do not share this map, so it slows scraping
// rather than stopping it; the real defence is the lengthened ID.
const hits = new Map<string, { count: number; resetAt: number }>();

function rateLimited(req: NextRequest): boolean {
  const ip =
    req.headers.get("x-real-ip") ??
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown";
  const now = Date.now();
  const entry = hits.get(ip);
  if (!entry || now > entry.resetAt) {
    if (hits.size > 5000) hits.clear();
    hits.set(ip, { count: 1, resetAt: now + 60_000 });
    return false;
  }
  entry.count += 1;
  return entry.count > 30;
}

/**
 * GET /api/certificate/[id]
 * Public lookup by verification ID (for example CV-8K2N-41).
 * Returns only the public certificate fields, never user emails or answers.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (rateLimited(req)) {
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
