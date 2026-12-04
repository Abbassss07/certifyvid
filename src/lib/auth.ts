import type { NextRequest } from "next/server";
import { getSupabaseAdmin } from "./supabase";

export interface AuthedUser {
  id: string;
  email: string | null;
  name: string;
}

/**
 * Resolve the signed-in user from a Bearer token sent by the browser.
 * Returns null when there is no token, the token is invalid, or Supabase
 * is not configured. Never trust a user id sent in the request body.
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
  const meta = data.user.user_metadata as Record<string, unknown> | null;
  const name =
    (typeof meta?.full_name === "string" && meta.full_name) ||
    (typeof meta?.name === "string" && meta.name) ||
    data.user.email?.split("@")[0] ||
    "Learner";
  return { id: data.user.id, email: data.user.email ?? null, name };
}
