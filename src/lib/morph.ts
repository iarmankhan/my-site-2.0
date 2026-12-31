import { flushSync } from "react-dom";
import type { Place } from "./places";

const REDUCED = "(prefers-reduced-motion: reduce)";

/**
 * Changes the page inside a view transition in which the pieces of work travel
 * to their new spots: all of them between the gallery and the deck, only the
 * one you look at to and from its close-up. Returns a function that drops the
 * change if it has not happened yet.
 */
export function morph(from: Place, to: Place, change: () => void) {
  const { startViewTransition } = document;
  if (
    !startViewTransition ||
    document.hidden ||
    window.matchMedia(REDUCED).matches
  ) {
    change();
    return undefined;
  }
  const single =
    from.page === "look"
      ? from.piece
      : to.page === "look"
        ? to.piece
        : undefined;
  let state: "waiting" | "done" | "dropped" = "waiting";

  nameParts(true, single);
  const transition = document.startViewTransition(() => {
    nameParts(false);
    if (state === "dropped") return;
    state = "done";
    flushSync(change);
    nameParts(true, single);
  });
  const clean = () => nameParts(false);
  transition.finished.then(clean, clean);
  // A skipped transition still makes the change, so there is nothing to report.
  transition.ready.catch(() => {});

  return () => {
    if (state === "waiting") state = "dropped";
  };
}

function nameParts(on: boolean, single?: string) {
  const name = (part: HTMLElement | null, value: string) => {
    if (part) part.style.viewTransitionName = on ? value : "";
  };
  for (const art of document.querySelectorAll<HTMLElement>("[data-art]")) {
    const slug = art.dataset.art!;
    if (on && single && slug !== single) continue;
    name(art.closest<HTMLElement>(".card") ?? art, `art-${slug}`);
  }
  name(document.getElementById("stage"), "him");
  name(document.getElementById("floor"), "ground");
}
