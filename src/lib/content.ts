import { essays, notes } from "#velite";
import type { Essay, Note } from "#velite";

export type { Essay, Note };

export type WritingItem =
  | { type: "essay"; data: Essay }
  | { type: "note"; data: Note };

const newestFirst = (a: { date: string }, b: { date: string }) =>
  new Date(b.date).getTime() - new Date(a.date).getTime();

/** Published essays, newest first. */
export function getEssays(): Essay[] {
  return essays.filter((essay) => !essay.draft).sort(newestFirst);
}

export function getAllWriting(): WritingItem[] {
  const items: WritingItem[] = [
    ...getEssays().map((data) => ({ type: "essay" as const, data })),
    ...notes.map((data) => ({ type: "note" as const, data })),
  ];
  return items.sort((a, b) => newestFirst(a.data, b.data));
}

export function getEssayBySlug(slug: string): Essay | undefined {
  return getEssays().find((essay) => essay.slug === slug);
}
