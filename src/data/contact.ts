import { siteConfig } from "@/lib/seo";

const { author } = siteConfig;
const bare = (url: string) => url.replace("https://", "");

/** Ways to reach me, easiest first. */
export const contacts = [
  {
    id: "email",
    name: "Email",
    href: `mailto:${author.email}`,
    text: author.email,
  },
  {
    id: "github",
    name: "GitHub",
    href: author.github,
    text: bare(author.github),
  },
  {
    id: "linkedin",
    name: "LinkedIn",
    href: author.linkedin,
    text: bare(author.linkedin),
  },
  { id: "x", name: "X", href: author.twitterUrl, text: author.twitter },
] as const;

export type ContactId = (typeof contacts)[number]["id"];
