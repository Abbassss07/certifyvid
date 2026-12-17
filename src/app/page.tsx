import Link from "next/link";
import PasteForm from "@/components/PasteForm";
import { RULES, formatSeconds } from "@/lib/rules";
import { qrDataUrl } from "@/lib/types";

const LEDGER = [
  { value: "25 sec", label: "per question, timed on the server" },
  { value: "20 of 40", label: "questions drawn at random" },
  { value: "75% to pass", label: "15 out of 20, no negative marking" },
  { value: "1 attempt", label: "per video per 24 hours" },
];

const STEPS = [
  {
    n: "01",
    title: "Paste a link",
    text: "Any public YouTube video, 10 minutes to 6 hours, with English captions. Made for teaching videos. Music, gaming, comedy, Shorts, and live streams are blocked.",
    spec: "10 min to 6 hrs",
  },
  {
    n: "02",
    title: "Watch 80 percent",
    text: "Watch in the site player. Speed up to 2x counts in full, skipping forward does not. Hiding the tab pauses the watch timer.",
    spec: "80% · max 2x",
  },
  {
    n: "03",
    title: "Pass the test",
    text: "20 questions, 25 seconds each, one at a time. Switch tabs and the test fails instantly. Pass at 75 percent and the certificate is yours.",
    spec: "20 questions · 25s each",
  },
];

const RULE_ROWS: [string, string][] = [
  ["Video length", "10 minutes to 6 hours"],
  ["Watch gate", "80 percent watched, speed up to 2x"],
  ["Questions", "40 generated per video, 20 in the test"],
  ["Time per question", "25 seconds, enforced server-side"],
  ["Pass mark", "75 percent, 15 out of 20"],
  ["Attempts", "1 per video per 24 hours, max 3 tests a day"],
  ["Anti-cheat", "Fullscreen required, tab switch or DevTools is instant fail"],
  ["After the test", "No answers shown, first pass locks the score"],
  ["Certificate", "Issued only on a pass, verifiable by anyone"],
];

const FAQ: [string, string][] = [
  ["What videos work?", "Public teaching videos from 10 minutes to 6 hours, with English captions. Music, gaming, comedy, Shorts, and live streams are blocked. Questions are generated from the English captions, so a video without them cannot be used."],
  ["What does the certificate prove?", "That the named person watched at least 80 percent of that video and passed a timed test about it, under the rules on this page. It is not a degree, a professional qualification, or an accredited certification."],
  ["Why is my name locked?", "The certificate uses the name on your Google account. That stops certificates being issued in someone else's name. Check your Google account name before you start if it matters to you."],
  ["What if I fail?", "You can try the same video again after 24 hours, up to 3 tests a day. Correct answers are not shown after a test, so the questions stay fair for your next attempt and for everyone else."],
  ["Can I share it?", "Yes. Every certificate has a public verification page and a QR code. Share that link, for example on LinkedIn, and anyone can check the name, video, score, and date."],
  ["How long does it take?", "Watching is the long part, and speed up to 2x counts. The test itself is 20 questions at 25 seconds each, 8 minutes 20 seconds in total, with no pause."],
];

/* The specimen record: shows the payoff as a document stub, clearly
   labelled so no example data reads as a real certificate. */
async function SpecimenRecord() {
  const qr = await qrDataUrl("https://certifyvid.vercel.app/verify");
  return (
    <figure className="relative border border-ink bg-white">
      <div className="flex items-center justify-between border-b border-line px-5 py-3">
        <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
          Certificate record
        </span>
        <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
          Specimen
        </span>
      </div>
      <dl className="px-5 py-5">
        <dt className="text-xs uppercase tracking-wide text-muted">Issued to</dt>
        <dd className="mt-1 font-serif text-3xl leading-tight">Your name here</dd>
        <dt className="mt-5 text-xs uppercase tracking-wide text-muted">Video</dt>
        <dd className="mt-1 font-medium leading-snug">
          The teaching video you finished
        </dd>
        <div className="mt-6 grid grid-cols-3 gap-4 border-t border-line pt-4">
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted">Score</dt>
            <dd className="mt-1 font-mono text-lg font-semibold">16 / 20</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted">Watch gate</dt>
            <dd className="mt-1 font-mono text-lg font-semibold">80%</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted">Attempts</dt>
            <dd className="mt-1 font-mono text-lg font-semibold">1</dd>
          </div>
        </div>
        <div className="mt-5 flex items-end justify-between gap-4 border-t border-line pt-4">
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted">Verify ID</dt>
            <dd className="mt-1 font-mono text-sm font-semibold">CV-XXXX-XX</dd>
            <dd className="mt-1 font-mono text-xs text-muted">
              certifyvid.vercel.app/verify
            </dd>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt="" width={64} height={64} className="h-16 w-16 shrink-0" />
        </div>
      </dl>
      <figcaption className="border-t border-line px-5 py-3 text-[13px] leading-relaxed text-ink-soft">
        Specimen only. Your record carries your Google account name, the real
        video and creator, your score, the date, and a QR code anyone can scan.
      </figcaption>
    </figure>
  );
}

