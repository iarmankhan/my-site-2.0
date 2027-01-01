import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { Mark } from "@/components/site/mark";
import { roomLines } from "@/data/copy";
import { getEssays } from "@/lib/content";
import { alternates, siteConfig } from "@/lib/seo";

export const metadata: Metadata = { alternates: alternates("/") };

const { author } = siteConfig;

const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: author.name,
  url: siteConfig.url,
  email: author.email,
  jobTitle: siteConfig.jobTitle,
  worksFor: {
    "@type": "Organization",
    name: "Somethings",
    url: "https://www.somethings.com/",
  },
  sameAs: [author.twitterUrl, author.github, author.linkedin],
};

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: siteConfig.name,
  url: siteConfig.url,
  description: siteConfig.description,
  author: { "@type": "Person", name: author.name },
};

export default function Home() {
  const [latest] = getEssays();
  return (
    <>
      <h1 tabIndex={-1}>
        <span>Arman</span> <span>Khan</span>
      </h1>
      <p className="door-line phone-only">{roomLines.home}</p>
      <p className="title">
        {siteConfig.jobTitle} at{" "}
        <a href="https://www.somethings.com/" target="_blank" rel="noopener">
          <Mark>Somethings</Mark>
        </a>
      </p>
      <p className="lede">
        I also make odd little things for the web, like a typing test inside a
        giant mouth and a typewriter that sends letters.
      </p>
      <p className="go">
        <Link className="step main" href="/projects" data-to="work">
          See what I’ve made
        </Link>
        <Link className="step" href="/contact" data-to="contact">
          Say hi
        </Link>
      </p>
      <p className="new">
        Latest writing:{" "}
        <Link href={latest.permalink} data-to="writing">
          <Mark>{latest.title}</Mark>
        </Link>
      </p>
      <JsonLd data={personJsonLd} />
      <JsonLd data={websiteJsonLd} />
    </>
  );
}
