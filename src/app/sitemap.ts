import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://certifyvid.vercel.app";
  return [
    "",
    "/pricing",
    "/verify",
    "/terms",
    "/privacy",
    "/cookies",
    "/test/demo",
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    changeFrequency: "monthly" as const,
    priority: path === "" ? 1 : 0.6,
  }));
}
