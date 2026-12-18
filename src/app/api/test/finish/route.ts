import { NextRequest, NextResponse } from "next/server";
import { rateLimited, TOO_MANY } from "@/lib/rate-limit";
import { getUserFromRequest } from "@/lib/auth";
import { getSupabaseAdmin, missingConfigMessage } from "@/lib/supabase";
import { makeVerifyId, type QuestionRow } from "@/lib/types";
import { RULES } from "@/lib/rules";

export const dynamic = "force-dynamic";

/**
 * POST /api/test/finish
 * Body: { attemptId, reason? }
 * Scores on the server from the stored answers. reason can be
 * "completed", "instant_fail" (tab switch, minimise, fullscreen exit,
 * DevTools) or "abandoned" (refresh, close, crash). An instant fail or a
 * refresh still uses the attempt and counts as a fail. On a pass, a
 * certificate is created once, the first pass locks the score.
 */
export async function POST(req: NextRequest) {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ error: missingConfigMessage() }, { status: 503 });
  }
  const user = await getUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Sign in to finish a test." }, { status: 401 });
  }
  if (rateLimited(`test-finish:${user.id}`, 20)) {
    return NextResponse.json({ error: TOO_MANY }, { status: 429 });
  }
  try {
    const body = (await req.json().catch(() => ({}))) as {
      attemptId?: string;
      reason?: string;
    };
    const { attemptId } = body;
    const reason = body.reason ?? "completed";
    if (!["completed", "instant_fail", "abandoned"].includes(reason)) {
      return NextResponse.json({ error: "Unknown finish reason." }, { status: 400 });
    }
    if (!attemptId) {
      return NextResponse.json({ error: "attemptId is required." }, { status: 400 });
    }
    const { data: attempt } = await admin
      .from("attempts")
      .select("*, videos(title, creator, youtube_id, duration_seconds)")
      .eq("id", attemptId)
      .single();
    if (!attempt || attempt.user_id !== user.id) {
      return NextResponse.json({ error: "Attempt not found." }, { status: 404 });
    }
    if (attempt.status !== "in_progress") {
      const { data: existingCert } = await admin
        .from("certificates")
        .select("verify_id")
        .eq("user_id", user.id)
        .eq("video_id", attempt.video_id)
        .single();
      return NextResponse.json({
        // No score for instant-fail or abandoned attempts: returning
        // it turned finish into an answer-key oracle.
        score:
          attempt.fail_reason ||
          Object.keys(attempt.answers ?? {}).length < RULES.questionsPerTest
            ? null
            : (attempt.score ?? 0),
        total: RULES.questionsPerTest,
        passed: attempt.status === "passed",
        status: attempt.status,
        alreadyFinished: true,
        certificateVerifyId: existingCert?.verify_id ?? null,
      });
    }
    const attemptExpired =
      Date.now() - new Date(attempt.started_at).getTime() >
      RULES.attemptExpiryMinutes * 60 * 1000;
    const questionIds = attempt.question_ids as string[];
    const answers = (attempt.answers ?? {}) as Record<string, number>;
    const { data: questions } = await admin
      .from("questions")
      .select("id, correct_index")
      .in("id", questionIds);
    const correctById = new Map(
      ((questions ?? []) as QuestionRow[]).map((q) => [q.id, q.correct_index]),
    );
    let score = 0;
    for (const id of questionIds) {
      if (answers[id] !== undefined && answers[id] === correctById.get(id)) score++;
    }
    const failedByRule =
      reason === "instant_fail" || reason === "abandoned" || attemptExpired;
    const answeredAll = questionIds.every((id) => answers[id] !== undefined);
    const passed = !failedByRule && answeredAll && score >= RULES.passScore;
    const status = passed ? "passed" : "failed";
    const now = new Date().toISOString();
    const { data: finishedRows, error: finishError } = await admin
      .from("attempts")
      .update({
        status,
        score,
        finished_at: now,
        fail_reason: failedByRule
          ? attemptExpired
            ? "abandoned"
            : reason
          : !answeredAll
            ? "incomplete"
            : null,
      })
      .eq("id", attemptId)
      .eq("status", "in_progress")
      .select("id");
    if (finishError || !finishedRows || finishedRows.length === 0) {
      // Lost a race with a parallel finish, or the update failed.
      // Never issue a certificate on an attempt we did not finish.
      return NextResponse.json(
        { error: "This test was already finished." },
        { status: 409 },
      );
    }

    let certificateVerifyId: string | null = null;
    if (passed) {
      const video = attempt.videos as {
        title: string;
        creator: string;
        duration_seconds: number;
      } | null;
      const { data: existing } = await admin
        .from("certificates")
        .select("verify_id")
        .eq("user_id", user.id)
        .eq("video_id", attempt.video_id)
        .single();
      if (existing) {
        certificateVerifyId = (existing as { verify_id: string }).verify_id;
      } else {
        for (let tries = 0; tries < 3 && !certificateVerifyId; tries++) {
          const verifyId = makeVerifyId();
          const { data: cert, error } = await admin
            .from("certificates")
            .insert({
              verify_id: verifyId,
              user_id: user.id,
              video_id: attempt.video_id,
              attempt_id: attemptId,
              name: user.name,
              video_title: video?.title ?? "YouTube video",
              creator: video?.creator ?? "Unknown creator",
              score,
              total: RULES.questionsPerTest,
              duration_seconds: video?.duration_seconds ?? null,
            })
            .select("verify_id")
            .single();
          if (!error && cert) {
            certificateVerifyId = cert.verify_id;
          } else if (error?.code === "23505") {
            const { data: raced } = await admin
              .from("certificates")
              .select("verify_id")
              .eq("user_id", user.id)
              .eq("video_id", attempt.video_id)
              .single();
            if (raced) certificateVerifyId = raced.verify_id;
            // Otherwise it was a verify-ID collision: retry.
          } else {
            console.error("/api/test/finish certificate insert", error);
            break;
          }
        }
      }
    }
    return NextResponse.json({
      // Score only for a completed test. Returning it for instant
      // fail, abandoned or incomplete attempts is an answer oracle.
      score: failedByRule || !answeredAll ? null : score,
      total: RULES.questionsPerTest,
      passed,
      status,
      failReason: failedByRule ? (attemptExpired ? "abandoned" : reason) : null,
      certificateVerifyId,
    });
  } catch (err) {
    console.error("/api/test/finish", err);
    return NextResponse.json({ error: "Could not finish the test." }, { status: 500 });
  }
}
