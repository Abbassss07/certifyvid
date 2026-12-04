import TestClient from "@/components/TestClient";

export const dynamic = "force-dynamic";

export default async function TestPage({
  params,
}: {
  params: Promise<{ videoId: string }>;
}) {
  const { videoId } = await params;
  return <TestClient videoId={videoId} isDemo={videoId === "demo"} />;
}
