import type { SupabaseClient } from "@supabase/supabase-js";
import { RULES } from "./rules";

/**
 * Server-side 80% watch gate (security fix, 2026-12-04).
 * The client-side unlock button is not enforcement: the test and
 * generation routes must check watch_progress themselves, using the
 * service-role client, before letting a user start a test or spend
 * Groq tokens generating questions.
 *
 * Returns true only when the user has watched at least
 * RULES.watchRequired of the video, as recorded in watch_progress.
 */
export async function hasWatchedEnough(
  admin: SupabaseClient,
  userId: string,
  videoRowId: string,
  durationSeconds: number,
): Promise<boolean> {
  if (durationSeconds <= 0) return false;
  const { data } = await admin
    .from("watch_progress")
    .select("max_watched_seconds")
    .eq("user_id", userId)
    .eq("video_id", videoRowId)
    .single();
  const watched = data?.max_watched_seconds ?? 0;
  return watched >= RULES.watchRequired * durationSeconds;
}

export const WATCH_GATE_ERROR =
  "Watch at least 80% of this video before starting the test.";
