import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy, CertifyVid",
  description:
    "What CertifyVid collects, where it is stored, what is sent to YouTube, Supadata and Groq, and how to ask for your data to be deleted.",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="font-display text-4xl font-extrabold">Privacy Policy</h1>
      <p className="mt-4 leading-relaxed text-ink-soft">
        This policy explains what CertifyVid collects, why it collects it, and what happens to it. We collect only what the service needs to work.
      </p>

      <h2 className="mt-10 border-t-4 border-cobalt pt-6 font-display text-2xl font-bold">What we collect</h2>
      <p className="mt-3 leading-relaxed text-ink-soft">
        When you sign in with Google, we receive your name and email address from your Google account. When you use the site, we also store your watch progress, your test attempts and answers, the certificates you earn, and the YouTube video IDs you submit. For a submitted video we also store its caption transcript until its test questions have been generated, then the stored transcript is cleared.
      </p>

      <h2 className="mt-10 border-t-4 border-cobalt pt-6 font-display text-2xl font-bold">Where your data is stored</h2>
      <p className="mt-3 leading-relaxed text-ink-soft">
        Your data is stored in Supabase, in the ap-south-1 region, and is protected by the access rules of your account. Only you can see your watch progress, and test answers and scores for unfinished or failed-by-rule attempts are not shown back to you. Your certificates are public by design, as explained below.
      </p>

      <h2 className="mt-10 border-t-4 border-cobalt pt-6 font-display text-2xl font-bold">What we send to third parties</h2>
      <p className="mt-3 leading-relaxed text-ink-soft">
        To check a video, we send its YouTube video ID to the YouTube Data API for video details. To read what was said in a video, we send its YouTube link to Supadata for a transcript. To write test questions, we send the video title and transcript to Groq. Your name, email address, and account ID are not sent to Groq or Supadata.
      </p>

      <h2 className="mt-10 border-t-4 border-cobalt pt-6 font-display text-2xl font-bold">Certificates are public</h2>
      <p className="mt-3 leading-relaxed text-ink-soft">
        A certificate is meant to be shared and checked by anyone. Its public page shows your name, the video title and creator, your score, the date it was issued, and its verification ID. Do not earn a certificate under a name you do not want shown.
      </p>

      <h2 className="mt-10 border-t-4 border-cobalt pt-6 font-display text-2xl font-bold">What we do not do</h2>
      <p className="mt-3 leading-relaxed text-ink-soft">
        We do not sell your personal data. We do not show advertising, and we do not use advertising or tracking cookies. We do not use your data for any purpose other than running this service.
      </p>

      <h2 className="mt-10 border-t-4 border-cobalt pt-6 font-display text-2xl font-bold">How long we keep your data</h2>
      <p className="mt-3 leading-relaxed text-ink-soft">
        We keep your data while your account is active, so your progress and certificates stay available to you. If you stop using the service, your data stays stored until you ask for it to be deleted.
      </p>

      <h2 className="mt-10 border-t-4 border-cobalt pt-6 font-display text-2xl font-bold">Deletion</h2>
      <p className="mt-3 leading-relaxed text-ink-soft">
        You can ask for your data to be deleted at any time. Contact us through the site while signed in with the Google account whose data you want deleted, and we will delete your watch progress, test attempts, and certificates.
      </p>
    </div>
  );
}
