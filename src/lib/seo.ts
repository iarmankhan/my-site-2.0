import type { Metadata } from "next";

/**
 * Central SEO / site-identity config.
 *
 * Single source of truth for the canonical origin, author identity, and social
 * handles so metadata, sitemap, RSS, and structured data stay in sync.
 */

export const siteConfig = {
  name: "Arman Khan",
  url: "https://arman.wtf",
  title:
    "Arman Khan | Founding principal engineer who makes odd little things for the web",
  description:
    "Arman Khan is the founding principal engineer at Somethings. He also makes odd little things for the web.",
  jobTitle: "Founding principal engineer",
  locale: "en_US",
  author: {
    name: "Arman Khan",
    email: "work.armankhan@gmail.com",
    twitter: "@codingwitharman",
    github: "https://github.com/iarmankhan",
    linkedin: "https://linkedin.com/in/iarmankhan",
    twitterUrl: "https://x.com/codingwitharman",
  },
} as const;

/** Resolve a site-relative path to an absolute canonical URL. */
export function absoluteUrl(path = ""): string {
  return new URL(path, siteConfig.url).toString();
}

/** The address search engines should use, and the feed. */
export const alternates = (path: string): Metadata["alternates"] => ({
  canonical: path,
  types: {
    "application/rss+xml": [
      { url: "/feed.xml", title: `${siteConfig.name} — Writing` },
    ],
  },
});

interface PageMetadata {
  title: string;
  description: string;
  path: string;
}

/** Drawn by app/opengraph-image.tsx. */
const shareImage = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: siteConfig.name,
};

/** Metadata of a page without a share image of its own. It gets the one from the home page. */
export function pageMetadata({
  title,
  description,
  path,
}: PageMetadata): Metadata {
  return {
    title,
    description,
    alternates: alternates(path),
    openGraph: {
      type: "website",
      siteName: siteConfig.name,
      locale: siteConfig.locale,
      url: path,
      title,
      description,
      images: [shareImage],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      creator: siteConfig.author.twitter,
      images: [shareImage],
    },
  };
}
