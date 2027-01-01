import { flushSync } from "react-dom";
import type { Place } from "./places";

const REDUCED = "(prefers-reduced-motion: reduce)";

/**
 * Changes the page inside a view transition in which the pieces of work travel
 * to their new spots: all of them between the gallery and the wall, only
 * the one you look at to and from its close-up. From the wall its light widens
 * until it fills the page, and on the way back it closes again. Returns a function that drops the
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
  const opens = from.page === "torch" && to.page === "look";
  const closes = from.page === "look" && to.page === "torch";
  const root = document.documentElement;
  if (opens || closes) root.dataset.torch = opens ? "opens" : "closes";
  const before = opens ? lightOnWall() : undefined;
  const transition = document.startViewTransition(() => {
    nameParts(false);
    if (state === "dropped") return;
    state = "done";
    flushSync(change);
    nameParts(true, single);
  });
  const clean = () => {
    nameParts(false);
    delete root.dataset.torch;
  };
  transition.finished.then(clean, clean);
  transition.ready.then(
    () => {
      const light = before ?? (closes ? lightOnWall() : undefined);
      if (light) widen(light, opens);
    },
    // A skipped transition still makes the change, so there is nothing to report.
    () => {},
  );

  return () => {
    if (state === "waiting") state = "dropped";
  };
}

interface Light {
  x: number;
  y: number;
  radius: number;
}

function lightOnWall(): Light | undefined {
  const box = document.querySelector(".lens")?.getBoundingClientRect();
  if (!box?.width) return undefined;
  const radius = box.width / 2;
  return { x: box.left + radius, y: box.top + radius, radius };
}

/** The page you open, or the one you leave, seen through the light of the torch. */
function widen({ x, y, radius }: Light, opens: boolean) {
  const far = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  );
  const circle = (r: number) => `circle(${r}px at ${x}px ${y}px)`;
  const clipPath = [circle(radius), circle(far)];
  document.documentElement.animate(
    { clipPath: opens ? clipPath : clipPath.reverse() },
    {
      duration: 520,
      easing: opens ? "cubic-bezier(.5,0,.3,1)" : "cubic-bezier(.3,.6,.3,1)",
      fill: "both",
      pseudoElement: `::view-transition-${opens ? "new" : "old"}(root)`,
    },
  );
}

/** On the wall of the torch every piece is there twice, and again further on. This is one that you see. */
const isSeen = (art: HTMLElement) => {
  const room = art.closest(".room");
  if (!room) return true;
  const wall = room.getBoundingClientRect();
  const box = art.getBoundingClientRect();
  if (
    box.right < wall.left ||
    box.left > wall.right ||
    box.bottom < wall.top ||
    box.top > wall.bottom
  )
    return false;
  const isLit = art.closest("[data-lit]") !== null;
  return isLit === (art.closest(".lens") !== null);
};

function nameParts(on: boolean, single?: string) {
  const name = (part: HTMLElement | null, value: string) => {
    if (part) part.style.viewTransitionName = on ? value : "";
  };
  // A name can be given only once, and the lit one comes first.
  const named = new Set<string>();
  const arts = [
    ...document.querySelectorAll<HTMLElement>(".lens [data-lit] [data-art]"),
    ...document.querySelectorAll<HTMLElement>("[data-art]"),
  ];
  for (const art of arts) {
    const slug = art.dataset.art!;
    if (on) {
      if ((single && slug !== single) || named.has(slug) || !isSeen(art))
        continue;
      named.add(slug);
    }
    name(art, `art-${slug}`);
  }
  name(document.getElementById("stage"), "him");
  name(document.getElementById("floor"), "ground");
}
