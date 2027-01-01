import Link from "next/link";
import { notFound } from "next/navigation";
import { getEssayBySlug, getEssays } from "@/lib/content";
import { EssayNav } from "@/components/essay/essay-nav";
import { NoteHead } from "@/components/essay/note-head";
import { BackArrow } from "@/components/site/arrow";
import { MDXContent } from "@/components/mdx-content";
import { ReadNext } from "@/components/read-next";
import { JsonLd } from "@/components/json-ld";
import { formatDay } from "@/lib/dates";
import { openPath } from "@/lib/places";
import { absoluteUrl, alternates, siteConfig } from "@/lib/seo";
import type { Metadata } from "next";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const essay = getEssayBySlug(slug);
  if (!essay) return {};

  const title = essay.seoTitle ?? essay.title;
  const description = essay.seoDescription ?? essay.description;
  const url = `/writing/${essay.slug}`;
  return {
    title,
    description,
    alternates: alternates(url),
    openGraph: {
      type: "article",
      title: essay.title,
      description: essay.description,
      url,
      publishedTime: new Date(essay.date).toISOString(),
      authors: [siteConfig.author.name],
    },
    twitter: {
      card: "summary_large_image",
      title: essay.title,
      description: essay.description,
    },
  };
}

export const dynamicParams = false;

export function generateStaticParams() {
  return getEssays().map(({ slug }) => ({ slug }));
}

export default async function EssayPage({ params }: Props) {
  const { slug } = await params;
  const essay = getEssayBySlug(slug);
  if (!essay) notFound();

  const url = absoluteUrl(`/writing/${essay.slug}`);
  const publishedIso = new Date(essay.date).toISOString();
  const headline = essay.seoTitle ?? essay.title;
  const blogPosting = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline,
    alternativeHeadline: headline === essay.title ? undefined : essay.title,
    description: essay.seoDescription ?? essay.description,
    datePublished: publishedIso,
    dateModified: publishedIso,
    image: absoluteUrl(`/writing/${essay.slug}/opengraph-image`),
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    author: {
      "@type": "Person",
      name: siteConfig.author.name,
      url: siteConfig.url,
    },
    publisher: {
      "@type": "Person",
      name: siteConfig.author.name,
      url: siteConfig.url,
    },
  };

  const all = getEssays();
  const next = all[(all.indexOf(essay) + 1) % all.length];

  return (
    <>
      <EssayNav
        key={essay.slug}
        sections={essay.toc.map(({ url, title }) => ({ url, title }))}
      />
      <NoteHead />
      <div className="text">
        <h1 tabIndex={-1} className="long">
          {essay.title}
        </h1>
        <p className="meta">
          <time dateTime={essay.date}>
            {formatDay(essay.date, {
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </time>
          <span>{essay.metadata.readingTime} min read</span>
          {essay.series && <span>{essay.series}</span>}
        </p>
        <article className="prose">
          <MDXContent code={essay.body} />
        </article>
        {next !== essay && (
          <ReadNext
            href={next.permalink}
            title={next.title}
            line={next.description}
          />
        )}
        <Link className="zen-back" href={openPath("writing")}>
          <BackArrow />
          All writing
        </Link>
      </div>
      <JsonLd data={blogPosting} />
    </>
  );
}
