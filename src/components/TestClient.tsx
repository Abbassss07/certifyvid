"use client";

import { useEffect, useRef, useState } from "react";import Link from "next/link";
import { RULES } from "@/lib/rules";
import { DEMO_QUESTIONS } from "@/lib/demo";
import { getSupabaseBrowser, getAccessToken } from "@/lib/supabase-client";

interface TestQuestion {
  id: string;
  question: string;
  options: string[];
}

type Phase = "check" | "ready" | "testing" | "failed" | "done";

export default function TestClient({
  videoId,
  isDemo,
}: {
  videoId: string;
  isDemo: boolean;
}) {
  const [phase, setPhase] = useState<Phase>(() =>
    isDemo || getSupabaseBrowser() === null ? "ready" : "check",
  );
  const [signedIn, setSignedIn] = useState(false);
  const [ack, setAck] = useState(false);
  const [error, setError] = useState("");
  const [question, setQuestion] = useState<TestQuestion | null>(null);
  const [index, setIndex] = useState(0);
  const [total, setTotal] = useState<number>(
    isDemo ? DEMO_QUESTIONS.length : RULES.questionsPerTest,
  );
  const [deadline, setDeadline] = useState(0);
  const [remaining, setRemaining] = useState<number>(RULES.secondsPerQuestion);
  const [selected, setSelected] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [failReason, setFailReason] = useState("");
  const [result, setResult] = useState<{
    score: number | null;
    total: number;
    passed: boolean;
    certificateVerifyId: string | null;
  } | null>(null);
  const [demoScore, setDemoScore] = useState(0);
  const [demoIndex, setDemoIndex] = useState(0);

  const attemptRef = useRef<string | null>(null);
  const phaseRef = useRef<Phase>("check");
  const selectedRef = useRef<number | null>(null);
  const questionRef = useRef<TestQuestion | null>(null);
  const finishingRef = useRef(false);
  const submittingRef = useRef(false);
  const questionHeadingRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    phaseRef.current = phase;
    selectedRef.current = selected;
    questionRef.current = question;
  });

  useEffect(() => {
    if (isDemo) return;
    const client = getSupabaseBrowser();
    if (!client) return;
    client.auth.getSession().then(({ data }) => {
      setSignedIn(Boolean(data.session));
      setPhase("ready");
    });
  }, [isDemo]);

  async function finishReal(reason: "completed" | "instant_fail" | "abandoned") {
    const id = attemptRef.current;
    if (!id || finishingRef.current) return null;
    finishingRef.current = true;
    try {
      const token = await getAccessToken();
      const res = await fetch("/api/test/finish", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ attemptId: id, reason }),
      });
      return (await res.json().catch(() => null)) as {
        score: number | null;
        total: number;
        passed: boolean;
        certificateVerifyId: string | null;
      } | null;
    } catch {
      finishingRef.current = false;
      return null;
    }
  }

  function instantFail(reason: string) {
    if (phaseRef.current !== "testing" || isDemo) {
      if (isDemo && phaseRef.current === "testing") {
        setFailReason(reason);
        setPhase("failed");
      }
      return;
    }
    setFailReason(reason);
    setPhase("failed");
    void finishReal("instant_fail");
  }

  // Anti-cheat listeners. The server is the authority, these only trigger it.
  useEffect(() => {
    if (phase !== "testing") return;
    const onVisibility = () => {
      if (document.hidden) instantFail("Switching tabs is an instant fail.");
    };
    const onFullscreen = () => {
      if (!document.fullscreenElement) instantFail("Leaving fullscreen is an instant fail.");
    };
    const onContext = (e: Event) => e.preventDefault();
    const onCopy = (e: Event) => e.preventDefault();
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("fullscreenchange", onFullscreen);
    document.addEventListener("contextmenu", onContext);
    document.addEventListener("copy", onCopy);
    document.addEventListener("cut", onCopy);
    const devToolsCheck = window.setInterval(() => {
      const open =
        window.outerWidth - window.innerWidth > 200 ||
        window.outerHeight - window.innerHeight > 200;
      if (open) instantFail("Opening developer tools is an instant fail.");
    }, 2000);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("fullscreenchange", onFullscreen);
      document.removeEventListener("contextmenu", onContext);
      document.removeEventListener("copy", onCopy);
      document.removeEventListener("cut", onCopy);
      window.clearInterval(devToolsCheck);
    };
    // instantFail only reads refs and stable setters, so a stale closure is safe here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // Refresh or close mid-test uses the attempt and counts as a fail.
  useEffect(() => {
    if (phase !== "testing" || isDemo) return;
    const onBeforeUnload = () => {
      const id = attemptRef.current;
      if (!id) return;
      void getAccessToken().then((token) => {
        fetch("/api/test/finish", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ attemptId: id, reason: "abandoned" }),
          keepalive: true,
        }).catch(() => undefined);
      });
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [phase, isDemo]);

  useEffect(() => {
    if (phase === "testing") questionHeadingRef.current?.focus();
  }, [phase, index, demoIndex]);

  useEffect(() => {
    if (phase !== "testing") return;
    const onKey = (e: KeyboardEvent) => {
      const key = e.key.toUpperCase();
      const idx = ["A", "B", "C", "D"].indexOf(key);
      const numIdx = ["1", "2", "3", "4"].indexOf(key);
      const choice = idx >= 0 ? idx : numIdx;
      if (choice >= 0) setSelected(choice);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase]);

  // Countdown from the server deadline. The server still decides lateness.
  useEffect(() => {
    if (phase !== "testing" || !deadline) return;
    const tick = () => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(left);
      if (left <= 0) {
        void submitAnswer(selectedRef.current ?? 0);
      }
    };
    tick();
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, deadline, question?.id]);

  async function submitAnswer(answerIndex: number) {
      if (phaseRef.current !== "testing") return;
      if (isDemo) {
        const q = DEMO_QUESTIONS[demoIndex];
        const correct = answerIndex === q.correctIndex;
        const nextScore = demoScore + (correct ? 1 : 0);
        setDemoScore(nextScore);
        if (demoIndex + 1 >= DEMO_QUESTIONS.length) {
          setResult({ score: nextScore, total: DEMO_QUESTIONS.length, passed: false, certificateVerifyId: null });
          setPhase("done");
        } else {
          setDemoIndex(demoIndex + 1);
          setSelected(null);
          setDeadline(Date.now() + RULES.secondsPerQuestion * 1000);
        }
        return;
      }
      const q = questionRef.current;
      const id = attemptRef.current;
      if (!q || !id || submittingRef.current) return;
      submittingRef.current = true;
      setSubmitting(true);
      try {
        const token = await getAccessToken();
        const res = await fetch("/api/test/answer", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ attemptId: id, questionId: q.id, answerIndex }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          done?: boolean;
          question?: TestQuestion;
          index?: number;
          deadline?: string;
          error?: string;
        };
        if (!res.ok) {
          setError(data.error ?? "Could not record the answer.");
          return;
        }
        setSelected(null);
        if (data.done) {
          const finalResult = await finishReal("completed");
          if (finalResult && typeof finalResult.passed === "boolean") {
            setResult(finalResult);
          } else {
            finishingRef.current = false;
            setError("Your answers are saved, but the result could not be loaded.");
          }
          setPhase("done");
        } else if (data.question && data.deadline) {
          setQuestion(data.question);
          setIndex(data.index ?? 0);
          setDeadline(new Date(data.deadline).getTime());
        }
      } catch {
        setError("Could not reach the server. The server timer keeps running.");
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
      }
  }

  async function startTest() {
    setError("");
    if (isDemo) {
      setDemoIndex(0);
      setDemoScore(0);
      setSelected(null);
      setDeadline(Date.now() + RULES.secondsPerQuestion * 1000);
      setPhase("testing");
      return;
    }
    if (!signedIn) {
      setError("Sign in with Google to start the real test.");
      return;
    }
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen().catch(() => undefined);
      }
    } catch {
      // Fullscreen may be blocked, the test still enforces it on change.
    }
    const token = await getAccessToken();
    const res = await fetch("/api/test/start", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ videoId }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      attemptId?: string;
      question?: TestQuestion;
      index?: number;
      total?: number;
      deadline?: string;
      error?: string;
    };
    if (!res.ok || !data.attemptId || !data.question || !data.deadline) {
      if (document.fullscreenElement) {
        await document.exitFullscreen().catch(() => undefined);
      }
      setError(data.error ?? "Could not start the test.");
      return;
    }
    attemptRef.current = data.attemptId;
    setQuestion(data.question);
    setIndex(data.index ?? 0);
    setTotal(data.total ?? RULES.questionsPerTest);
    setDeadline(new Date(data.deadline).getTime());
    setSelected(null);
    setPhase("testing");
  }

  const shownIndex = isDemo ? demoIndex : index;
  const demoQuestion = isDemo ? DEMO_QUESTIONS[demoIndex] : null;
  const shownQuestion: TestQuestion | null = isDemo
    ? demoQuestion
      ? { id: demoQuestion.id, question: demoQuestion.question, options: demoQuestion.options }
      : null
    : question;

  if (phase === "check") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <p className="text-muted">Loading the test...</p>
      </div>
    );
  }

  if (phase === "ready") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <p className="inline-block rounded-full bg-cobalt px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-white">Timed test · 25s per question</p>
        <h1 className="mt-3 font-display text-4xl font-extrabold">
          {isDemo ? <>Demo <span className="marker-underline">test</span></> : "Before you start"}
        </h1>
        <p className="mt-4 leading-relaxed text-ink-soft">
          {isDemo
            ? "This demo uses 5 sample questions with the real 25 second timer. Switching tabs ends the demo. It issues no certificate and uses no attempt."
            : "This is a timed, fullscreen test. Read the rules once, because there is no pause and no second chance inside a test."}
        </p>
        <ul className="mt-8 space-y-0 border-t-4 border-cobalt text-left [&>li]:border-b [&>li]:border-line [&>li]:py-3.5">
          <li>{isDemo ? "5 sample questions" : "20 questions"}, 25 seconds each, one at a time, no going back.</li>
          {!isDemo && <li>75 percent to pass, 15 out of 20. No negative marking.</li>}
          <li>{isDemo ? "Switching tabs ends the demo. The real test also requires fullscreen." : "Fullscreen is required. Switching tabs, minimising, leaving fullscreen, or opening developer tools is an instant fail."}</li>
          <li>Copy, right-click, and text selection are disabled during the test.</li>
          <li>Refreshing or closing the page uses your attempt and counts as a fail. There is no resume.</li>
          <li>On a phone, a call, notification shade, or screen lock can fail the test. Silence notifications first.</li>
          {!isDemo && <li>1 attempt per video per 24 hours, max 3 tests per day.</li>}
        </ul>
        {!isDemo && !signedIn && (
          <div role="alert" className="mt-6 rounded-[10px] bg-danger-light px-4 py-3 text-sm text-danger">
            <p>Sign in with Google to start the real test. Your certificate name is locked to your account name.</p>
            <button
              type="button"
              onClick={async () => {
                const client = getSupabaseBrowser();
                if (!client) return;
                await client.auth.signInWithOAuth({
                  provider: "google",
                  options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(`/test/${videoId}`)}` },
                });
              }}
              className="mt-3 inline-flex min-h-11 items-center rounded-[10px] bg-ink px-6 font-medium text-white hover:bg-cobalt"
            >
              Sign in with Google
            </button>
          </div>
        )}
        <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-[12px] border-2 border-ink bg-paper-2 p-4 text-left">
          <input
            type="checkbox"
            checked={ack}
            onChange={(e) => setAck(e.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 accent-[#003bd6]"
          />
          <span>
            {isDemo
              ? "I understand the rules above, and I understand that switching tabs ends the demo."
              : "I understand the rules above, and I understand that switching tabs or leaving fullscreen fails the test instantly."}
          </span>
        </label>
        {error && (
          <p role="alert" className="mt-4 rounded-[10px] bg-danger-light px-4 py-3 text-sm text-danger">
            {error}
          </p>
        )}
        <button
          type="button"
          onClick={startTest}
          disabled={!ack || (!isDemo && !signedIn)}
          aria-describedby="start-test-hint"
          className="mt-6 inline-flex min-h-11 items-center rounded-[10px] bg-ink px-7 py-3 font-medium text-white hover:bg-cobalt disabled:cursor-not-allowed disabled:opacity-50"
        >
          Start test, fullscreen
        </button>
        <p id="start-test-hint" className="mt-3 text-sm text-muted">
          {!ack
            ? "Tick the box above to enable the start button. The timer starts only after you tap it."
            : !isDemo && !signedIn
              ? "Sign in with Google above to enable the start button."
              : "The timer starts as soon as the first question appears."}
        </p>
      </div>
    );
  }

  if (phase === "failed") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <h1 className="font-display text-4xl text-danger">Test failed</h1>
        <p className="mx-auto mt-4 max-w-xl leading-relaxed text-ink-soft">{failReason}</p>
        <p className="mt-4 text-ink-soft">
          {isDemo
            ? "That was the demo, so nothing was used up. You can run it again any time."
            : "This attempt is used. You can try this video again after 24 hours."}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/profile" className="inline-flex min-h-11 items-center rounded-[10px] bg-ink px-6 py-3 font-medium text-white hover:bg-cobalt">
            Go to your profile
          </Link>
          <Link href="/#overview" className="inline-flex min-h-11 items-center rounded-[10px] border border-ink bg-white px-6 py-3 font-medium hover:bg-paper-2">
            Certify another video
          </Link>
        </div>
      </div>
    );
  }

  if (phase === "done" && result) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <h1 className="font-display text-4xl font-extrabold">
          {isDemo ? "Demo finished" : result.passed ? "You passed" : "Not this time"}
        </h1>
        <p className="mt-4 font-mono text-3xl font-semibold text-ink">
          {result.score ?? 0} / {result.total}
        </p>
        <p className="mt-4 leading-relaxed text-ink-soft">
          {isDemo
            ? "This was a demo, so no certificate was issued and no score was saved."
            : result.passed
              ? "Your score is locked. Your certificate is ready."
              : "You need 15 out of 20 to pass. Correct answers are not shown, so the question pool stays fair for everyone."}
        </p>
        {result.certificateVerifyId && (
          <Link
            href={`/certificate/${result.certificateVerifyId}`}
            className="mt-8 inline-block rounded-[10px] bg-ink px-6 py-3 font-medium text-white hover:bg-cobalt"
          >
            View your certificate
          </Link>
        )}
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <Link href="/profile" className="inline-flex min-h-11 items-center rounded-[10px] border border-ink bg-white px-6 py-3 font-medium hover:bg-paper-2">
            Go to your profile
          </Link>
          <Link href="/#overview" className="inline-flex min-h-11 items-center rounded-[10px] border border-ink bg-white px-6 py-3 font-medium hover:bg-paper-2">
            Certify another video
          </Link>
        </div>
        {!isDemo && !result.passed && (
          <p className="mt-4 text-sm text-muted">You can try this video again after 24 hours.</p>
        )}
      </div>
    );
  }

  if (phase === "done" && !result) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <h1 className="font-display text-4xl font-extrabold">Result not loaded yet</h1>
        <p className="mx-auto mt-4 max-w-xl leading-relaxed text-ink-soft">
          {error || "Your answers are saved on the server. Load your result again."}
        </p>
        <button
          type="button"
          onClick={async () => {
            const finalResult = await finishReal("completed");
            if (finalResult && typeof finalResult.passed === "boolean") {
              setResult(finalResult);
              setError("");
            } else {
              finishingRef.current = false;
              setError("Still could not load the result. Check your connection and try again, or open your profile.");
            }
          }}
          className="mt-8 inline-flex min-h-11 items-center rounded-[10px] bg-ink px-6 py-3 font-medium text-white hover:bg-cobalt"
        >
          Load my result
        </button>
        <div className="mt-4">
          <Link href="/profile" className="inline-flex min-h-11 items-center rounded-[10px] border border-ink bg-white px-6 py-3 font-medium hover:bg-paper-2">
            Go to your profile
          </Link>
        </div>
      </div>
    );
  }

  if (phase === "testing" && shownQuestion) {
    return (
      <div className="test-locked mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <p className="font-semibold">
            Question {shownIndex + 1} of {total}
          </p>
          <p
            className={`flex h-16 min-w-20 items-center justify-center border-2 px-3 font-mono text-3xl ${
              remaining <= 5 ? "border-seal bg-seal-light font-bold text-seal-dark" : "border-ink font-semibold text-ink"
            }`}
            aria-hidden="true"
          >
            {remaining}
          </p>
          <span className="sr-only" role="status">
            {remaining === 10 || remaining === 5 ? `${remaining} seconds left for this question.` : ""}
          </span>
        </div>
        <div className="mt-4 flex gap-1" role="progressbar" aria-valuenow={shownIndex + 1} aria-valuemin={1} aria-valuemax={total} aria-label="Test progress">
          {Array.from({ length: total }).map((_, i) => (
            <span key={i} aria-hidden="true" className={`h-1.5 flex-1 ${i <= shownIndex ? "bg-cobalt" : "bg-line"}`} />
          ))}
        </div>
        <div className="mt-8 border-t-2 border-ink bg-white py-6 sm:py-8">
          <h1 ref={questionHeadingRef} tabIndex={-1} className="text-2xl font-semibold leading-snug">{shownQuestion.question}</h1>
          <p className="mt-3 text-sm text-muted">Pick one answer, then tap Next question. If time runs out, your selected answer is submitted. No selection counts as wrong. Keys A to D or 1 to 4 also select.</p>
          {error && (
            <p role="alert" className="mt-4 rounded-[10px] bg-danger-light px-4 py-3 text-sm text-danger">
              {error} Tap Next question again to retry. The server timer keeps running.
            </p>
          )}
          <div className="mt-6 space-y-3" role="group" aria-label="Answer options">
            {shownQuestion.options.map((option, i) => (
              <button
                key={i}
                type="button"
                aria-pressed={selected === i}
                onClick={() => setSelected(i)}
                className={`flex min-h-11 w-full items-center gap-3 rounded-[10px] border px-4 py-3 text-left ${
                  selected === i
                    ? "border-cobalt bg-paper-2"
                    : "border-ink/40 bg-white hover:border-ink"
                }`}
              >
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center border font-mono text-sm font-semibold ${selected === i ? "border-cobalt bg-cobalt text-white" : "border-line-strong text-ink-soft"}`}>
                  {String.fromCharCode(65 + i)}
                </span>
                <span className="min-w-0 break-words">{option}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void submitAnswer(selected ?? 0)}
            disabled={selected === null || submitting}
            className="mt-6 inline-flex min-h-11 items-center rounded-[10px] bg-ink px-7 py-3 font-medium text-white hover:bg-cobalt disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? "Saving..." : shownIndex + 1 === total ? "Finish test" : "Next question"}
          </button>
          <p className="mt-4 text-center text-sm font-medium text-danger">
            Switching tabs is an instant fail.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
      <p className="text-muted">Loading the next question...</p>
    </div>
  );
}
