import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* CertifyVid uses explicit `dynamic = "force-dynamic"` on its runtime
     pages and API routes, so the cacheComponents model is intentionally off.
     Route handlers stay on the Node.js runtime by default. */
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
