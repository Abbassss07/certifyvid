import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Quota ledger (security fix, 2026-12-12).
 *
 * Transcript fetches (Supadata) and question generation (Groq) spend
 * shared free-tier allowances. Previously the cap counted video rows
 * created by the user, so failed fetches, retries, other users'
 * videos and parallel requests all bypassed it and could drain the
 * monthly allowance. Now every spend is recorded in usage_events
 * BEFORE the external call, and the count is checked after insert:
 * a parallel burst sees itself over the cap and fails closed.
 */
export type UsageKind = "transcript" | "generation";

const DAY_MS = 24 * 60 * 60 * 1000;

async function countSince(
  admin: SupabaseClient,
  kind: UsageKind,
  sinceIso: string,
  userId?: string,
): Promise<number> {
  let query = admin
    .from("usage_events")
    .select("id", { count: "exact", head: true })
    .eq("kind", kind)
    .gte("created_at", sinceIso);
  if (userId) query = query.eq("user_id", userId);
  const { count, error } = await query;
  if (error || count === null) {
    console.error("countSince", error);
    return Number.POSITIVE_INFINITY;
  }
  return count;
}

/**
 * Claim one unit of quota. Returns true when the caller may spend.
 * Per-user cap is per rolling 24 hours. Global caps protect the
 * shared allowances: Supadata free tier is 100 transcripts/month,
 * Groq free tier is roughly a handful of long videos per day.
 */
export async function claimUsage(
  admin: SupabaseClient,
  userId: string,
  kind: UsageKind,
  youtubeId: string,
  perUserDailyCap: number,
): Promise<boolean> {
  const { data: event, error } = await admin
    .from("usage_events")
    .insert({ user_id: userId, kind, youtube_id: youtubeId })
    .select("id")
    .single();
  if (error || !event) {
    // Ledger unavailable: fail closed rather than spend uncounted.
    console.error("claimUsage insert", error);
    return false;
  }
  const dayAgo = new Date(Date.now() - DAY_MS).toISOString();
  const mine = await countSince(admin, kind, dayAgo, userId);
  let over = mine > perUserDailyCap;
  if (!over && kind === "transcript") {
    const monthAgo = new Date(Date.now() - 30 * DAY_MS).toISOString();
    over = (await countSince(admin, kind, monthAgo)) > 90;
  }
  if (!over && kind === "generation") {
    over = (await countSince(admin, kind, dayAgo)) > 20;
  }
  if (over) {
    await admin.from("usage_events").delete().eq("id", event.id);
    return false;
  }
  return true;
}
