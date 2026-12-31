import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets the dev server be used through the gateway hostname, not just localhost
  allowedDevOrigins: ["quickticket.test"],
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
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