export default function Home() {
  return (
    <div>
      <section id="overview" className="mx-auto max-w-6xl scroll-mt-24 px-4 pt-14 sm:px-6 sm:pt-20">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <h1 className="max-w-2xl font-display text-5xl font-semibold leading-[0.98] sm:text-7xl">
              Your YouTube learning, verified.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft sm:text-xl">
              <strong className="font-semibold text-ink">
                Learn from YouTube. Get certified for it.
              </strong>{" "}
              Paste a teaching video, watch it properly, and prove what you
              learned in a timed test. Pass and you get a certificate anyone
              can verify.
            </p>
            <div className="mt-10 border-t-2 border-ink pt-6">
              <PasteForm />
              <div className="mt-5 grid max-w-xl gap-3 text-sm leading-relaxed text-ink-soft">
                <p>
                  Sign in is with Google only, and your certificate name comes
                  from your Google account.
                </p>
                <p>
                  A CertifyVid certificate is a verifiable record that you
                  watched and passed. It is not an accredited qualification.
                </p>
              </div>
              <p className="mt-4 text-sm">
                Not ready to sign in?{" "}
                <Link
                  href="/test/demo"
                  className="font-medium text-ink underline decoration-seal decoration-2 underline-offset-2"
                >
                  Try the 5-question demo test
                </Link>
                . No account needed, and it uses no attempt.
              </p>
            </div>
          </div>
          <div className="lg:col-span-5 lg:pt-2">
            <SpecimenRecord />
          </div>
        </div>

        <ul
          className="mt-16 grid grid-cols-2 border-y border-line lg:grid-cols-4"
          aria-label="Test rules at a glance"
        >
          {LEDGER.map((s, i) => (
            <li
              key={s.label}
              className={`py-5 pr-4 sm:px-5 ${i === 0 ? "sm:pl-0" : ""} ${i > 0 ? "border-l border-line" : ""} ${i === 2 ? "max-lg:border-l-0 max-lg:border-t max-lg:border-line" : ""} ${i === 3 ? "max-lg:border-t max-lg:border-line" : ""}`}
            >
              <p className="font-mono text-2xl font-semibold">{s.value}</p>
              <p className="mt-1 text-sm leading-snug text-muted">{s.label}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="how" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-16 sm:px-6 sm:py-20">
        <h2 className="font-display text-3xl font-semibold sm:text-4xl">
          Watch. Test. Get certified.
        </h2>
        <ol className="mt-10 border-t-2 border-ink">
          {STEPS.map((s) => (
            <li
              key={s.n}
              className="grid gap-2 border-b border-line py-6 sm:grid-cols-[48px_minmax(0,640px)_160px] sm:gap-6"
            >
              <span className="font-mono text-sm font-semibold text-muted">{s.n}</span>
              <div className="max-w-2xl">
                <h3 className="font-display text-xl font-semibold">{s.title}</h3>
                <p className="mt-1 leading-relaxed text-ink-soft">{s.text}</p>
              </div>
              <span className="font-mono text-sm text-ink-soft sm:pt-1 sm:text-right">
                {s.spec}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section id="test" className="scroll-mt-24 bg-ink text-paper">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-3xl font-semibold sm:text-4xl">
              Timed so answers come from you.
            </h2>
            <p className="mt-4 max-w-xl leading-relaxed text-paper/80">
              Every question has a 25 second server-side timer. That is long
              enough to read and answer honestly, and too short to type the
              question into a phone assistant. A second phone cannot be
              detected, and we do not pretend otherwise. The time limit is the
              defence.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/test/demo"
                className="inline-flex min-h-11 items-center rounded-[3px] bg-paper px-6 py-3 font-medium text-ink hover:bg-seal-light"
              >
                Try the demo test
              </Link>
              <Link
                href="/#rules"
                className="inline-flex min-h-11 items-center rounded-[3px] border border-paper/50 px-6 py-3 font-medium hover:bg-white/10"
              >
                Read the rules
              </Link>
            </div>
            <p className="mt-4 text-sm text-paper/60">
              The demo uses 5 sample questions and issues no certificate. The
              real test needs a video and a signed-in account.
            </p>
          </div>
          <div aria-hidden="true" className="flex flex-col justify-center lg:items-end">
            <p className="font-mono text-7xl font-semibold leading-none sm:text-8xl">
              00:25
            </p>
            <p className="mt-3 font-mono text-xs uppercase tracking-[0.12em] text-paper/60">
              Per question · server timed · no pause
            </p>
            <div className="mt-6 flex gap-1.5">
              {Array.from({ length: 20 }).map((_, i) => (
                <span
                  key={i}
                  className={`h-6 w-1.5 ${i === 0 ? "bg-seal" : "bg-paper/35"}`}
                />
              ))}
            </div>
            <p className="mt-2 font-mono text-xs text-paper/60">
              Question 01 / 20
            </p>
          </div>
        </div>
      </section>

      <section id="rules" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-16 sm:px-6 sm:py-20">
        <div className="grid gap-8 lg:grid-cols-[1fr_2fr] lg:gap-14">
          <div>
            <h2 className="font-display text-3xl font-semibold sm:text-4xl">
              Every rule, in plain sight.
            </h2>
            <p className="mt-4 leading-relaxed text-ink-soft">
              No hidden conditions. If a rule is not listed here, it does not
              exist.
            </p>
            <p className="mt-4 text-sm leading-relaxed text-muted">
              Total test time:{" "}
              {formatSeconds(RULES.questionsPerTest * RULES.secondsPerQuestion)}{" "}
              for {RULES.questionsPerTest} questions. Refreshing, closing, or
              crashing mid-test uses the attempt and counts as a fail. Losing
              internet is not an instant fail, but the server timer keeps
              running.
            </p>
          </div>
          <dl className="border-t-2 border-ink">
            {RULE_ROWS.map(([k, v], i) => (
              <div
                key={k}
                className="grid gap-1 border-b border-line py-4 sm:grid-cols-[56px_200px_1fr] sm:gap-4"
              >
                <span className="font-mono text-xs text-muted sm:pt-1">
                  R.{String(i + 1).padStart(2, "0")}
                </span>
                <dt className="font-semibold">{k}</dt>
                <dd className="text-ink-soft">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="certificate" className="scroll-mt-24 border-t border-line">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="grid gap-8 lg:grid-cols-[1fr_2fr] lg:gap-14">
            <div>
              <h2 className="font-display text-3xl font-semibold sm:text-4xl">
                A certificate anyone can verify.
              </h2>
              <p className="mt-4 leading-relaxed text-ink-soft">
                Pass once and your score is locked. The certificate shows your
                name, the video and creator, the date, your score, and a unique
                verification ID with a QR code. Anyone can check it at the
                public verify page.
              </p>
              <Link
                href="/verify"
                className="mt-6 inline-flex min-h-11 items-center rounded-[3px] bg-ink px-6 py-3 font-medium text-white hover:bg-seal-dark"
              >
                Verify a certificate
              </Link>
            </div>
            <figure className="relative border border-ink bg-white p-1.5">
              <div className="border border-line px-6 py-8 sm:px-10">
                <div className="flex items-start justify-between gap-4">
                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
                    CertifyVid · Verified assessment
                  </p>
                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
                    Specimen
                  </p>
                </div>
                <p className="mt-6 font-serif text-4xl leading-tight sm:text-5xl">
                  Certificate of Completion
                </p>
                <p className="mt-8 text-sm text-muted">This is to certify that</p>
                <p className="mt-1 border-b border-ink pb-2 font-serif text-3xl font-semibold">
                  Your name here
                </p>
                <p className="mt-5 leading-relaxed text-ink-soft">
                  completed the video and passed the timed assessment.
                </p>
                <dl className="mt-6 grid gap-4 sm:grid-cols-3">
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted">Video</dt>
                    <dd className="mt-1 font-medium leading-snug">The teaching video you finished</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted">Creator</dt>
                    <dd className="mt-1 font-medium leading-snug">The channel that made it</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted">Date issued</dt>
                    <dd className="mt-1 font-mono font-semibold">On your pass</dd>
                  </div>
                </dl>
                <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-line pt-5">
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted">Score</dt>
                    <dd className="mt-1 font-mono font-semibold">16 / 20</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted">Pass mark</dt>
                    <dd className="mt-1 font-mono font-semibold">75%</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted">Verify ID</dt>
                    <dd className="mt-1 font-mono text-sm font-semibold">CV-XXXX-XX</dd>
                  </div>
                </dl>
              </div>
              <figcaption className="px-2 pb-1 pt-3 text-[13px] text-ink-soft">
                Specimen. Not a real certificate, and not an accredited
                qualification.
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section id="faq" className="scroll-mt-24 border-t border-line">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 className="font-display text-3xl font-semibold sm:text-4xl">
            Questions, answered plainly.
          </h2>
          <div className="mt-10 grid gap-x-14 md:grid-cols-2">
            {FAQ.map(([q, a]) => (
              <article key={q} className="border-t border-line py-6">
                <h3 className="font-display text-lg font-semibold">{q}</h3>
                <p className="mt-2 leading-relaxed text-ink-soft">{a}</p>
              </article>
            ))}
          </div>
          <div className="mt-10 flex flex-wrap gap-3 border-t-2 border-ink pt-8">
            <Link
              href="/#overview"
              className="inline-flex min-h-11 items-center rounded-[3px] bg-ink px-6 py-3 font-medium text-white hover:bg-seal-dark"
            >
              Start with a video
            </Link>
            <Link
              href="/test/demo"
              className="inline-flex min-h-11 items-center rounded-[3px] border border-ink bg-white px-6 py-3 font-medium hover:bg-paper"
            >
              Try the demo test
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
