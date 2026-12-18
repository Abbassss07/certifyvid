import { NextRequest, NextResponse } from "next/server";
import { rateLimited, TOO_MANY } from "@/lib/rate-limit";
import { getUserFromRequest } from "@/lib/auth";
import { getSupabaseAdmin, missingConfigMessage } from "@/lib/supabase";
import { fetchVideoMeta, checkEligibility } from "@/lib/youtube";
import { RULES } from "@/lib/rules";
import { VIDEO_ID_PATTERN } from "@/lib/types";
import type { SupabaseClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

interface VideoRow {
  id: string;
  duration_seconds: number;
}

/**
 * Resolve a YouTube ID to its videos table row, creating it when the
 * video is eligible. Returns null when the video cannot be read or is
 * not eligible, so progress is never stored for an ineligible video.
 */
async function resolveVideo(
  admin: SupabaseClient,
  videoId: string,
  userId: string,
  createIfMissing: boolean,
): Promise<VideoRow | null> {
  const { data } = await admin
    .from("videos")
    .select("id, duration_seconds")
    .eq("youtube_id", videoId)
    .single();
  if (data) return data;
  // GET must be read-only: it previously created video rows and
  // burned YouTube API quota on a plain progress load.
  if (!createIfMissing) return null;
  const meta = await fetchVideoMeta(videoId);
  if (!meta) return null;
  if (checkEligibility(meta)) return null;
  await admin.from("videos").upsert(
    {
      youtube_id: videoId,
      title: meta.title,
      creator: meta.author,
      duration_seconds: meta.durationSeconds,
      transcript_status: "unknown",
      created_by: userId,
    },
    { onConflict: "youtube_id", ignoreDuplicates: true },
  );
  const { data: created } = await admin
    .from("videos")
    .select("id, duration_seconds")
    .eq("youtube_id", videoId)
    .single();
  return created ?? null;
}

/**
 * Watch-progress rate bound (security fix, 2026-12-12).
 *
 * The old bound granted elapsed*2 + 30s per save and reset the clock
 * on every save, so spamming saves granted +30s per request and 80%
 * could be forged in about 15 requests. Waiting also accumulated
 * credit. Now credit is purely proportional to wall-clock time
 * since the last save, capped at 30 counted seconds per save (the
 * real client saves every 10 seconds, advancing at most 20s at 2x),
 * with a small proportional allowance for timing jitter. Forging
 * progress now takes roughly as long as watching at 2x, with
 * frequent saves, which is the honest cost.
 */
const MAX_COUNTED_ELAPSED_SECONDS = 30;
const CREDIT_RATE = RULES.maxPlaybackRate + 0.25;
const FIRST_SAVE_CAP_SECONDS = 60;

/**
 * GET /api/watch/progress?videoId=...
 * Returns { maxWatchedSeconds } for the signed-in user and video, 0
 * when there is no saved progress yet. 401 without a token.
 */
export async function GET(req: NextRequest) {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ error: missingConfigMessage() }, { status: 503 });
  }
  const user = await getUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Sign in to load watch progress." }, { status: 401 });
  }
  if (rateLimited(`watch-progress:${user.id}`, 60)) {
    return NextResponse.json({ error: TOO_MANY }, { status: 429 });
  }
  const videoId = req.nextUrl.searchParams.get("videoId")?.trim() ?? "";
  if (!VIDEO_ID_PATTERN.test(videoId)) {
    return NextResponse.json({ error: "A valid videoId is required." }, { status: 400 });
  }
  const video = await resolveVideo(admin, videoId, user.id, false);
  if (!video) {
    return NextResponse.json({ maxWatchedSeconds: 0 });
  }
  const { data } = await admin
    .from("watch_progress")
    .select("max_watched_seconds")
    .eq("user_id", user.id)
    .eq("video_id", video.id)
    .single();
  return NextResponse.json({
    maxWatchedSeconds: data?.max_watched_seconds ?? 0,
  });
}

/**
 * POST /api/watch/progress
 * Body: { videoId, maxWatchedSeconds }
 * Saves the furthest point watched for the signed-in user. The stored
 * value only ever increases, and is clamped to the video duration.
 * The user id always comes from the Bearer token, never the body.
 */
export async function POST(req: NextRequest) {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ error: missingConfigMessage() }, { status: 503 });
  }
  const user = await getUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Sign in to save watch progress." }, { status: 401 });
  }
  if (rateLimited(`watch-progress:${user.id}`, 60)) {
    return NextResponse.json({ error: TOO_MANY }, { status: 429 });
  }
  try {
    const body = (await req.json().catch(() => ({}))) as {
      videoId?: string;
      maxWatchedSeconds?: number;
    };
    const videoId = body.videoId?.trim() ?? "";
    if (!VIDEO_ID_PATTERN.test(videoId)) {
      return NextResponse.json({ error: "A valid videoId is required." }, { status: 400 });
    }
    const video = await resolveVideo(admin, videoId, user.id, true);
    if (!video) {
      return NextResponse.json(
        { error: "This video is not eligible, so progress cannot be saved." },
        { status: 400 },
      );
    }
    const wanted = Math.floor(Number(body.maxWatchedSeconds) || 0);
    const clamped = Math.max(0, Math.min(wanted, video.duration_seconds));
    const { data: existing } = await admin
      .from("watch_progress")
      .select("max_watched_seconds, updated_at")
      .eq("user_id", user.id)
      .eq("video_id", video.id)
      .single();
    const previous = existing?.max_watched_seconds ?? 0;
    // First save is capped at 60 seconds: legitimate signed-in saves
    // arrive every 10 seconds, so the first one is small. Progress
    // watched while signed out beyond that is not restored on
    // sign-in; closing that properly needs server-issued heartbeats.
    let allowed = existing
      ? clamped
      : Math.min(clamped, FIRST_SAVE_CAP_SECONDS);
    if (existing) {
      const lastSave = Date.parse(existing.updated_at ?? "");
      const elapsed = Number.isFinite(lastSave)
        ? Math.max(0, (Date.now() - lastSave) / 1000)
        : 0;
      const counted = Math.min(elapsed, MAX_COUNTED_ELAPSED_SECONDS);
      allowed = Math.min(clamped, previous + counted * CREDIT_RATE);
    }
    const stored = Math.max(previous, allowed);
    if (stored === (existing?.max_watched_seconds ?? 0) && existing) {
      return NextResponse.json({ videoId, maxWatchedSeconds: stored });
    }
    const { error } = await admin.from("watch_progress").upsert(
      {
        user_id: user.id,
        video_id: video.id,
        max_watched_seconds: stored,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,video_id" },
    );
    if (error) {
      console.error("/api/watch/progress upsert", error);
      return NextResponse.json(
        { error: "Watch progress could not be saved." },
        { status: 500 },
      );
    }
    return NextResponse.json({ videoId, maxWatchedSeconds: stored });
  } catch (err) {
    console.error("/api/watch/progress", err);
    return NextResponse.json(
      { error: "Watch progress could not be saved." },
      { status: 500 },
    );
  }
}
