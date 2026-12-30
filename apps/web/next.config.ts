import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Produces a standalone build for Docker deployments
  // (copies only the files needed to run into .next/standalone)
  output: "standalone",

  // Turns off Next's image resizer (/_next/image answers 404). Nothing here uses
  // next/image, and it would let anyone hand pictures to the server to decode.
  images: { unoptimized: true },

  // Allow larger request bodies for avatar uploads (5MB)
  experimental: {
    serverActions: {
      bodySizeLimit: "5mb",
    },
  },

  // Prevent browsers from caching the service worker file
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
      // HSTS: browsers use HTTPS only for inkwell.social and its subdomains for
      // a year (same value as the API's Hsts plug). Only for that host: writers'
      // custom domains and self-hosted servers (often localhost) must never get it.
      // Every web subdomain of inkwell.social is served over HTTPS; keep it so.
      {
        source: "/:path*",
        has: [{ type: "host", value: "inkwell.social" }],
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        ],
      },
    ];
  },
};

export default nextConfig;
