import { NextRequest, NextResponse } from "next/server";
import { rateLimited, TOO_MANY } from "@/lib/rate-limit";
import { extractVideoId, fetchVideoMeta, checkEligibility, fetchTranscript, transcriptToText } from "@/lib/youtube";
import { claimUsage } from "@/lib/usage";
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
  if (rateLimited(`video:${user.id}`, 20)) {
    return NextResponse.json({ error: TOO_MANY }, { status: 429 });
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
    // Stored row first (2026-12-18): re-checking a known video must
    // not spend YouTube API quota, and a negatively cached video
    // must not either. Only a genuinely new video calls YouTube.
    // Eligibility is still rechecked live at generate/test time.
    const { data: existingVideo } = await admin
      .from("videos")
      .select(
        "id, title, creator, duration_seconds, transcript_status, transcript_text, transcript_checked_at",
      )
      .eq("youtube_id", videoId)
      .single();
    const transcriptCached =
      existingVideo?.transcript_status === "available";
    if (
      existingVideo?.transcript_status === "unavailable" &&
      Date.now() -
        (existingVideo.transcript_checked_at
          ? Date.parse(existingVideo.transcript_checked_at)
          : 0) <
        24 * 60 * 60 * 1000
    ) {
      return NextResponse.json(
        {
          error:
            "No captions found for this video. CertifyVid needs a transcript to write questions, so this video cannot be certified yet.",
        },
        { status: 400 },
      );
    }
    const meta = transcriptCached
      ? {
          videoId,
          title: existingVideo.title as string,
          author: existingVideo.creator as string,
          durationSeconds: existingVideo.duration_seconds as number,
          thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
          isLive: false,
          privacyStatus: "public",
          categoryId: null,
          embeddable: null,
        }
      : await fetchVideoMeta(videoId);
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
    let fetchedTranscriptText: string | null = null;
    if (!transcriptCached) {
      // Negative cache: a video with no captions checked in the last
      // 24 hours is not refetched, so retrying it cannot drain the
      // shared Supadata allowance.
      const checkedAt = existingVideo?.transcript_checked_at
        ? Date.parse(existingVideo.transcript_checked_at)
        : 0;
      if (
        existingVideo?.transcript_status === "unavailable" &&
        Date.now() - checkedAt < 24 * 60 * 60 * 1000
      ) {
        return NextResponse.json(
          {
            error:
              "No captions found for this video. CertifyVid needs a transcript to write questions, so this video cannot be certified yet.",
          },
          { status: 400 },
        );
      }
      // Record the spend before fetching. Failed fetches count too:
      // previously they created no row, so the cap never moved and
      // one account could drain the monthly allowance by retrying.
      const claimed = await claimUsage(
        admin,
        user.id,
        "transcript",
        videoId,
        RULES.maxNewVideosPerDay,
      );
      if (!claimed) {
        return NextResponse.json(
          {
            error: `You have reached the limit of ${RULES.maxNewVideosPerDay} new videos per day. Videos already checked by anyone can still be re-checked for free.`,
          },
          { status: 429 },
        );
      }
      const transcript = await fetchTranscript(videoId);
      if (!transcript || transcript.length === 0) {
        await admin.from("videos").upsert(
          {
            youtube_id: videoId,
            title: meta.title,
            creator: meta.author,
            duration_seconds: meta.durationSeconds,
            transcript_status: "unavailable",
            transcript_checked_at: new Date().toISOString(),
            created_by: user.id,
          },
          { onConflict: "youtube_id", ignoreDuplicates: false },
        );
        return NextResponse.json(
          {
            error:
              "No captions found for this video. CertifyVid needs a transcript to write questions, so this video cannot be certified yet.",
          },
          { status: 400 },
        );
      }
      fetchedTranscriptText = transcriptToText(transcript);
    }

    let questionsReady = false;
    // created_by is stamped only on first insert, never overwritten,
    // so the per-user new-video cap cannot be reset by another user.
    const videoFields = {
      title: meta.title,
      creator: meta.author,
      duration_seconds: meta.durationSeconds,
      transcript_status: "available",
      // Cache the transcript so generation does not spend a second
      // Supadata credit. Cleared once questions exist.
      ...(fetchedTranscriptText
        ? {
            transcript_text: fetchedTranscriptText,
            transcript_checked_at: new Date().toISOString(),
          }
        : {}),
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
