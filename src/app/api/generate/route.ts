import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/auth";
import { fetchTranscript, transcriptToText } from "@/lib/youtube";
import { generateQuestions, groqApiKey } from "@/lib/groq";
import { getSupabaseAdmin, missingConfigMessage } from "@/lib/supabase";
import { hasWatchedEnough } from "@/lib/watch-gate";
import { RULES } from "@/lib/rules";
import { VIDEO_ID_PATTERN } from "@/lib/types";

export const dynamic = "force-dynamic";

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
  try {
    const body = (await req.json().catch(() => ({}))) as { videoId?: string };
    const videoId = body.videoId?.trim();
    if (!videoId || !VIDEO_ID_PATTERN.test(videoId)) {
      return NextResponse.json({ error: "A valid videoId is required." }, { status: 400 });
    }
    const { data: video, error: videoError } = await admin
      .from("videos")
      .select("id, title, youtube_id, duration_seconds")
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
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count: newToday } = await admin
      .from("videos")
      .select("id", { count: "exact", head: true })
      .eq("created_by", user.id)
      .gte("created_at", dayAgo);
    const alreadyCounted = (existingCount ?? 0) > 0;
    if (!alreadyCounted && (newToday ?? 0) >= RULES.maxNewVideosPerDay) {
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
      transcriptToText(transcript),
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
