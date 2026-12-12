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
          if (finalResult) setResult(finalResult);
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
        <p className="text-sm font-semibold tracking-[0.2em] text-leaf">TEST</p>
        <h1 className="mt-3 font-serif text-4xl">
          {isDemo ? "Demo test" : "Before you start"}
        </h1>
        <p className="mt-4 leading-relaxed text-ink-soft">
          {isDemo
            ? "This demo uses 5 sample questions with the real 25 second timer. Switching tabs ends the demo. It issues no certificate and uses no attempt."
            : "This is a timed, fullscreen test. Read the rules once, because there is no pause and no second chance inside a test."}
        </p>
        <ul className="mt-8 space-y-3 rounded-2xl border border-line bg-white p-6 text-left">
          <li>{isDemo ? "5 sample questions" : "20 questions"}, 25 seconds each, one at a time, no going back.</li>
          {!isDemo && <li>75 percent to pass, 15 out of 20. No negative marking.</li>}
          <li>Fullscreen is required. Switching tabs, minimising, leaving fullscreen, or opening developer tools is an instant fail.</li>
          <li>Copy, right-click, and text selection are disabled during the test.</li>
          <li>Refreshing or closing the page uses your attempt and counts as a fail. There is no resume.</li>
          {!isDemo && <li>1 attempt per video per 24 hours, max 3 tests per day.</li>}
        </ul>
        {!isDemo && !signedIn && (
          <p role="alert" className="mt-6 rounded-xl bg-danger-light px-4 py-3 text-sm text-danger">
            Sign in with Google from the header to start the real test. Your certificate name is locked to your account name.
          </p>
        )}
        <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-white p-4 text-left">
          <input
            type="checkbox"
            checked={ack}
            onChange={(e) => setAck(e.target.checked)}
            className="mt-1 h-5 w-5 accent-[#166534]"
          />
          <span>
            I understand the rules above, and I understand that switching tabs or leaving fullscreen fails the test instantly.
          </span>
        </label>
        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-danger-light px-4 py-3 text-sm text-danger">
            {error}
          </p>
        )}
        <button
          type="button"
          onClick={startTest}
          disabled={!ack || (!isDemo && !signedIn)}
          className="mt-6 rounded-full bg-leaf px-7 py-3 font-medium text-white hover:bg-leaf-dark disabled:cursor-not-allowed disabled:opacity-50"
        >
          Start test, fullscreen
        </button>
      </div>
    );
  }

  if (phase === "failed") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <h1 className="font-serif text-4xl text-danger">Test failed</h1>
        <p className="mx-auto mt-4 max-w-xl leading-relaxed text-ink-soft">{failReason}</p>
        <p className="mt-4 text-ink-soft">
          {isDemo
            ? "That was the demo, so nothing was used up. You can run it again any time."
            : "This attempt is used. You can try this video again after 24 hours."}
        </p>
        <Link href="/" className="mt-8 inline-block rounded-full bg-leaf px-6 py-3 font-medium text-white hover:bg-leaf-dark">
          Back to home
        </Link>
      </div>
    );
  }

  if (phase === "done" && result) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <h1 className="font-serif text-4xl">
          {isDemo ? "Demo finished" : result.passed ? "You passed" : "Not this time"}
        </h1>
        <p className="mt-4 font-mono text-3xl font-semibold text-leaf">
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
            className="mt-8 inline-block rounded-full bg-leaf px-6 py-3 font-medium text-white hover:bg-leaf-dark"
          >
            View your certificate
          </Link>
        )}
        <div className="mt-4">
          <Link href="/" className="inline-block rounded-full border border-ink px-6 py-3 font-medium hover:bg-cream-dark">
            Back to home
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
            className={`flex h-16 w-16 items-center justify-center rounded-full border-2 font-mono text-2xl font-semibold ${
              remaining <= 5 ? "border-danger text-danger" : "border-leaf text-leaf"
            }`}
            aria-label={`${remaining} seconds left`}
          >
            {remaining}
          </p>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-cream-dark">
          <div
            className="h-full bg-leaf transition-all"
            style={{ width: `${((shownIndex + 1) / total) * 100}%` }}
          />
        </div>
        <div className="mt-8 rounded-2xl border border-line bg-white p-6 sm:p-8">
          <h1 className="text-2xl font-semibold leading-snug">{shownQuestion.question}</h1>
          <p className="mt-3 text-sm text-muted">Select the best answer. Your answer is saved automatically.</p>
          <div className="mt-6 space-y-3" role="radiogroup" aria-label="Answer options">
            {shownQuestion.options.map((option, i) => (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={selected === i}
                onClick={() => setSelected(i)}
                className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left ${
                  selected === i
                    ? "border-leaf bg-leaf-light"
                    : "border-line bg-white hover:border-leaf"
                }`}
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current font-mono text-sm">
                  {String.fromCharCode(65 + i)}
                </span>
                <span>{option}</span>
              </button>
            ))}
          </div>
          {error && (
            <p role="alert" className="mt-4 rounded-xl bg-danger-light px-4 py-3 text-sm text-danger">
              {error}
            </p>
          )}
          <button
            type="button"
            onClick={() => void submitAnswer(selected ?? 0)}
            disabled={selected === null || submitting}
            className="mt-6 rounded-full bg-leaf px-7 py-3 font-medium text-white hover:bg-leaf-dark disabled:cursor-not-allowed disabled:opacity-50"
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
