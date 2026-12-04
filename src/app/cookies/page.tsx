import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cookie Policy, CertifyVid",
  description:
    "Which cookies and local storage CertifyVid uses, why they are needed, and how to clear them.",
};

export default function CookiesPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="font-serif text-4xl">Cookie Policy</h1>
      <p className="mt-4 leading-relaxed text-ink-soft">
        CertifyVid uses a small number of cookies and local storage. None of them are for advertising or tracking.
      </p>

      <h2 className="mt-10 font-serif text-2xl">Session cookies</h2>
      <p className="mt-3 leading-relaxed text-ink-soft">
        When you sign in with Google, Supabase sets session cookies to keep you signed in as you move between pages. Without them, you would have to sign in again on every page, and your watch progress could not be saved to your account.
      </p>

      <h2 className="mt-10 font-serif text-2xl">Local storage on your device</h2>
      <p className="mt-3 leading-relaxed text-ink-soft">
        Your browser also stores your watch progress on your own device, so a video resumes where you left off even before that progress is saved to your account. Your cookie choice is stored in the same way.
      </p>

      <h2 className="mt-10 font-serif text-2xl">No advertising or tracking cookies</h2>
      <p className="mt-3 leading-relaxed text-ink-soft">
        CertifyVid does not use advertising cookies, analytics cookies, or any cookie that follows you across other websites.
      </p>

      <h2 className="mt-10 font-serif text-2xl">YouTube embed</h2>
      <p className="mt-3 leading-relaxed text-ink-soft">
        Videos play through the YouTube embed. When a video plays, YouTube may set its own cookies under its own privacy policy, which we do not control.
      </p>

      <h2 className="mt-10 font-serif text-2xl">Your choices</h2>
      <p className="mt-3 leading-relaxed text-ink-soft">
        You can accept or decline cookies using the banner at the bottom of the site. Declining does not block the site, but sign-in and saving your progress need cookies, so those features will not work until you accept. You can change your choice at any time from the Cookie settings link in the footer. You can also clear cookies in your browser settings at any time, which will sign you out.
      </p>
    </div>
  );
}
