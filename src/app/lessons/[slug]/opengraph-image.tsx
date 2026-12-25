import { getLesson, lessons } from "@/lessons";
import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og";

export const alt = "Lesson on arman.wtf";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export function generateStaticParams() {
  return lessons.map(({ slug }) => ({ slug }));
}

interface Props {
  params: Promise<{ slug: string }>;
}

export default async function Image({ params }: Props) {
  const entry = getLesson((await params).slug);
  return renderOgImage({
    eyebrow: "Lesson",
    title: entry?.concept.title ?? "Lessons",
    subtitle: entry?.concept.lesson.summary,
  });
}
