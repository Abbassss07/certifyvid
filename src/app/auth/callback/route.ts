import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * Supabase Auth callback for Google sign-in. Exchanges the code for a
 * session and sends the user to their profile.
 */
export async function GET(req: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const code = req.nextUrl.searchParams.get("code");
  const requestedNext = req.nextUrl.searchParams.get("next") ?? "/profile";
  // Reject backslashes and control characters: new URL() treats
  // "/\evil.example" as a protocol-relative URL to evil.example,
  // which the old startsWith("//") check missed.
  const next =
    /^\/(?![/\\])/.test(requestedNext) &&
    !/[\\\u0000-\u001f\u007f]/.test(requestedNext)
      ? requestedNext
      : "/profile";
  if (!url || !anon || !code) {
    return NextResponse.redirect(new URL("/?auth=setup-needed", req.url));
  }
  const res = NextResponse.redirect(new URL(next, req.url));
  const supabase = createServerClient(url, anon, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (cookies) => {
        cookies.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(new URL("/?auth=failed", req.url));
  }
  return res;
}
