import type { NextConfig } from "next";

// Pages read MongoDB on every request (see `dynamic` in app/layout.tsx), so an
// edit in /admin is live on the next page load.
const nextConfig: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["mongoose"],
  outputFileTracingIncludes: { "/share-image": ["./assets/fonts/*.woff"] }, // read while running, so Vercel must ship them
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
