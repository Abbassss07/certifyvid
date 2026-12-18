import { NextRequest, NextResponse } from "next/server";
import { rateLimited, TOO_MANY } from "@/lib/rate-limit";
import { getUserFromRequest } from "@/lib/auth";
import { getSupabaseAdmin, missingConfigMessage } from "@/lib/supabase";
import { publicQuestion, type QuestionRow } from "@/lib/types";
import { RULES } from "@/lib/rules";

export const dynamic = "force-dynamic";

/**
 * POST /api/test/answer
 * Body: { attemptId, questionId, answerIndex }
 * The server decides whether the answer arrived inside the 25 second
 * window. A late answer counts as wrong, and correctness is never sent to
 * the client during the test, so answers cannot be harvested.
 */
export async function POST(req: NextRequest) {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ error: missingConfigMessage() }, { status: 503 });
  }
  const user = await getUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Sign in to answer." }, { status: 401 });
  }
  if (rateLimited(`test-answer:${user.id}`, 60)) {
    return NextResponse.json({ error: TOO_MANY }, { status: 429 });
  }
  try {
    const body = (await req.json().catch(() => ({}))) as {
      attemptId?: string;
      questionId?: string;
      answerIndex?: number;
    };
    const { attemptId, questionId, answerIndex } = body;
    if (!attemptId || !questionId || typeof answerIndex !== "number" || !Number.isInteger(answerIndex)) {
      return NextResponse.json({ error: "attemptId, questionId and answerIndex are required." }, { status: 400 });
    }
    const { data: attempt } = await admin
      .from("attempts")
      .select("*")
      .eq("id", attemptId)
      .single();
    if (!attempt || attempt.user_id !== user.id) {
      return NextResponse.json({ error: "Attempt not found." }, { status: 404 });
    }
    if (attempt.status !== "in_progress") {
      return NextResponse.json({ error: "This test is already finished." }, { status: 400 });
    }
    const attemptAgeMs = Date.now() - new Date(attempt.started_at).getTime();
    if (attemptAgeMs > RULES.attemptExpiryMinutes * 60 * 1000) {
      await admin
        .from("attempts")
        .update({
          status: "failed",
          fail_reason: "abandoned",
          finished_at: new Date().toISOString(),
        })
        .eq("id", attemptId)
        .eq("status", "in_progress");
      return NextResponse.json(
        { error: "This test has expired and counts as a fail." },
        { status: 410 },
      );
    }
    const questionIds = attempt.question_ids as string[];
    const currentIndex = attempt.current_index as number;
    if (currentIndex >= questionIds.length || questionIds[currentIndex] !== questionId) {
      return NextResponse.json({ error: "That question is not the current question." }, { status: 400 });
    }
    if (answerIndex < 0 || answerIndex > 3) {
      return NextResponse.json({ error: "answerIndex must be 0 to 3." }, { status: 400 });
    }
    const startedAt = attempt.question_started_at
      ? new Date(attempt.question_started_at).getTime()
      : 0;
    const inTime = Date.now() <= startedAt + RULES.secondsPerQuestion * 1000;
    const answers = { ...(attempt.answers as Record<string, number>) };
    // -1 means the timer ran out. It counts as wrong and is never an answer.
    answers[questionId] = inTime ? answerIndex : -1;
    const nextIndex = currentIndex + 1;
    const now = new Date();
    if (nextIndex >= questionIds.length) {
      const { data: updated } = await admin
        .from("attempts")
        .update({ answers, current_index: nextIndex })
        .eq("id", attemptId)
        .eq("status", "in_progress")
        .eq("current_index", currentIndex)
        .select("id");
      if (!updated || updated.length === 0) {
        return NextResponse.json({ error: "That question was already answered." }, { status: 409 });
      }
      return NextResponse.json({ done: true, index: nextIndex, total: questionIds.length });
    }
    const { data: nextQuestions } = await admin
      .from("questions")
      .select("id, question, options")
      .in("id", [questionIds[nextIndex]]);
    const next = (nextQuestions ?? [])[0] as QuestionRow | undefined;
    if (!next) {
      return NextResponse.json({ error: "Next question could not be loaded." }, { status: 500 });
    }
    const { data: updated } = await admin
      .from("attempts")
      .update({
        answers,
        current_index: nextIndex,
        question_started_at: now.toISOString(),
      })
      .eq("id", attemptId)
      .eq("status", "in_progress")
      .eq("current_index", currentIndex)
      .select("id");
    if (!updated || updated.length === 0) {
      return NextResponse.json({ error: "That question was already answered." }, { status: 409 });
    }
    const deadline = new Date(now.getTime() + RULES.secondsPerQuestion * 1000);
    return NextResponse.json({
      done: false,
      index: nextIndex,
      total: questionIds.length,
      question: publicQuestion(next),
      deadline: deadline.toISOString(),
      timedOut: !inTime,
    });
  } catch (err) {
    console.error("/api/test/answer", err);
    return NextResponse.json({ error: "Could not record the answer." }, { status: 500 });
  }
}
