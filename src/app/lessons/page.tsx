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
    <div className="animate-in">
      <h1 className="font-bold text-3xl tracking-tight">Lessons</h1>
      <p className="mt-2 text-(--color-foreground-muted)">
        One idea each, about half a minute long. They run live in your
        browser, so you can stop one anywhere, edit the code and see what
        happens.
      </p>

      <div className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2">
        {lessons.map(({ slug, concept }, i) => (
          <article key={slug}>
            <Link href={`/lessons/${slug}`} className="group block">
              <div className="flex aspect-3/2 items-center overflow-hidden rounded-xl border border-(--color-border) bg-[#0b0b0c] p-3">
                <Image
                  src={`/reel/posters/${slug}.jpg`}
                  alt=""
                  width={984}
                  height={concept.stage.height}
                  sizes="(min-width: 640px) 300px, calc(100vw - 72px)"
                  className="w-full object-cover object-top"
                  // The picture without the captions under it.
                  style={{ aspectRatio: `984 / ${concept.lesson.crops[0][3]}` }}
                  priority={i < 2}
                />
              </div>
              <h2 className="mt-3 font-medium leading-snug text-balance transition-colors group-hover:text-(--color-accent)">
                {concept.title}
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-(--color-foreground-muted)">
                {concept.lesson.summary}
              </p>
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}
