"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_SECTIONS } from "@/lib/rules";
import { getSupabaseBrowser } from "@/lib/supabase-client";

interface HeaderUser {
  name: string;
  avatarUrl: string | null;
}

export default function Header() {
  const pathname = usePathname();
  const [user, setUser] = useState<HeaderUser | null | undefined>(undefined);
  const [configured] = useState(() => getSupabaseBrowser() !== null);

  useEffect(() => {
    const client = getSupabaseBrowser();
    if (!client) {
      const timer = window.setTimeout(() => setUser(null), 0);
      return () => window.clearTimeout(timer);
    }
    const apply = (sessionUser: { email?: string; user_metadata?: Record<string, unknown> } | null) => {
      if (!sessionUser) {
        setUser(null);
        return;
      }
      const meta = sessionUser.user_metadata ?? {};
      const name =
        (typeof meta.full_name === "string" && meta.full_name) ||
        (typeof meta.name === "string" && meta.name) ||
        sessionUser.email?.split("@")[0] ||
        "Your account";
      const avatarUrl =
        (typeof meta.avatar_url === "string" && meta.avatar_url) ||
        (typeof meta.picture === "string" && meta.picture) ||
        null;
      setUser({ name, avatarUrl });
    };
    client.auth.getSession().then(({ data }) => apply(data.session?.user ?? null));
    const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
      apply(session?.user ?? null);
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

  const firstName = user?.name.trim().split(/\s+/)[0] ?? "";
  const initial = (firstName[0] ?? "P").toUpperCase();

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper print:hidden">
      <div className="mx-auto flex min-h-16 max-w-6xl items-center gap-2 px-4 py-2 sm:gap-4 sm:px-6">
        <Link href="/" aria-label="CertifyVid home" className="flex min-h-11 shrink-0 items-center gap-2 rounded-[3px] pr-1">
          <span aria-hidden="true" className="relative flex h-9 w-9 items-center justify-center bg-ink font-display text-lg font-bold text-white">C<span className="absolute bottom-1 right-1 h-1.5 w-1.5 bg-seal" /></span>
          <span className="font-display text-lg font-bold sm:text-xl">CertifyVid</span>
        </Link>
        <nav aria-label="Sections" className="hidden flex-1 items-center gap-1 xl:flex">
          {NAV_SECTIONS.map((s) => (
            <Link key={s.href} href={s.href} className="inline-flex min-h-11 items-center rounded-[3px] px-3 text-sm text-ink-soft hover:bg-paper-2 hover:text-ink">
              {s.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <Link href="/verify" aria-current={pathname === "/verify" ? "page" : undefined} className="inline-flex min-h-11 items-center rounded-[3px] border border-ink/30 bg-white px-3 text-sm font-medium hover:border-ink sm:px-4">
            <span className="sm:hidden">Verify</span>
            <span className="hidden sm:inline">Verify a certificate</span>
          </Link>
          {user === undefined ? (
            <span aria-hidden="true" className="inline-flex min-h-11 min-w-24 items-center justify-center rounded-[3px] border border-line bg-white px-4 text-sm text-muted">Loading</span>
          ) : user ? (
            <Link href="/profile" aria-label={`Your profile, signed in as ${user.name}`} aria-current={pathname === "/profile" ? "page" : undefined} className="inline-flex min-h-11 items-center gap-2 rounded-[3px] bg-ink py-1 pl-1 pr-4 text-sm font-semibold text-white hover:bg-seal-dark">
              {user.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={user.avatarUrl} alt="" width={36} height={36} className="h-9 w-9 rounded-[2px] object-cover" referrerPolicy="no-referrer" />
              ) : (
                <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-[2px] bg-seal text-base font-bold text-white">{initial}</span>
              )}
              <span className="max-w-28 truncate">
                <span className="hidden min-[420px]:inline">{firstName} · </span>Profile
              </span>
            </Link>
          ) : (
            <button type="button" onClick={signIn} disabled={!configured} aria-label="Sign in with Google" title={configured ? "Sign in with Google" : "Sign-in is temporarily unavailable"} className="inline-flex min-h-11 items-center rounded-[3px] bg-ink px-4 text-sm font-semibold text-white hover:bg-seal-dark disabled:cursor-not-allowed disabled:opacity-50 sm:px-5">
              Sign in<span className="hidden min-[420px]:inline">&nbsp;with Google</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
