import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/auth";
import { getSupabaseAdmin, missingConfigMessage } from "@/lib/supabase";
import { publicQuestion, VIDEO_ID_PATTERN, type QuestionRow } from "@/lib/types";
import { hasWatchedEnough, WATCH_GATE_ERROR } from "@/lib/watch-gate";
import { RULES } from "@/lib/rules";

export const dynamic = "force-dynamic";

/**
 * POST /api/test/start
 * Body: { videoId }
 * Creates a server-side attempt. Enforces 1 attempt per video per 24 hours
 * and max 3 tests per user per day. Returns only the first question, with
 * no correct answer attached. The 25 second deadline is set on the server.
 */
export async function POST(req: NextRequest) {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ error: missingConfigMessage() }, { status: 503 });
  }
  const user = await getUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Sign in with Google to start a test." }, { status: 401 });
  }
  try {
    const body = (await req.json().catch(() => ({}))) as { videoId?: string };
    const videoId = body.videoId?.trim();
    if (!videoId || !VIDEO_ID_PATTERN.test(videoId)) {
      return NextResponse.json({ error: "A valid videoId is required." }, { status: 400 });
    }
    const { data: video } = await admin
      .from("videos")
      .select("id, title, duration_seconds")
      .eq("youtube_id", videoId)
      .single();
    if (!video) {
      return NextResponse.json(
        { error: "Check the video and generate its questions first." },
        { status: 400 },
      );
    }
    // Server-side watch gate: the client unlock button is not
    // enforcement. A test must not start until the account's saved
    // watch progress reaches 80% of the video.
    if (
      !(await hasWatchedEnough(admin, user.id, video.id, video.duration_seconds))
    ) {
      return NextResponse.json({ error: WATCH_GATE_ERROR }, { status: 403 });
    }
    const { data: questions } = await admin
      .from("questions")
      .select("id, question, options")
      .eq("video_id", video.id);
    const pool = (questions ?? []) as QuestionRow[];
    if (pool.length < RULES.questionsPerVideo) {
      return NextResponse.json(
        { error: "Questions are not ready for this video yet." },
        { status: 400 },
      );
    }
    const dayAgo = new Date(Date.now() - RULES.attemptCooldownHours * 60 * 60 * 1000).toISOString();
    const { count: recentSameVideo } = await admin
      .from("attempts")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("video_id", video.id)
      .gte("started_at", dayAgo);
    if ((recentSameVideo ?? 0) > 0) {
      return NextResponse.json(
        { error: "You already used your attempt for this video in the last 24 hours. Come back tomorrow." },
        { status: 429 },
      );
    }
    const startOfDay = new Date();
    startOfDay.setUTCHours(0, 0, 0, 0);
    const { count: testsToday } = await admin
      .from("attempts")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gte("started_at", startOfDay.toISOString());
    if ((testsToday ?? 0) >= RULES.maxTestsPerDay) {
      return NextResponse.json(
        { error: `You have reached the limit of ${RULES.maxTestsPerDay} tests per day.` },
        { status: 429 },
      );
    }
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, RULES.questionsPerTest);
    const questionIds = shuffled.map((q) => q.id);
    const now = new Date();
    const { data: attempt, error } = await admin
      .from("attempts")
      .insert({
        user_id: user.id,
        video_id: video.id,
        question_ids: questionIds,
        answers: {},
        question_started_at: now.toISOString(),
        current_index: 0,
        status: "in_progress",
      })
      .select("id")
      .single();
    if (error || !attempt) {
      console.error("/api/test/start insert", error);
      return NextResponse.json({ error: "Could not start the test." }, { status: 500 });
    }
    const deadline = new Date(now.getTime() + RULES.secondsPerQuestion * 1000);
    return NextResponse.json({
      attemptId: attempt.id,
      total: RULES.questionsPerTest,
      index: 0,
      question: publicQuestion(shuffled[0]),
      deadline: deadline.toISOString(),
      secondsPerQuestion: RULES.secondsPerQuestion,
    });
  } catch (err) {
    console.error("/api/test/start", err);
    return NextResponse.json({ error: "Could not start the test." }, { status: 500 });
  }
}
