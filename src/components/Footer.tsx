import Link from "next/link";
import CookieSettingsButton from "@/components/CookieSettingsButton";

export default function Footer() {
  return (
    <footer className="bg-cobalt text-white print:hidden">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="font-display text-2xl font-extrabold tracking-tight">CertifyVid<span className="text-seal">.</span></p>
          <p className="mt-1 text-sm text-white/85">
            Your YouTube learning, verified. Not affiliated with YouTube or Google.
          </p>
          <p className="mt-3 flex flex-wrap items-center gap-x-2 text-sm text-white/85">
            <span>Built by Abbas</span>
            <span aria-hidden="true" className="text-white/50">·</span>
            <a
              href="https://www.linkedin.com/in/mohammed-abbas-3649732bb/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Abbas on LinkedIn (opens in a new tab)"
              className="inline-flex min-h-11 items-center font-medium text-white underline decoration-marker decoration-2 underline-offset-4 hover:text-marker"
            >
              LinkedIn
            </a>
            <span aria-hidden="true" className="text-white/50">·</span>
            <a
              href="https://www.instagram.com/md.abbassss/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Abbas on Instagram (opens in a new tab)"
              className="inline-flex min-h-11 items-center font-medium text-white underline decoration-marker decoration-2 underline-offset-4 hover:text-marker"
            >
              Instagram
            </a>
          </p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-medium text-white">
          <Link href="/#rules" className="inline-flex min-h-11 items-center hover:text-marker">Rules</Link>
          <Link href="/verify" className="inline-flex min-h-11 items-center hover:text-marker">Verify a certificate</Link>
          <Link href="/profile" className="inline-flex min-h-11 items-center hover:text-marker">Profile</Link>
          <Link href="/terms" className="inline-flex min-h-11 items-center hover:text-marker">Terms</Link>
          <Link href="/privacy" className="inline-flex min-h-11 items-center hover:text-marker">Privacy</Link>
          <Link href="/cookies" className="inline-flex min-h-11 items-center hover:text-marker">Cookies</Link>
          <CookieSettingsButton />
        </nav>
      </div>
    </footer>
  );
}
