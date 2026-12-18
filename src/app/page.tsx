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
    text: "20 questions, 25 seconds each, one at a time. Switch tabs and the test fails instantly.",
    spec: "20 questions · 25s each",
  },
  {
    n: "04",
    title: "Get your certificate",
    text: "Pass at 75 percent and the certificate is yours, with a QR code and public verification page anyone can check.",
    spec: "75% to pass · QR + ID",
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
  const qr = await qrDataUrl("https://certifyvid.online/verify");
  return (
    <figure className="poster-shadow relative rotate-[-1.5deg] rounded-[18px] border-2 border-ink bg-white">
      <div className="flex items-center justify-between rounded-t-[16px] bg-cobalt px-5 py-3 text-white">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em]">
          Certificate of verified learning
        </span>
        <span className="rounded-full bg-marker px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-ink">
          Specimen
        </span>
      </div>
      <dl className="px-5 py-5">
        <dt className="text-xs uppercase tracking-wide text-muted">Issued to</dt>
        <dd className="mt-1 font-display text-3xl font-extrabold tracking-tight">Mohammed Abbas</dd>
        <dt className="mt-5 text-xs uppercase tracking-wide text-muted">Video</dt>
        <dd className="mt-1 font-medium leading-snug">
          AI Agents For Beginners · freeCodeCamp.org · about 3 hours
        </dd>
        <div className="mt-6 grid grid-cols-3 gap-4 border-t border-line pt-4">
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted">Score</dt>
            <dd className="mt-1 font-mono text-lg font-semibold">18 / 20</dd>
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
            <dd className="mt-1 font-mono text-sm font-semibold">CV-EXAMPLE</dd>
            <dd className="mt-1 font-mono text-xs text-muted">
              certifyvid.online/verify
            </dd>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt="" width={64} height={64} className="h-16 w-16 shrink-0" />
        </div>
      </dl>
      <span aria-hidden="true" className="stamp absolute -bottom-8 -right-3 flex h-28 w-28 rotate-[-10deg] flex-col items-center justify-center text-center sm:-right-7">
        <span className="whitespace-nowrap font-mono text-[10px] font-bold uppercase leading-tight tracking-[0.12em]">Specimen</span>
        <span className="text-2xl font-extrabold leading-none">✓</span>
        <span className="whitespace-nowrap font-mono text-[9px] font-bold uppercase leading-tight tracking-[0.1em]">CertifyVid</span>
      </span>
      <figcaption className="rounded-b-[16px] border-t border-line px-5 py-3 pr-24 text-[13px] leading-relaxed text-ink-soft">
        Specimen only. Your record carries your Google account name, the real
        video and creator, your score, the date, and a QR code anyone can scan.
      </figcaption>
    </figure>
  );
}

