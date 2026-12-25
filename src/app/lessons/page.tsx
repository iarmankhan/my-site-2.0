import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { lessons } from "@/lessons";

const description =
  "Short lessons that run in the page. Watch the code get typed, then change it yourself and see what the browser does.";

export const metadata: Metadata = {
  title: "Lessons",
  description,
  alternates: { canonical: "/lessons" },
  openGraph: { type: "website", url: "/lessons", title: "Lessons", description },
};

export default function LessonsPage() {
  return (
    <div className="interior-page">
      <header className="interior-header">
        <h1 className="page-title">Lessons</h1>
        <p className="page-intro">
          One idea each, about half a minute long. They run live in your
          browser, so you can stop one anywhere, edit the code and see what
          happens.
        </p>
      </header>
      <div className="entry-list">
        {lessons.map(({ slug, concept }, i) => (
          <article key={slug}>
            <Link href={`/lessons/${slug}`} className="work-entry lesson-entry">
              <div>
                <h2 className="entry-title">
                  {concept.title}{"\u00a0"}<span className="entry-arrow">↗</span>
                </h2>
                <p className="entry-description">{concept.lesson.summary}</p>
              </div>
              <div className="lesson-entry-picture">
                <Image
                  src={`/reel/posters/${slug}.jpg`}
                  alt=""
                  width={984}
                  height={concept.stage.height}
                  sizes="(min-width: 761px) 220px, 104px"
                  // The picture without the captions under it.
                  style={{ aspectRatio: `984 / ${concept.lesson.crops[0][3]}` }}
                  priority={i < 4}
                />
              </div>
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}
