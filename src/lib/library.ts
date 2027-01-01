import { lessons } from "@/lessons";
import { getEssays } from "./content";
import type { Library } from "./places";

/** The addresses the content adds to the site. On the server only: it loads every essay and lesson. */
export const library: Library = {
  essays: getEssays().map(({ slug }) => slug),
  lessons: lessons.map(({ slug }) => slug),
};
