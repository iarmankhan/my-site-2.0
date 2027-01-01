import Image from "next/image";
import Link from "next/link";
import { BackArrow } from "@/components/site/arrow";
import { Mark } from "@/components/site/mark";
import { lessons } from "@/lessons";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Lessons",
  description:
    "Short lessons that run in the page. Watch the code get typed, then change it yourself and see what the browser does.",
  path: "/lessons",
});

export default function LessonsPage() {
  return (
    <>
      <div className="intro">
        <Link className="back" href="/projects">
          <BackArrow />
          All work
        </Link>
        <h1 tabIndex={-1}>Lessons</h1>
        <p className="sum hint">
          One idea each, about half a minute long. They run live in your
          browser, so you can stop one anywhere, edit the code and see what
          happens.
        </p>
      </div>
      <ul className="tiles">
        {lessons.map(({ slug, concept }, i) => (
          <li key={slug}>
            <Link href={`/lessons/${slug}`} className="tile lesson-tile">
              <span className="art">
                <Image
                  src={`/reel/posters/${slug}.jpg`}
                  alt=""
                  width={984}
                  height={concept.stage.height}
                  // The picture without the captions under it.
                  style={{ aspectRatio: `984 / ${concept.lesson.crops[0][3]}` }}
                  sizes="(min-width: 961px) 36vw, (min-width: 720px) 60vw, 100vw"
                  priority={i < 2}
                />
              </span>
              <b>
                <Mark when="current">{concept.title}</Mark>
              </b>
              <small>{concept.lesson.summary}</small>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
