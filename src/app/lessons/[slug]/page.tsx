import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { BackArrow } from "@/components/site/arrow";
import { ReadNext } from "@/components/read-next";
import { LessonPlayer } from "@/components/lesson/lesson-player";
import { getLesson, lessons } from "@/lessons";
import { withCode } from "@/lessons/with-code";
import { absoluteUrl, alternates, siteConfig } from "@/lib/seo";

interface Props {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return lessons.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const entry = getLesson((await params).slug);
  if (!entry) return {};
  const { title, lesson } = entry.concept;
  const url = `/lessons/${entry.slug}`;
  return {
    title,
    description: lesson.summary,
    alternates: alternates(url),
    openGraph: {
      type: "article",
      title,
      description: lesson.summary,
      url,
      publishedTime: new Date(lesson.date).toISOString(),
      authors: [siteConfig.author.name],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: lesson.summary,
    },
  };
}

export default async function LessonPage({ params }: Props) {
  const entry = getLesson((await params).slug);
  if (!entry) notFound();
  const { slug, concept, support } = entry;
  const { title, file, code, lesson } = concept;
  const url = absoluteUrl(`/lessons/${slug}`);
  const at = lessons.indexOf(entry);
  const next = lessons[(at + 1) % lessons.length];
  const author = {
    "@type": "Person",
    name: siteConfig.author.name,
    url: siteConfig.url,
  };

  return (
    <>
      <div className="intro">
        <Link className="back" href="/lessons">
          <BackArrow />
          All lessons
        </Link>
        <h1 tabIndex={-1} className="long">
          {title}
        </h1>
        <p className="sum">{lesson.summary}</p>
      </div>
      <article
        className="lesson-body"
        // The player gets as wide as it can while Play stays above the floor.
        style={{ "--shape": 984 / concept.stage.height } as CSSProperties}
      >
        <LessonPlayer
          key={slug}
          slug={slug}
          title={title}
          file={file}
          code={code}
          poster={{
            src: `/reel/posters/${slug}.jpg`,
            width: 984,
            height: concept.stage.height,
          }}
          support={support}
          handle={siteConfig.author.twitter}
        />
        <div className="prose">
          {lesson.note && (
            <blockquote>
              <p>{withCode(lesson.note)}</p>
            </blockquote>
          )}
          {lesson.body.map((paragraph) => (
            <p key={paragraph}>{withCode(paragraph)}</p>
          ))}
        </div>
        {next !== entry && (
          <ReadNext
            href={`/lessons/${next.slug}`}
            title={next.concept.title}
            line={next.concept.lesson.summary}
            label="Next lesson"
          />
        )}
      </article>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "LearningResource",
          name: title,
          description: lesson.summary,
          learningResourceType: "Interactive lesson",
          teaches: title,
          inLanguage: "en",
          isAccessibleForFree: true,
          datePublished: lesson.date,
          image: absoluteUrl(`/lessons/${slug}/opengraph-image`),
          url,
          author,
          publisher: author,
        }}
      />
    </>
  );
}
