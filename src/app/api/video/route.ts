import { NextRequest, NextResponse } from "next/server";
import { extractVideoId, fetchVideoMeta, checkEligibility, fetchTranscript } from "@/lib/youtube";
import { getUserFromRequest } from "@/lib/auth";
import { getSupabaseAdmin, missingConfigMessage } from "@/lib/supabase";
import { RULES } from "@/lib/rules";
import { VIDEO_ID_PATTERN } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * POST /api/video
 * Body: { videoId } or { url }
 * Validates a YouTube link: public video, 10 minutes to 6 hours, captions
 * available. Returns the video metadata and whether questions are already
 * generated. Does not generate questions, that is /api/generate.
 * Requires a signed-in user (security fix, 2026-12-04): without auth,
 * anyone could burn the monthly Supadata transcript allowance and spam
 * video rows. A transcript already fetched for a video is reused, so
 * Supadata is called at most once per video.
 */
export async function POST(req: NextRequest) {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ error: missingConfigMessage() }, { status: 503 });
  }
  const user = await getUserFromRequest(req);
  if (!user) {
    return NextResponse.json(
      { error: "Sign in with Google to check a video." },
      { status: 401 },
    );
  }
  try {
    const body = (await req.json().catch(() => ({}))) as {
      videoId?: string;
      url?: string;
    };
    const videoId =
      body.videoId?.trim() ?? (body.url ? extractVideoId(body.url) : null);
    if (!videoId || !VIDEO_ID_PATTERN.test(videoId)) {
      return NextResponse.json(
        { error: "Paste a valid YouTube link." },
        { status: 400 },
      );
    }
    const meta = await fetchVideoMeta(videoId);
    if (!meta) {
      return NextResponse.json(
        { error: "Could not read this video. Check the link and try again." },
        { status: 400 },
      );
    }
    const ineligible = checkEligibility(meta);
    if (ineligible) {
      return NextResponse.json({ error: ineligible }, { status: 400 });
    }
    // Reuse a transcript already fetched for this video instead of
    // spending another Supadata credit on every check.
    const { data: existingVideo } = await admin
      .from("videos")
      .select("id, transcript_status, created_by")
      .eq("youtube_id", videoId)
      .single();
    const transcriptCached =
      existingVideo?.transcript_status === "available";
    if (!transcriptCached) {
      // Protect the shared monthly transcript allowance: one account
      // may trigger at most maxNewVideosPerDay new transcript fetches
      // per day. Cached videos are always free to re-check.
      if (existingVideo?.created_by !== user.id) {
        const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
        const { count: newToday } = await admin
          .from("videos")
          .select("id", { count: "exact", head: true })
          .eq("created_by", user.id)
          .gte("created_at", dayAgo);
        if ((newToday ?? 0) >= RULES.maxNewVideosPerDay) {
          return NextResponse.json(
            {
              error: `You have reached the limit of ${RULES.maxNewVideosPerDay} new videos per day. Videos already checked by anyone can still be re-checked for free.`,
            },
            { status: 429 },
          );
        }
      }
      const transcript = await fetchTranscript(videoId);
      if (!transcript || transcript.length === 0) {
        return NextResponse.json(
          {
            error:
              "No captions found for this video. CertifyVid needs a transcript to write questions, so this video cannot be certified yet.",
          },
          { status: 400 },
        );
      }
    }

    let questionsReady = false;
    // created_by is stamped only on first insert, never overwritten,
    // so the per-user new-video cap cannot be reset by another user.
    const videoFields = {
      title: meta.title,
      creator: meta.author,
      duration_seconds: meta.durationSeconds,
      transcript_status: "available",
    };
    const { data: video } = existingVideo
      ? await admin
          .from("videos")
          .update(videoFields)
          .eq("id", existingVideo.id)
          .select("id")
          .single()
      : await admin
          .from("videos")
          .insert({ youtube_id: videoId, created_by: user.id, ...videoFields })
          .select("id")
          .single();
    if (video) {
      const { count } = await admin
        .from("questions")
        .select("id", { count: "exact", head: true })
        .eq("video_id", video.id);
      questionsReady = (count ?? 0) >= RULES.questionsPerVideo;
    }

    return NextResponse.json({
      video: {
        videoId: meta.videoId,
        title: meta.title,
        creator: meta.author,
        durationSeconds: meta.durationSeconds,
        thumbnail: meta.thumbnail,
      },
      questionsReady,
    });
  } catch (err) {
    console.error("/api/video", err);
    return NextResponse.json(
      { error: "Could not check this video. Try again." },
      { status: 500 },
    );
  }
}
