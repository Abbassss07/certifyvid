import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/auth";
import { getSupabaseAdmin, missingConfigMessage } from "@/lib/supabase";
import { fetchVideoMeta, checkEligibility } from "@/lib/youtube";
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
): Promise<VideoRow | null> {
  const { data } = await admin
    .from("videos")
    .select("id, duration_seconds")
    .eq("youtube_id", videoId)
    .single();
  if (data) return data;
  const meta = await fetchVideoMeta(videoId);
  if (!meta) return null;
  if (checkEligibility(meta)) return null;
  const { data: created } = await admin
    .from("videos")
    .upsert(
      {
        youtube_id: videoId,
        title: meta.title,
        creator: meta.author,
        duration_seconds: meta.durationSeconds,
        transcript_status: "unknown",
      },
      { onConflict: "youtube_id" },
    )
    .select("id, duration_seconds")
    .single();
  return created ?? null;
}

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
  const videoId = req.nextUrl.searchParams.get("videoId")?.trim() ?? "";
  if (!videoId) {
    return NextResponse.json({ error: "videoId is required." }, { status: 400 });
  }
  const video = await resolveVideo(admin, videoId);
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
  try {
    const body = (await req.json().catch(() => ({}))) as {
      videoId?: string;
      maxWatchedSeconds?: number;
    };
    const videoId = body.videoId?.trim() ?? "";
    if (!videoId) {
      return NextResponse.json({ error: "videoId is required." }, { status: 400 });
    }
    const video = await resolveVideo(admin, videoId);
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
      .select("max_watched_seconds")
      .eq("user_id", user.id)
      .eq("video_id", video.id)
      .single();
    const stored = Math.max(existing?.max_watched_seconds ?? 0, clamped);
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
