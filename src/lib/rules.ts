/**
 * CertifyVid locked rules.
 * These numbers were set by the product owner on 2026-12-04 and must not
 * change without an explicit decision. Keep the UI, the API routes and the
 * database checks in sync with this file.
 */
export const RULES = {
  /** Minimum and maximum eligible video length, in seconds. */
  // TEMPORARY test change on 2026-12-11: owner testing end to end with a
  // short video. Revert to 45 * 60 after the test (and the 10-minute copy).
  minVideoSeconds: 10 * 60,
  maxVideoSeconds: 6 * 60 * 60,
  /** Fraction of the video that must be watched before the test unlocks. */
  watchRequired: 0.8,
  /** Maximum playback speed that counts toward watch progress. */
  maxPlaybackRate: 2,
  /** Questions generated per video, and how many are drawn for one test. */
  questionsPerVideo: 40,
  questionsPerTest: 20,
  /** Seconds allowed per question, enforced server-side. */
  secondsPerQuestion: 25,
  /** Correct answers needed to pass, out of questionsPerTest. */
  passScore: 15,
  /** Attempts: one per video per 24 hours. */
  attemptCooldownHours: 24,
  /** Max tests per user per day, site-wide. */
  maxTestsPerDay: 3,
  /** Max new videos a user can submit for generation per day. */
  maxNewVideosPerDay: 3,
  /** A test attempt expires this long after it starts. 20 questions
   * at 25 seconds is 500 seconds; 20 minutes leaves network grace
   * while preventing pause, harvest and resume-later cheating. */
  attemptExpiryMinutes: 20,
} as const;

/** Groq free-tier chat models. Llama models left the free tier on 2026-08-16. */
export const GROQ_MODELS = [
  "openai/gpt-oss-120b",
  "openai/gpt-oss-20b",
  "qwen/qwen3-8-27b",
] as const;

export const GROQ_LIMITS = {
  tokensPerDay: 200_000,
  tokensPerMinute: 8_000,
  requestsPerDay: 1_000,
} as const;

export const NAV_SECTIONS = [
  { href: "/#overview", label: "Overview" },
  { href: "/#how", label: "How it works" },
  { href: "/#test", label: "Test" },
  { href: "/#rules", label: "Rules" },
  { href: "/#certificate", label: "Certificate" },
  { href: "/pricing", label: "Pricing" },
  { href: "/profile", label: "Profile" },
] as const;

export function formatSeconds(total: number): string {
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}
