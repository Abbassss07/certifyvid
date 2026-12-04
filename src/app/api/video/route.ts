import { NextRequest, NextResponse } from "next/server";
import { extractVideoId, fetchVideoMeta, checkEligibility, fetchTranscript } from "@/lib/youtube";
import { getUserFromRequest } from "@/lib/auth";
import { getSupabaseAdmin, missingConfigMessage } from "@/lib/supabase";
import { RULES } from "@/lib/rules";

export const dynamic = "force-dynamic";

/**
 * POST /api/video
 * Body: { videoId } or { url }
 * Validates a YouTube link: public video, 45 minutes to 6 hours, captions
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
    const videoId = body.videoId ?? (body.url ? extractVideoId(body.url) : null);
    if (!videoId) {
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
      .select("id, transcript_status")
      .eq("youtube_id", videoId)
      .single();
    const transcriptCached =
      existingVideo?.transcript_status === "available";
    if (!transcriptCached) {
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
    const { data: video } = await admin
      .from("videos")
      .upsert(
        {
          youtube_id: videoId,
          title: meta.title,
          creator: meta.author,
          duration_seconds: meta.durationSeconds,
          transcript_status: "available",
        },
        { onConflict: "youtube_id" },
      )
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
      supabaseConfigured: Boolean(admin),
      note: admin ? undefined : missingConfigMessage(),
    });
  } catch (err) {
    console.error("/api/video", err);
    return NextResponse.json(
      { error: "Could not check this video. Try again." },
      { status: 500 },
    );
  }
}
