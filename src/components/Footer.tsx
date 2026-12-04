import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t border-line bg-cream-dark/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="font-bold">CertifyVid</p>
          <p className="mt-1 text-sm text-muted">
            Your YouTube learning, verified. Not affiliated with YouTube or Google.
          </p>
        </div>
        <nav className="flex flex-wrap gap-5 text-sm text-ink-soft">
          <Link href="/#rules" className="hover:text-ink">Rules</Link>
          <Link href="/verify" className="hover:text-ink">Verify a cert</Link>
          <Link href="/profile" className="hover:text-ink">Profile</Link>
          <a
            href="https://github.com/Abbassss07/certifyvid"
            target="_blank"
            rel="noreferrer"
            className="hover:text-ink"
          >
            GitHub
          </a>
        </nav>
      </div>
    </footer>
  );
}