export default function Home() {
  return (
    <div>
      <section id="overview" className="relative mx-auto max-w-6xl scroll-mt-24 px-4 pt-10 sm:px-6 sm:pt-14">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="relative lg:col-span-7">
            <div aria-hidden="true" className="mb-6 flex items-center gap-5">
              <span className="dot-grid h-12 w-20" />
              <span className="text-3xl font-extrabold leading-none text-seal">+</span>
              <span className="h-2.5 w-24 bg-seal" />
            </div>
            <h1 className="max-w-2xl font-display text-[52px] font-extrabold leading-[0.95] tracking-[-0.03em] sm:text-7xl lg:text-[84px]">
              Your YouTube learning,{" "}
              <span className="marker-underline">verified</span>
              <span className="text-seal">.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft sm:text-xl">
              <strong className="font-semibold text-ink">
                Learn from YouTube. Get certified for it.
              </strong>{" "}
              Paste a teaching video, watch it properly, and prove what you
              learned in a timed test. Pass and you get a certificate anyone
              can verify.
            </p>
            <div className="mt-9">
              <PasteForm />
              <p className="mt-5 max-w-xl text-sm leading-relaxed text-ink-soft">
                Google sign-in only, and your certificate name comes from your
                Google account. A CertifyVid certificate is a verifiable record
                that you watched and passed. It is not an accredited qualification.
              </p>
              <p className="mt-4 text-sm">
                Not ready to sign in?{" "}
                <Link
                  href="/test/demo"
                  className="font-bold text-cobalt underline decoration-marker decoration-4 underline-offset-2"
                >
                  Try the 5-question demo test
                </Link>
                . No account needed, and it uses no attempt.
              </p>
            </div>
          </div>
          <div className="relative lg:col-span-5">
            <div aria-hidden="true" className="absolute -inset-x-4 -inset-y-4 overflow-hidden bg-cobalt [clip-path:polygon(6%_0,100%_0,100%_100%,0_100%,0_12%)] sm:-inset-x-8 lg:-right-[max(2rem,calc((100vw-72rem)/2))]">
              <span className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-seal" />
              <span className="dot-grid-white absolute right-10 top-24 h-20 w-32 opacity-70" />
              <span className="absolute bottom-10 left-8 h-2.5 w-28 bg-seal" />
              <span className="absolute bottom-24 right-8 text-3xl font-extrabold text-white">+</span>
            </div>
            <div className="relative px-2 py-6 sm:px-8">
              <SpecimenRecord />
            </div>
          </div>
        </div>

        <ul
          className="mt-20 grid grid-cols-2 overflow-hidden rounded-[20px] bg-ink text-white lg:grid-cols-4"
          aria-label="Test rules at a glance"
        >
          {LEDGER.map((s, i) => (
            <li
              key={s.label}
              className={`px-5 py-6 ${i > 0 ? "border-l border-white/15" : ""} ${i === 2 ? "max-lg:border-l-0 max-lg:border-t max-lg:border-white/15" : ""} ${i === 3 ? "max-lg:border-t max-lg:border-white/15" : ""}`}
            >
              <p className="font-mono text-2xl font-bold text-marker">{s.value}</p>
              <p className="mt-1 text-sm leading-snug text-white/80">{s.label}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="how" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-16 sm:px-6 sm:py-20">
        <h2 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
          Paste. Watch. Test. <span className="marker-underline">Certified.</span>
        </h2>
        <ol className="mt-10 grid gap-8 border-t-2 border-ink pt-8 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.n}>
              <span
                aria-hidden="true"
                className={`flex h-11 w-11 items-center justify-center rounded-full font-display text-lg font-extrabold text-white ${["bg-ink", "bg-seal", "bg-cobalt", "bg-ink"][i]}`}
              >
                {i + 1}
              </span>
              <h3 className="mt-4 font-display text-xl font-extrabold tracking-tight">{s.title}</h3>
              <p className="mt-1.5 leading-relaxed text-ink-soft">{s.text}</p>
              <p className="mt-3 font-mono text-[13px] font-semibold text-cobalt">{s.spec}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="test" className="relative scroll-mt-24 overflow-hidden bg-cobalt text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
              Timed so answers come from you.
            </h2>
            <p className="mt-4 max-w-xl leading-relaxed text-white/90">
              Every question has a 25 second server-side timer. That is long
              enough to read and answer honestly, and too short to type the
              question into a phone assistant. A second phone cannot be
              detected, and we do not pretend otherwise. The time limit is the
              defence.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/test/demo"
                className="inline-flex min-h-11 items-center rounded-[10px] bg-marker px-6 py-3 font-bold text-ink hover:bg-white"
              >
                Try the demo test
              </Link>
              <Link
                href="/#rules"
                className="inline-flex min-h-11 items-center rounded-[10px] border-2 border-white px-6 py-3 font-bold text-white hover:bg-white hover:text-cobalt"
              >
                Read the rules
              </Link>
            </div>
            <p className="mt-4 text-sm text-white/75">
              The demo uses 5 sample questions and issues no certificate. The
              real test needs a video and a signed-in account.
            </p>
          </div>
          <div aria-hidden="true" className="flex flex-col justify-center lg:items-end">
            <p className="font-mono text-7xl font-semibold leading-none sm:text-8xl">
              00:25
            </p>
            <p className="mt-3 font-mono text-xs uppercase tracking-[0.12em] text-white/75">
              Per question · server timed · no pause
            </p>
            <div className="mt-6 flex gap-1.5">
              {Array.from({ length: 20 }).map((_, i) => (
                <span
                  key={i}
                  className={`h-7 w-2 rounded-sm ${i === 0 ? "bg-marker" : "bg-white/35"}`}
                />
              ))}
            </div>
            <p className="mt-2 font-mono text-xs text-white/75">
              Question 01 / 20
            </p>
          </div>
        </div>
      </section>

      <section id="rules" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-16 sm:px-6 sm:py-20">
        <div className="grid gap-8 lg:grid-cols-[1fr_2fr] lg:gap-14">
          <div>
            <h2 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
              Every rule, <span className="marker-underline">in plain sight.</span>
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
                <span className="font-mono text-xs font-bold text-seal-dark sm:pt-1">
                  R.{String(i + 1).padStart(2, "0")}
                </span>
                <dt className="font-semibold">{k}</dt>
                <dd className="text-ink-soft">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="certificate" className="relative scroll-mt-24 overflow-hidden bg-cobalt text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="grid gap-8 lg:grid-cols-[1fr_2fr] lg:gap-14">
            <div>
              <h2 className="font-display text-3xl font-extrabold sm:text-4xl">
                A certificate anyone can verify.
              </h2>
              <p className="mt-4 leading-relaxed text-white/90">
                Pass once and your score is locked. The certificate shows your
                name, the video and creator, the date, your score, and a unique
                verification ID with a QR code. Anyone can check it at the
                public verify page.
              </p>
              <Link
                href="/verify"
                className="mt-6 inline-flex min-h-11 items-center rounded-[10px] bg-marker px-6 py-3 font-bold text-ink hover:bg-white"
              >
                Verify a certificate
              </Link>
            </div>
            <figure className="poster-shadow relative rotate-[-0.6deg] rounded-[18px] border-2 border-ink bg-white p-1.5 text-ink">
              <div className="rounded-[14px] border border-line px-6 py-8 sm:px-10">
                <div className="flex items-start justify-between gap-4">
                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
                    CertifyVid · Verified assessment
                  </p>
                  <p className="rounded-full bg-marker px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-ink">Specimen</p>
                </div>
                <p className="mt-6 font-serif text-4xl leading-tight sm:text-5xl">
                  Certificate of Completion
                </p>
                <p className="mt-8 text-sm text-muted">This is to certify that</p>
                <p className="mt-1 border-b border-ink pb-2 font-serif text-3xl font-semibold">
                  Mohammed Abbas
                </p>
                <p className="mt-5 leading-relaxed text-ink-soft">
                  completed the video below and passed the timed assessment.
                </p>
                <dl className="mt-6 grid gap-4 sm:grid-cols-3">
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted">Video</dt>
                    <dd className="mt-1 font-medium leading-snug">AI Agents For Beginners (about 3 hours)</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted">Creator</dt>
                    <dd className="mt-1 font-medium leading-snug">freeCodeCamp.org</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted">Date issued</dt>
                    <dd className="mt-1 font-mono font-semibold">Dec 18, 2026</dd>
                  </div>
                </dl>
                <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-line pt-5">
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted">Score</dt>
                    <dd className="mt-1 font-mono font-semibold">18 / 20</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted">Pass mark</dt>
                    <dd className="mt-1 font-mono font-semibold">15 / 20</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted">Verify ID</dt>
                    <dd className="mt-1 font-mono text-sm font-semibold">CV-EXAMPLE</dd>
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
          <h2 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
            Questions, answered plainly.
          </h2>
          <div className="mt-10 grid gap-x-14 md:grid-cols-2">
            {FAQ.map(([q, a]) => (
              <article key={q} className="border-t-4 border-cobalt py-6">
                <h3 className="font-display text-lg font-semibold">{q}</h3>
                <p className="mt-2 leading-relaxed text-ink-soft">{a}</p>
              </article>
            ))}
          </div>
          <div className="mt-10 flex flex-wrap gap-3 border-t-2 border-ink pt-8">
            <Link
              href="/#overview"
              className="inline-flex min-h-11 items-center rounded-[10px] bg-ink px-6 py-3 font-medium text-white hover:bg-cobalt"
            >
              Start with a video
            </Link>
            <Link
              href="/test/demo"
              className="inline-flex min-h-11 items-center rounded-[10px] border border-ink bg-white px-6 py-3 font-medium hover:bg-paper"
            >
              Try the demo test
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
