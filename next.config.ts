import type { NextConfig } from "next";

// GitHub Pages serves static files only: no server, no API routes, no ISR.
// Fresh data comes from the scheduled rebuild in .github/workflows/deploy.yml.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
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
