import Link from "next/link";
import CookieSettingsButton from "@/components/CookieSettingsButton";

export default function Footer() {
  return (
    <footer className="border-t border-line bg-cream-dark/60 print:hidden">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="font-bold">CertifyVid</p>
          <p className="mt-1 text-sm text-muted">
            Your YouTube learning, verified. Not affiliated with YouTube or Google.
          </p>
        </div>
        <nav className="flex flex-wrap gap-5 text-sm text-ink-soft">
          <Link href="/#rules" className="hover:text-ink">Rules</Link>
          <Link href="/verify" className="hover:text-ink">Verify a certificate</Link>
          <Link href="/profile" className="hover:text-ink">Profile</Link>
          <Link href="/pricing" className="hover:text-ink">Pricing</Link>
          <Link href="/terms" className="hover:text-ink">Terms</Link>
          <Link href="/privacy" className="hover:text-ink">Privacy</Link>
          <Link href="/cookies" className="hover:text-ink">Cookies</Link>
          <CookieSettingsButton />
        </nav>
      </div>
    </footer>
  );
}
