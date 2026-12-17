import type { Metadata } from "next";
import { notFound } from "next/navigation";
import TestClient from "@/components/TestClient";
import { VIDEO_ID_PATTERN } from "@/lib/types";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ videoId: string }>;
}): Promise<Metadata> {
  const { videoId } = await params;
  return {
    title: videoId === "demo" ? "Demo test, CertifyVid" : "Timed test, CertifyVid",
    description:
      "20 questions, 25 seconds each, 75 percent to pass. Switching tabs is an instant fail.",
  };
}

export const dynamic = "force-dynamic";

export default async function TestPage({
  params,
}: {
  params: Promise<{ videoId: string }>;
}) {
  const { videoId } = await params;
  if (videoId !== "demo" && !VIDEO_ID_PATTERN.test(videoId)) notFound();
  return <TestClient videoId={videoId} isDemo={videoId === "demo"} />;
}
