import { NextRequest, NextResponse } from "next/server";
import { extractVideoId, fetchVideoMeta, checkEligibility, fetchTranscript } from "@/lib/youtube";
import { getSupabaseAdmin, missingConfigMessage } from "@/lib/supabase";
import { RULES } from "@/lib/rules";

export const dynamic = "force-dynamic";

/**
 * POST /api/video
 * Body: { videoId } or { url }
 * Validates a YouTube link: public video, 45 minutes to 6 hours, captions
 * available. Returns the video metadata and whether questions are already
 * generated. Does not generate questions, that is /api/generate.
 */
export async function POST(req: NextRequest) {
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

    const admin = getSupabaseAdmin();
    let questionsReady = false;
    if (admin) {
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
