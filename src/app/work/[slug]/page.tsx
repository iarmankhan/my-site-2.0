import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import { BackArrow } from "@/components/site/arrow";
import { Mark } from "@/components/site/mark";
import { caseStudies, getCaseStudy } from "@/data/case-studies";
import { pageMetadata } from "@/lib/seo";

interface Props {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return caseStudies.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const study = getCaseStudy((await params).slug);
  if (!study) return {};
  return pageMetadata({
    title: study.name,
    description: study.line,
    path: `/work/${study.slug}`,
  });
}

export default async function StoryPage({ params }: Props) {
  const study = getCaseStudy((await params).slug);
  if (!study) notFound();
  const next =
    caseStudies[(caseStudies.indexOf(study) + 1) % caseStudies.length];

  return (
    <>
      <Link className="back" href="/projects">
        <BackArrow />
        All work
      </Link>
      <h1 tabIndex={-1} className="long">
        {study.name}
      </h1>
      <p className="lede">{study.line}</p>
      <div className="prose">
        {study.story.map(({ heading, paragraphs }) => (
          <Fragment key={heading}>
            <h2>{heading}</h2>
            {paragraphs.map((text) => (
              <p key={text}>{text}</p>
            ))}
          </Fragment>
        ))}
      </div>
      <p className="onward">
        <Link href={`/work/${next.slug}`}>
          <Mark>Next: {next.name}</Mark>
        </Link>
      </p>
    </>
  );
}
