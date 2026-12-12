"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { NAV_SECTIONS } from "@/lib/rules";
import { getSupabaseBrowser } from "@/lib/supabase-client";

export default function Header() {
  const router = useRouter();
  const [signedIn, setSignedIn] = useState(false);
  const [configured] = useState(() => getSupabaseBrowser() !== null);

  useEffect(() => {
    const client = getSupabaseBrowser();
    if (!client) return;
    client.auth.getSession().then(({ data }) => {
      setSignedIn(Boolean(data.session));
    });
    const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
      setSignedIn(Boolean(session));
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  async function signIn() {
    const client = getSupabaseBrowser();
    if (!client) return;
    await client.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
  }

  async function signOut() {
    const client = getSupabaseBrowser();
    if (!client) return;
    await client.auth.signOut();
    router.push("/");
  }

  return (
    <header className="sticky top-0 z-40 print:hidden border-b border-line bg-cream/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-leaf text-base font-bold text-white">
            C
          </span>
          <span className="text-xl font-bold tracking-tight">CertifyVid</span>
        </Link>
        <nav aria-label="Sections" className="hidden flex-1 flex-wrap items-center gap-1 lg:flex">
          {NAV_SECTIONS.map((s) => (
            <Link
              key={s.href}
              href={s.href}
              className="rounded-full px-3 py-2 text-sm text-ink-soft hover:bg-cream-dark hover:text-ink"
            >
              {s.label}
            </Link>
          ))}
        </nav>
        <nav aria-label="Sections" className="flex flex-1 items-center gap-1 lg:hidden">
          {NAV_SECTIONS.filter((s) => s.href === "/pricing" || s.href === "/profile").map((s) => (
            <Link
              key={s.href}
              href={s.href}
              className="rounded-full px-2 py-2 text-sm text-ink-soft hover:text-ink"
            >
              {s.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/verify"
            className="hidden rounded-full border border-line bg-white px-4 py-2 text-sm font-medium hover:border-leaf sm:block"
          >
            Verify a certificate
          </Link>
          {signedIn ? (
            <button
              type="button"
              onClick={signOut}
              className="rounded-full bg-leaf px-4 py-2 text-sm font-medium text-white hover:bg-leaf-dark"
            >
              Sign out
            </button>
          ) : (
            <button
              type="button"
              onClick={signIn}
              disabled={!configured}
              title={configured ? "Sign in with Google" : "Supabase is not configured yet"}
              className="rounded-full bg-leaf px-4 py-2 text-sm font-medium text-white hover:bg-leaf-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              Sign in
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
