import { NextRequest, NextResponse } from "next/server";
import { rateLimited, TOO_MANY } from "@/lib/rate-limit";
import { getUserFromRequest } from "@/lib/auth";
import { fetchTranscript, transcriptToText, fetchVideoMeta, checkEligibility } from "@/lib/youtube";
import { claimUsage } from "@/lib/usage";
import { generateQuestions, groqApiKey } from "@/lib/groq";
import { getSupabaseAdmin, missingConfigMessage } from "@/lib/supabase";
import { hasWatchedEnough } from "@/lib/watch-gate";
import { RULES } from "@/lib/rules";
import { VIDEO_ID_PATTERN } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * POST /api/generate
 * Body: { videoId }
 * Generates 40 questions for a video with Groq and caches them in Supabase.
 * Questions are generated once per video and reused forever, so generation
 * cost is paid once. Enforces max 3 new videos per user per day.
 * Requires a signed-in user and GROQ_API_KEY.
 */
export async function POST(req: NextRequest) {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ error: missingConfigMessage() }, { status: 503 });
  }
  const apiKey = groqApiKey();
  if (!apiKey) {
    return NextResponse.json(
      { error: "Question generation is temporarily unavailable. Please try again later." },
      { status: 503 },
    );
  }
  const user = await getUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Sign in with Google to generate a test." }, { status: 401 });
  }
  if (rateLimited(`generate:${user.id}`, 10)) {
    return NextResponse.json({ error: TOO_MANY }, { status: 429 });
  }
  try {
    const body = (await req.json().catch(() => ({}))) as { videoId?: string };
    const videoId = body.videoId?.trim();
    if (!videoId || !VIDEO_ID_PATTERN.test(videoId)) {
      return NextResponse.json({ error: "A valid videoId is required." }, { status: 400 });
    }
    const { data: video, error: videoError } = await admin
      .from("videos")
      .select("id, title, youtube_id, duration_seconds, transcript_text")
      .eq("youtube_id", videoId)
      .single();
    if (videoError || !video) {
      return NextResponse.json(
        { error: "Check the video first with /api/video before generating questions." },
        { status: 400 },
      );
    }
    const { count: existingCount } = await admin
      .from("questions")
      .select("id", { count: "exact", head: true })
      .eq("video_id", video.id);
    if ((existingCount ?? 0) >= RULES.questionsPerVideo) {
      return NextResponse.json({
        videoId,
        generated: 0,
        cached: true,
        message: "Questions already exist for this video. They are reused, no new Groq tokens were spent.",
      });
    }
    // Server-side watch gate, only when questions still need to be
    // generated: a cached video costs nothing, but generation spends
    // Groq tokens, so it must not run until the user has watched 80%.
    if (
      (existingCount ?? 0) < RULES.questionsPerVideo &&
      !(await hasWatchedEnough(admin, user.id, video.id, video.duration_seconds))
    ) {
      return NextResponse.json(
        { error: "Watch at least 80% of this video before generating questions." },
        { status: 403 },
      );
    }
    // Recheck eligibility before spending Groq tokens on a video
    // that has since gone private, unlisted or non-embeddable.
    const freshMeta = await fetchVideoMeta(videoId);
    if (freshMeta && checkEligibility(freshMeta)) {
      return NextResponse.json(
        { error: checkEligibility(freshMeta) },
        { status: 400 },
      );
    }
    // Generation lock (2026-12-18): two parallel generations for
    // one video both passed the count check, double-burned quota
    // and inserted up to 80 questions. Claim the video row with a
    // conditional update; the lock expires after 2 minutes (route
    // maxDuration is 60s) so a crashed generation cannot wedge it.
    const lockCutoff = new Date(Date.now() - 2 * 60 * 1000).toISOString();
    const { data: lockRows } = await admin
      .from("videos")
      .update({ generation_started_at: new Date().toISOString() })
      .eq("id", video.id)
      .or(
        `generation_started_at.is.null,generation_started_at.lt.${lockCutoff}`,
      )
      .select("id");
    if (!lockRows || lockRows.length === 0) {
      return NextResponse.json(
        { error: "Questions for this video are already being generated. Wait a minute and try again." },
        { status: 409 },
      );
    }
    // Record the generation spend before calling Groq. The old cap
    // counted videos created by the user, so generating questions
    // for other users' videos, stockpiled videos, partial-pool
    // retries and parallel requests all bypassed it.
    const claimed = await claimUsage(
      admin,
      user.id,
      "generation",
      videoId,
      RULES.maxNewVideosPerDay,
    );
    if (!claimed) {
      return NextResponse.json(
        { error: `You have reached the limit of ${RULES.maxNewVideosPerDay} new videos per day.` },
        { status: 429 },
      );
    }
    // Reuse the transcript cached by /api/video. Only fetch (and
    // spend a Supadata credit, counted in the ledger) when there is
    // no cached copy.
    let transcriptText = video.transcript_text as string | null;
    if (!transcriptText) {
      const transcriptClaimed = await claimUsage(
        admin,
        user.id,
        "transcript",
        videoId,
        RULES.maxNewVideosPerDay,
      );
      if (!transcriptClaimed) {
        return NextResponse.json(
          { error: `You have reached the limit of ${RULES.maxNewVideosPerDay} new videos per day.` },
          { status: 429 },
        );
      }
      const transcript = await fetchTranscript(videoId);
      if (!transcript || transcript.length === 0) {
        return NextResponse.json(
          { error: "No captions found for this video, so questions cannot be generated." },
          { status: 400 },
        );
      }
      transcriptText = transcriptToText(transcript);
      await admin
        .from("videos")
        .update({
          transcript_text: transcriptText,
          transcript_status: "available",
          transcript_checked_at: new Date().toISOString(),
        })
        .eq("id", video.id);
    }
    // Transcript density gate: sparse lyrics, repeated captions or
    // near-empty transcripts cannot support 40 real questions.
    const words = transcriptText
      .replace(/\[\d+\]/g, " ")
      .toLowerCase()
      .split(/[^a-z0-9']+/)
      .filter(Boolean);
    const uniqueWords = new Set(words).size;
    const wordsPerMinute =
      video.duration_seconds > 0
        ? words.length / (video.duration_seconds / 60)
        : 0;
    if (wordsPerMinute < 35 || uniqueWords < 300) {
      return NextResponse.json(
        {
          error:
            "This video does not have enough spoken teaching content to write a fair test from its captions.",
        },
        { status: 400 },
      );
    }
    // Top up a partial pool instead of stacking a second full batch
    // on top of it, and never duplicate a question already stored.
    const needed = RULES.questionsPerVideo - (existingCount ?? 0);
    const { data: existingQuestions } = await admin
      .from("questions")
      .select("question")
      .eq("video_id", video.id);
    const existingTexts = new Set(
      (existingQuestions ?? []).map((q) => q.question as string),
    );
    const { questions, model } = await generateQuestions(
      apiKey,
      video.title,
      transcriptText,
      needed,
      video.duration_seconds,
    );
    const fresh = questions.filter((q) => !existingTexts.has(q.question));
    if ((existingCount ?? 0) + fresh.length < RULES.questionsPerVideo) {
      return NextResponse.json(
        {
          error: `Only ${(existingCount ?? 0) + fresh.length} valid questions are ready for this video. Try again.`,
        },
        { status: 502 },
      );
    }
    const rows = fresh.map((q) => ({
      video_id: video.id,
      question: q.question,
      options: q.options,
      correct_index: q.correctIndex,
      timestamp_seconds: q.timestampSeconds,
      explanation: q.explanation,
    }));
    const { error: insertError } = await admin.from("questions").insert(rows);
    if (!insertError) {
      // Questions are cached forever now; the stored transcript is
      // no longer needed and should not sit in the database.
      await admin
        .from("videos")
        .update({ transcript_text: null, generation_started_at: null })
        .eq("id", video.id);
    }
    if (insertError) {
      console.error("/api/generate insert", insertError);
      return NextResponse.json({ error: "Questions were generated but could not be saved." }, { status: 500 });
    }
    return NextResponse.json({
      videoId,
      generated: rows.length,
      cached: false,
      model,
      message: `Generated ${rows.length} questions with ${model}. They are cached for every future test on this video.`,
    });
  } catch (err) {
    console.error("/api/generate", err);
    const message = err instanceof Error ? err.message : "Question generation failed.";
    const isRateLimit = /429|rate limit|quota/i.test(message);
    return NextResponse.json(
      {
        error: isRateLimit
          ? "The daily question generation limit has been reached. Please try again tomorrow."
          : "Question generation failed. Please try again.",
      },
      { status: isRateLimit ? 429 : 500 },
    );
  }
}
