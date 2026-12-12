import type { NextRequest } from "next/server";
import { getSupabaseAdmin } from "./supabase";

export interface AuthedUser {
  id: string;
  email: string | null;
  name: string;
}

/**
 * Certificate names come from the Google identity, never from
 * user_metadata: user_metadata is writable by the user through
 * Supabase auth.updateUser, so trusting it let anyone put any name
 * on a certificate (security fix, 2026-12-12). Strip control and
 * bidi-override characters and cap the length.
 */
function sanitiseName(raw: string): string {
  const cleaned = raw
    .replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
  return cleaned || "Learner";
}

/**
 * Resolve the signed-in user from a Bearer token sent by the browser.
 * Returns null when there is no token, the token is invalid, Supabase
 * is not configured, or the account is not a Google account.
 * CertifyVid is Google-only by product rule; the email provider is
 * disabled in Supabase, and this check is the second line of defence
 * against disposable-email accounts bypassing per-account limits.
 * Never trust a user id sent in the request body.
 */
export async function getUserFromRequest(
  req: NextRequest,
): Promise<AuthedUser | null> {
  const admin = getSupabaseAdmin();
  if (!admin) return null;
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return null;
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return null;
  const appMeta = data.user.app_metadata as Record<string, unknown> | null;
  const providers = Array.isArray(appMeta?.providers)
    ? (appMeta.providers as unknown[])
    : [];
  if (appMeta?.provider !== "google" && !providers.includes("google")) {
    return null;
  }
  const googleIdentity = (data.user.identities ?? []).find(
    (identity) => identity.provider === "google",
  );
  const identityData = (googleIdentity?.identity_data ?? {}) as Record<
    string,
    unknown
  >;
  const rawName =
    (typeof identityData.full_name === "string" && identityData.full_name) ||
    (typeof identityData.name === "string" && identityData.name) ||
    data.user.email?.split("@")[0] ||
    "Learner";
  return {
    id: data.user.id,
    email: data.user.email ?? null,
    name: sanitiseName(rawName),
  };
}
