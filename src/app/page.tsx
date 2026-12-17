import Link from "next/link";
import PasteForm from "@/components/PasteForm";
import { RULES, formatSeconds } from "@/lib/rules";

const STATS = [
  { value: "25 sec", label: "per question, timed on the server" },
  { value: "20 of 40", label: "questions drawn at random for each test" },
  { value: "75% to pass", label: "15 out of 20, no negative marking" },
  { value: "1 attempt", label: "per video per 24 hours" },
];

const STEPS = [
  {
    n: "1",
    title: "Paste a link",
    text: "Any public YouTube video, 10 minutes to 6 hours, with English captions. Made for teaching videos. Music, gaming, comedy, Shorts, and live streams are blocked.",
  },
  {
    n: "2",
    title: "Watch 80 percent",
    text: "Watch in the site player. Speed up to 2x counts in full, skipping forward does not. Hiding the tab pauses the watch timer.",
  },
  {
    n: "3",
    title: "Pass the test",
    text: "20 questions, 25 seconds each, one at a time. Switch tabs and the test fails instantly. Pass at 75 percent and the certificate is yours.",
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

export default function Home() {
  return (
    <div>
      <section id="overview" className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-16 pt-16 sm:px-6 sm:pt-24">
        <p className="text-sm font-semibold tracking-[0.2em] text-leaf">
          CERTIFYVID
        </p>
        <h1 className="mt-4 max-w-3xl font-serif text-5xl leading-[1.05] sm:text-7xl">
          Your YouTube learning, <em className="text-leaf">verified.</em>
        </h1>
        <p className="mt-6 max-w-2xl text-xl leading-relaxed text-ink-soft">
          <strong className="font-semibold text-ink">
            Learn from YouTube. Get certified for it.
          </strong>{" "}
          Paste a teaching video, watch it properly, and prove what you learned in a timed test. Pass and you get a certificate anyone can verify.
        </p>
        <div className="mt-10 max-w-2xl rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-8">
          <PasteForm />
          <p className="mt-4 text-sm leading-relaxed text-muted">
            Sign in is with Google only, and your certificate name comes from your Google account. A CertifyVid certificate is a verifiable record that you watched and passed. It is not an accredited qualification.
          </p>
          <p className="mt-3 text-sm">
            Not ready to sign in?{" "}
            <Link href="/test/demo" className="font-medium text-leaf underline">
              Try the 5-question demo test
            </Link>
            . No account needed, and it uses no attempt.
          </p>
        </div>
        <ul className="mt-12 grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Test rules at a glance">
          {STATS.map((s) => (
            <li key={s.label} className="rounded-2xl border border-line bg-white px-5 py-4">
              <p className="font-mono text-2xl font-semibold text-leaf">{s.value}</p>
              <p className="mt-1 text-sm text-muted">{s.label}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="how" className="scroll-mt-24 border-y border-line bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="font-serif text-3xl sm:text-4xl">Watch. Test. Get certified.</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {STEPS.map((s) => (
              <article key={s.n} className="rounded-2xl border border-line bg-cream p-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-leaf font-mono text-lg font-semibold text-white">
                  {s.n}
                </span>
                <h3 className="mt-4 text-xl font-semibold">{s.title}</h3>
                <p className="mt-2 leading-relaxed text-ink-soft">{s.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="test" className="scroll-mt-24 bg-ink text-cream">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="font-serif text-3xl sm:text-4xl">
            Timed so answers come from you.
          </h2>
          <p className="mt-4 max-w-2xl leading-relaxed text-cream/80">
            Every question has a 25 second server-side timer. That is long enough to read and answer honestly, and too short to type the question into a phone assistant. A second phone cannot be detected, and we do not pretend otherwise. The time limit is the defence.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/test/demo"
              className="rounded-full bg-leaf px-6 py-3 font-medium text-white hover:bg-leaf-dark"
            >
              Try the demo test
            </Link>
            <Link
              href="/#rules"
              className="rounded-full border border-cream/40 px-6 py-3 font-medium hover:bg-white/10"
            >
              Read the rules
            </Link>
          </div>
          <p className="mt-4 text-sm text-cream/60">
            The demo uses 5 sample questions and issues no certificate. The real test needs a video and a signed-in account.
          </p>
        </div>
      </section>

      <section id="rules" className="scroll-mt-24">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="font-serif text-3xl sm:text-4xl">Every rule, in plain sight.</h2>
          <p className="mt-4 max-w-2xl leading-relaxed text-ink-soft">
            No hidden conditions. If a rule is not listed here, it does not exist.
          </p>
          <dl className="mt-10 overflow-hidden rounded-2xl border border-line bg-white">
            {RULE_ROWS.map(([k, v], i) => (
              <div
                key={k}
                className={`grid gap-1 px-6 py-4 sm:grid-cols-[220px_1fr] ${i % 2 === 0 ? "bg-cream" : "bg-white"}`}
              >
                <dt className="font-semibold">{k}</dt>
                <dd className="text-ink-soft">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 text-sm text-muted">
            Total test time: {formatSeconds(RULES.questionsPerTest * RULES.secondsPerQuestion)} for {RULES.questionsPerTest} questions. Refreshing, closing, or crashing mid-test uses the attempt and counts as a fail. Losing internet is not an instant fail, but the server timer keeps running.
          </p>
        </div>
      </section>

      <section id="certificate" className="scroll-mt-24 border-t border-line bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="font-serif text-3xl sm:text-4xl">A certificate anyone can verify.</h2>
          <p className="mt-4 max-w-2xl leading-relaxed text-ink-soft">
            Pass once and your score is locked. The certificate shows your name, the video and creator, the date, your score, and a unique verification ID with a QR code. Anyone can check it at the public verify page.
          </p>
          <div className="mt-10 rounded-2xl border-2 border-leaf bg-cream px-6 py-10 text-center sm:px-12">
            <p className="mb-4 inline-block rounded-full bg-leaf-light px-3 py-1 text-xs font-semibold text-leaf-dark">Example certificate</p>
            <p className="text-xs font-semibold tracking-[0.25em] text-leaf">
              CERTIFYVID · VERIFIED ASSESSMENT
            </p>
            <p className="mt-4 font-serif text-4xl sm:text-5xl">Certificate of Completion</p>
            <p className="mt-6 text-sm text-muted">This is to certify that</p>
            <p className="mx-auto mt-2 inline-block border-b-2 border-leaf pb-2 font-serif text-3xl font-semibold">
              Your name here
            </p>
            <p className="mt-6 text-ink-soft">
              completed the video and passed the timed assessment.
            </p>
            <Link
              href="/verify"
              className="mt-8 inline-block rounded-full bg-leaf px-6 py-3 font-medium text-white hover:bg-leaf-dark"
            >
              Verify a certificate
            </Link>
          </div>
        </div>
      </section>

      <section id="faq" className="scroll-mt-24 border-t border-line">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="font-serif text-3xl sm:text-4xl">Questions, answered plainly.</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {[
              ["What videos work?", "Public teaching videos from 10 minutes to 6 hours, with English captions. Music, gaming, comedy, Shorts, and live streams are blocked. Questions are generated from the English captions, so a video without them cannot be used."],
              ["What does the certificate prove?", "That the named person watched at least 80 percent of that video and passed a timed test about it, under the rules on this page. It is not a degree, a professional qualification, or an accredited certification."],
              ["Why is my name locked?", "The certificate uses the name on your Google account. That stops certificates being issued in someone else's name. Check your Google account name before you start if it matters to you."],
              ["What if I fail?", "You can try the same video again after 24 hours, up to 3 tests a day. Correct answers are not shown after a test, so the questions stay fair for your next attempt and for everyone else."],
              ["Can I share it?", "Yes. Every certificate has a public verification page and a QR code. Share that link, for example on LinkedIn, and anyone can check the name, video, score, and date."],
              ["How long does it take?", "Watching is the long part, and speed up to 2x counts. The test itself is 20 questions at 25 seconds each, 8 minutes 20 seconds in total, with no pause."],
            ].map(([q, a]) => (
              <article key={q} className="rounded-2xl border border-line bg-white p-6">
                <h3 className="text-lg font-semibold">{q}</h3>
                <p className="mt-2 leading-relaxed text-ink-soft">{a}</p>
              </article>
            ))}
          </div>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/#overview" className="inline-flex min-h-11 items-center rounded-full bg-leaf px-6 py-3 font-medium text-white hover:bg-leaf-dark">
              Start with a video
            </Link>
            <Link href="/test/demo" className="inline-flex min-h-11 items-center rounded-full border border-ink bg-white px-6 py-3 font-medium hover:bg-cream-dark">
              Try the demo test
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
