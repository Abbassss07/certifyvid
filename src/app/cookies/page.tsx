import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cookie Policy, CertifyVid",
  description:
    "Which cookies and local storage CertifyVid uses, why they are needed, and how to clear them.",
};

export default function CookiesPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="font-display text-4xl font-extrabold">Cookie Policy</h1>
      <p className="mt-4 leading-relaxed text-ink-soft">
        CertifyVid uses a small number of cookies and local storage. None of them are for advertising or tracking.
      </p>

      <h2 className="mt-10 border-t-4 border-cobalt pt-6 font-display text-2xl font-bold">Session cookies</h2>
      <p className="mt-3 leading-relaxed text-ink-soft">
        When you sign in with Google, Supabase sets session cookies to keep you signed in as you move between pages. Without them, you would have to sign in again on every page, and your watch progress could not be saved to your account.
      </p>

      <h2 className="mt-10 border-t-4 border-cobalt pt-6 font-display text-2xl font-bold">Local storage on your device</h2>
      <p className="mt-3 leading-relaxed text-ink-soft">
        Your browser also stores your watch progress on your own device, so a video resumes where you left off even before that progress is saved to your account. Your cookie choice is stored in the same way.
      </p>

      <h2 className="mt-10 border-t-4 border-cobalt pt-6 font-display text-2xl font-bold">No advertising or tracking cookies</h2>
      <p className="mt-3 leading-relaxed text-ink-soft">
        CertifyVid does not use advertising cookies, analytics cookies, or any cookie that follows you across other websites.
      </p>

      <h2 className="mt-10 border-t-4 border-cobalt pt-6 font-display text-2xl font-bold">YouTube embed</h2>
      <p className="mt-3 leading-relaxed text-ink-soft">
        Videos play through the YouTube embed. When a video plays, YouTube may set its own cookies under its own privacy policy, which we do not control.
      </p>

      <h2 className="mt-10 border-t-4 border-cobalt pt-6 font-display text-2xl font-bold">Your choices</h2>
      <p className="mt-3 leading-relaxed text-ink-soft">
        These are essential cookies only, so there is no tracking choice to make. The banner at the bottom of the site is a notice, and the Cookie settings link in the footer shows it again. You can clear cookies in your browser settings at any time, which will sign you out and stop progress being saved to your account until you sign in again.
      </p>
    </div>
  );
}
