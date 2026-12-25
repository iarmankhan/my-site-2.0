import { LESSONS } from "./reel/all.js";
import type { Concept, Support } from "./types";

export interface LessonEntry {
  slug: string;
  concept: Concept;
  support: Support;
}

/** Every lesson, newest first. For the server: it holds all of them, a page loads its own through reel/load.js. */
export const lessons: LessonEntry[] = Object.entries(LESSONS)
  .map(([slug, { concept, support }]) => ({
    slug,
    concept: concept as unknown as Concept,
    support: support as Support,
  }))
  .sort((a, b) => b.concept.lesson.date.localeCompare(a.concept.lesson.date) || a.concept.title.localeCompare(b.concept.title));

export function getLesson(slug: string): LessonEntry | undefined {
  return lessons.find((lesson) => lesson.slug === slug);
}
