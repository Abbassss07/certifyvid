import Link from "next/link";
import { notFound } from "next/navigation";
import WatchClient, { type WatchVideo } from "@/components/WatchClient";
import { fetchVideoMeta, checkEligibility } from "@/lib/youtube";
import { getSupabaseAdmin } from "@/lib/supabase";
import { RULES } from "@/lib/rules";
import { VIDEO_ID_PATTERN } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Watch and unlock the test, CertifyVid",
  description:
    "Watch 80 percent of the video, speed up to 2x, then take the timed test.",
};

export default async function WatchPage({
  params,
}: {
  params: Promise<{ videoId: string }>;
}) {
  const { videoId } = await params;
  if (!VIDEO_ID_PATTERN.test(videoId)) notFound();
  // Prefer the stored row so anonymous page loads do not burn
  // YouTube API quota on videos already checked.
  const adminEarly = getSupabaseAdmin();
  let meta = null;
  if (adminEarly) {
    const { data: stored } = await adminEarly
      .from("videos")
      .select("title, creator, duration_seconds, transcript_status")
      .eq("youtube_id", videoId)
      .single();
    if (stored && stored.transcript_status === "available") {
      meta = {
        videoId,
        title: stored.title,
        author: stored.creator,
        durationSeconds: stored.duration_seconds,
        thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        isLive: false,
        privacyStatus: "public",
        categoryId: null,
        embeddable: null,
      };
    }
  }
  if (!meta) meta = await fetchVideoMeta(videoId);
  if (!meta) notFound();
  const ineligible = checkEligibility(meta);
  if (ineligible) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h1 className="font-display text-3xl font-semibold">This video is not eligible</h1>
        <p className="mt-4 leading-relaxed text-ink-soft">{ineligible}</p>
        <p className="mt-4 leading-relaxed text-ink-soft">
          Videos must be public teaching videos, 10 minutes to 6 hours, with captions. Shorts, music, vlogs, and live streams are not eligible.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/#overview" className="inline-flex min-h-11 items-center rounded-[3px] bg-ink px-6 py-3 font-medium text-white hover:bg-seal-dark">
            Try another video
          </Link>
          <Link href="/" className="inline-flex min-h-11 items-center rounded-[3px] border border-ink bg-white px-6 py-3 font-medium hover:bg-paper-2">
            Back to home
          </Link>
        </div>
      </div>
    );
  }
  let questionsReady = false;
  const admin = getSupabaseAdmin();
  if (admin) {
    const { data: video } = await admin
      .from("videos")
      .select("id")
      .eq("youtube_id", videoId)
      .single();
    if (video) {
      const { count } = await admin
        .from("questions")
        .select("id", { count: "exact", head: true })
        .eq("video_id", video.id);
      questionsReady = (count ?? 0) >= RULES.questionsPerVideo;
    }
  }
  const video: WatchVideo = {
    videoId: meta.videoId,
    title: meta.title,
    creator: meta.author,
    durationSeconds: meta.durationSeconds,
    thumbnail: meta.thumbnail,
  };
  return <WatchClient video={video} questionsReady={questionsReady} />;
}
