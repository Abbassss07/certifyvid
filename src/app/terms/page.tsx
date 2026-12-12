import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Use, CertifyVid",
  description:
    "The rules for using CertifyVid: how certificates are earned, what is not allowed, and what the service does and does not promise.",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="font-serif text-4xl">Terms of Use</h1>
      <p className="mt-4 leading-relaxed text-ink-soft">
        These terms explain how CertifyVid works and what we expect from you. By using the site, you agree to them.
      </p>

      <h2 className="mt-10 font-serif text-2xl">What CertifyVid does</h2>
      <p className="mt-3 leading-relaxed text-ink-soft">
        CertifyVid turns a YouTube video into a verified test. You paste a video link, watch it, and take a timed test. If you pass, you earn a certificate with a unique verification ID that anyone can check on this site.
      </p>

      <h2 className="mt-10 font-serif text-2xl">Your account</h2>
      <p className="mt-3 leading-relaxed text-ink-soft">
        Sign-in is by Google only. Your certificate name is the name on your Google account, and it cannot be changed to another name. You are responsible for keeping your Google account secure.
      </p>

      <h2 className="mt-10 font-serif text-2xl">How a certificate is earned</h2>
      <p className="mt-3 leading-relaxed text-ink-soft">
        To earn a certificate, you must watch at least 80 percent of a video that is between 10 minutes and 6 hours long, then pass a timed test of 20 questions with a score of at least 75 percent. Each question allows 25 seconds. You get one attempt per video per 24 hours, and at most 3 tests per day.
      </p>
      <p className="mt-3 leading-relaxed text-ink-soft">
        The test must be taken in fullscreen, with no pause. Switching tabs, minimising the window, leaving fullscreen, or opening developer tools ends the test immediately and counts as a failed attempt. Closing or refreshing the page during a test also uses up the attempt.
      </p>

      <h2 className="mt-10 font-serif text-2xl">Certificates are not qualifications</h2>
      <p className="mt-3 leading-relaxed text-ink-soft">
        A CertifyVid certificate shows that you watched a video and passed a test about it. It is not an academic degree, a professional qualification, or an accredited certification, and it should not be presented as one.
      </p>

      <h2 className="mt-10 font-serif text-2xl">Fair use and cheating</h2>
      <p className="mt-3 leading-relaxed text-ink-soft">
        Do not cheat, and do not help others cheat. That includes using a second device or another person to answer questions, sharing correct answers, or trying to bypass the watch requirement, the timer, or the test rules. If we find that a certificate was earned by cheating, we may revoke it.
      </p>

      <h2 className="mt-10 font-serif text-2xl">Videos you submit</h2>
      <p className="mt-3 leading-relaxed text-ink-soft">
        Only submit videos you have the right to learn from. Videos on YouTube belong to their creators and to YouTube. CertifyVid is not affiliated with YouTube or Google, and nothing on this site suggests that it is.
      </p>

      <h2 className="mt-10 font-serif text-2xl">Pricing</h2>
      <p className="mt-3 leading-relaxed text-ink-soft">
        Watching a video and taking the test is free. Your first certificate is free too, one per account, ever. After that free certificate has been used, you pay only to claim a certificate, or to get unlimited certificates. The prices are ₹99 per certificate, ₹300 per month for unlimited certificates with cancellation anytime, and ₹1,999 one time for lifetime access with unlimited certificates forever. See the pricing page for the full details.
      </p>
      <p className="mt-3 leading-relaxed text-ink-soft">
        Payments are not live yet. No payment is taken right now, so there is nothing to refund yet. Limits on free third party services may restrict how many new videos can be processed in a day.
      </p>

      <h2 className="mt-10 font-serif text-2xl">Changes and availability</h2>
      <p className="mt-3 leading-relaxed text-ink-soft">
        We may change these terms, change the service, or stop the service at any time. We do not promise that the site will always be available or free of errors. If these terms change in an important way, the updated version will be posted on this page.
      </p>

      <h2 className="mt-10 font-serif text-2xl">Contact</h2>
      <p className="mt-3 leading-relaxed text-ink-soft">
        If you have a question about these terms, or you want to ask for your data to be deleted, contact us through the site.
      </p>
    </div>
  );
}
