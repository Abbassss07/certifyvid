import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://certifyvid.online";
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/profile", "/test/", "/watch/", "/auth/"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
