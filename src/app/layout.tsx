import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { Analytics } from "@vercel/analytics/next";
import { Patterns } from "@/components/site/patterns";
import { Shell } from "@/components/site/shell";
import { library } from "@/lib/library";
import { OPEN_PARAM, roomPaths } from "@/lib/places";
import { siteConfig } from "@/lib/seo";
import { soundScript } from "@/lib/sound/sound";
import { themeScript } from "@/lib/theme";
import "./globals.css";

const onest = localFont({
  src: "../fonts/onest.woff2",
  weight: "100 900",
  variable: "--font-onest",
});
const youngSerif = localFont({
  src: "../fonts/young-serif.woff2",
  weight: "400",
  variable: "--font-young-serif",
  adjustFontFallback: "Times New Roman",
});
/** Only the letters of the handwritten notes. */
const shantellSans = localFont({
  src: "../fonts/shantell-sans.woff2",
  weight: "300 800",
  variable: "--font-shantell-sans",
  preload: false,
});

/** Opens or shuts the room before the first paint, which is how phones lay out the page. See rooms.css. */
const roomScript = `document.documentElement.dataset.room=${JSON.stringify(Object.values(roomPaths))}.includes(location.pathname.replace(/(.)\\/$/,"$1"))&&!new URLSearchParams(location.search).has("${OPEN_PARAM}")?"shut":"open";`;

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // He may reach under the notch.
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: {
    default: siteConfig.title,
    template: `%s · ${siteConfig.name}`,
  },
  description: siteConfig.description,
  metadataBase: new URL(siteConfig.url),
  applicationName: siteConfig.name,
  authors: [{ name: siteConfig.author.name, url: siteConfig.url }],
  creator: siteConfig.author.name,
  publisher: siteConfig.author.name,
  keywords: [
    "Arman Khan",
    "software engineer",
    "web development",
    "mobile development",
    "AI",
    "TypeScript",
    "React",
    "Next.js",
  ],
  openGraph: {
    type: "website",
    locale: siteConfig.locale,
    url: siteConfig.url,
    siteName: siteConfig.name,
    title: siteConfig.title,
    description: siteConfig.description,
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.title,
    description: siteConfig.description,
    creator: siteConfig.author.twitter,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${onest.variable} ${youngSerif.variable} ${shantellSans.variable}`}
    >
      <head>
        {/* The site has its own dark theme. An extension's recolouring turns his hair grey. */}
        <meta name="darkreader-lock" />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){${themeScript}${soundScript}${roomScript}})()`,
          }}
        />
      </head>
      <body>
        <Patterns />
        <Shell library={library}>{children}</Shell>
        <Analytics />
      </body>
    </html>
  );
}
