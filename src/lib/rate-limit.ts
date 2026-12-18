/**
 * Best-effort in-memory rate limiting (security fix, 2026-12-18).
 *
 * Serverless instances do not share this map, so this slows abuse
 * from one source rather than stopping a distributed attack. The
 * hard caps that protect money (Supadata/Groq quota ledger, attempt
 * limits) live in the database; this layer protects the endpoints
 * that had no throttle at all: YouTube quota via metadata lookups,
 * verify-ID enumeration through the SSR pages, and authenticated
 * API spam. Platform-level limiting (Vercel Firewall) is the
 * stronger layer if abuse actually arrives.
 */
const hits = new Map<string, { count: number; resetAt: number }>();

export function rateLimited(
  key: string,
  limit: number,
  windowMs = 60_000,
): boolean {
  const now = Date.now();
  const entry = hits.get(key);
  if (!entry || now > entry.resetAt) {
    if (hits.size > 10_000) hits.clear();
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  entry.count += 1;
  return entry.count > limit;
}

export function clientIp(headers: Headers): string {
  return (
    headers.get("x-real-ip") ??
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

export const TOO_MANY = "Too many requests. Please wait a minute and try again.";
