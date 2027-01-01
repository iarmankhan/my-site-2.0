import { NARROW } from "@/lib/breakpoints";

/** What the visitor's device and settings ask for. Read when needed, since all three can change. */
export class Media {
  readonly still = window.matchMedia("(prefers-reduced-motion: reduce)");
  readonly narrow = window.matchMedia(NARROW);
  readonly touch = window.matchMedia("(hover: none)");
}
