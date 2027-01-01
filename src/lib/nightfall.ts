import { flushSync } from "react-dom";

const REDUCED = "(prefers-reduced-motion: reduce)";
const SPREAD_MS = 680;
/** Corners of the blob. */
const POINTS = 220;
/** Width of the brush along its edge, in pixels. */
const BRUSH = 9;

interface Pull {
  /** Where the light spreads from. */
  x: number;
  y: number;
  /** What you pull on. */
  knob: HTMLElement;
  change: () => void;
}

/** Counts up, so that an older switch does not tidy up after a newer one. */
let run = 0;

/**
 * Switches the light. You tug the cord, and the other theme spreads from it like
 * a blot of paint with a wet orange edge. Without view transitions the colors
 * fade instead, and with reduced motion they just change.
 */
export function nightfall({ x, y, knob, change }: Pull) {
  const root = document.documentElement;
  const mine = ++run;
  const tidy = () => {
    if (mine === run) delete root.dataset.light;
  };
  if (window.matchMedia(REDUCED).matches) {
    change();
    return;
  }

  knob.getAnimations().forEach((animation) => animation.cancel());
  knob.animate(
    [0, 13, -5, 2.5, 0].map((down, i) => ({
      transform: `translateY(${down}px)`,
      offset: [0, 0.2, 0.5, 0.76, 1][i],
      easing: i === 0 ? "cubic-bezier(.2,.8,.4,1)" : "ease-in-out",
    })),
    620,
  );

  if (!document.startViewTransition || document.hidden) {
    root.dataset.light = "fading";
    change();
    window.setTimeout(tidy, 400);
    return;
  }

  root.dataset.light = "spreading";
  // Starting one while another still runs ends the other, so you can pull as often as you like.
  const transition = document.startViewTransition(() => flushSync(change));
  transition.ready.then(
    () => spread(x, y),
    // Skipped. The change is made all the same.
    () => {},
  );
  transition.finished.then(tidy, tidy);
  passClicksOn(transition);
}

/** Only the latest switch passes clicks on. */
let passing: AbortController | undefined;

/**
 * While the page is a picture of itself, browsers say that every click is on the
 * root. So a click ends the show and then goes to what you clicked.
 */
function passClicksOn(transition: ViewTransition) {
  const root = document.documentElement;
  passing?.abort();
  const listening = (passing = new AbortController());
  const { signal } = listening;
  const done = transition.finished.catch(() => {});
  let pressed = false;
  window.addEventListener(
    "pointerdown",
    ({ target }) => {
      if (target !== root) return;
      pressed = true;
      transition.skipTransition();
    },
    { signal, capture: true },
  );
  window.addEventListener(
    "click",
    (event) => {
      if (event.target !== root || !pressed || !event.isTrusted) return;
      pressed = false;
      const { clientX, clientY, detail } = event;
      void done.then(() => {
        const target = document.elementFromPoint(clientX, clientY);
        target?.dispatchEvent(
          new MouseEvent("click", {
            bubbles: true,
            cancelable: true,
            clientX,
            clientY,
            detail,
          }),
        );
      });
    },
    { signal, capture: true },
  );
  // The click comes a little after the press that ended it.
  void done.then(() => window.setTimeout(() => listening.abort(), 500));
}

/** The new page inside a growing blob, and a hole in the old one that is a brush wider. Between them shows the paint. */
function spread(x: number, y: number) {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const far = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
  const animate = (layer: "old" | "new", frames: string[]) =>
    document.documentElement.animate(
      { clipPath: frames },
      {
        duration: SPREAD_MS,
        easing: "cubic-bezier(.45,.05,.4,1)",
        fill: "both",
        pseudoElement: `::view-transition-${layer}(root)`,
      },
    );
  const steps = [0, 0.3, 0.65, 1.12];
  const blobs = (extra: number) =>
    steps.map((step, i) => blob(x, y, step * far + (i ? extra : 0), i));
  animate(
    "new",
    blobs(0).map((points) => `polygon(${points})`),
  );
  const page = `0 0,${width}px 0,${width}px ${height}px,0 ${height}px,0 0`;
  animate(
    "old",
    blobs(BRUSH).map(
      (points) =>
        `polygon(evenodd,${page},${points},${points.slice(0, points.indexOf(","))},0 0)`,
    ),
  );
}

/** A circle drawn by hand. Its bumps drift as it grows. */
function blob(x: number, y: number, radius: number, step: number) {
  return Array.from({ length: POINTS }, (_, i) => {
    const turn = (i / POINTS) * 2 * Math.PI;
    const wobble =
      1 +
      0.035 * Math.sin(turn * 5 + step * 1.7) +
      0.022 * Math.sin(turn * 11 - step * 2.3) +
      0.01 * Math.sin(turn * 23 + step);
    const r = radius * wobble;
    return `${(x + r * Math.cos(turn)).toFixed(1)}px ${(y + r * Math.sin(turn)).toFixed(1)}px`;
  }).join(",");
}
