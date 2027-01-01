import type { NextConfig } from "next";
import { build } from "velite";

const isDev = process.argv.indexOf("dev") !== -1;
const isBuild = process.argv.indexOf("build") !== -1;
const canonicalOrigin = "https://arman.wtf";
const alternateHosts = ["armankhan.dev", "www.armankhan.dev", "www.arman.wtf"];

// Self-contained HTML pages in public/, served at clean URLs.
const playground = "/playground/properties-by-hand";
const tinyMe = "/tiny";

const contentSecurityPolicy = (fontSrc: string) =>
  [
    "default-src 'self' vercel.live",
    "script-src 'self' 'unsafe-eval' 'unsafe-inline' va.vercel-scripts.com cdn.vercel-insights.com vercel.live",
    "style-src 'self' 'unsafe-inline'",
    "img-src * blob: data:",
    // The clips on the Work page are fetched first and played from memory.
    "media-src 'self' blob:",
    "connect-src *",
    `font-src ${fontSrc}`,
  ].join("; ");

const nextConfig: NextConfig = {
  reactStrictMode: true,

  async redirects() {
    return [
      ...alternateHosts.map((host) => ({
        source: "/:path*",
        has: [{ type: "host" as const, value: host }],
        destination: `${canonicalOrigin}/:path*`,
        permanent: true,
      })),
      // The deck became the Work page itself. `open` is for phones, which would show its door.
      {
        source: "/projects/deck",
        destination: "/projects?open",
        permanent: true,
      },
    ];
  },

  async rewrites() {
    return [
      { source: tinyMe, destination: `${tinyMe}/index.html` },
      { source: playground, destination: `${playground}/index.html` },
      {
        source: `${playground}/:demo(frost|ruler|pump)`,
        destination: `${playground}/:demo.html`,
      },
    ];
  },

  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: contentSecurityPolicy("'self'"),
          },
          {
            key: "Referrer-Policy",
            value: "origin-when-cross-origin",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-DNS-Prefetch-Control",
            value: "on",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains; preload",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
      // Later entries win. The tiny avatar page embeds its fonts as data: URLs.
      {
        source: `${tinyMe}/:path*`,
        headers: [
          {
            key: "Content-Security-Policy",
            value: contentSecurityPolicy("'self' data:"),
          },
        ],
      },
      // Later entries win. These pages embed their fonts as data: URLs, and
      // the index shows each demo in a same-origin iframe.
      {
        source: `${playground}/:path*`,
        headers: [
          {
            key: "Content-Security-Policy",
            value: contentSecurityPolicy("'self' data:"),
          },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
};

// Next awaits an async config, so the pages never compile before velite has
// written .velite.
export default async function config() {
  if (!process.env.VELITE_STARTED && (isDev || isBuild)) {
    process.env.VELITE_STARTED = "1";
    await build({ watch: isDev, clean: !isDev });
  }
  return nextConfig;
}
