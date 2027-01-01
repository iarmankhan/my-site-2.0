import { isWorkView, rooms, type Place, type Room } from "@/lib/places";
import type { Tiny } from "./tiny";

const isRoom = (name: string): name is Room =>
  (rooms as readonly string[]).includes(name);

/** Lists he follows while you scroll. */
const hasList = (place: Place) =>
  place.page === "gallery" ||
  place.page === "writing" ||
  place.page === "experience";

const closest = (target: EventTarget | null, selector: string) =>
  target instanceof Element ? target.closest<HTMLElement>(selector) : null;

/** Everything on the page he notices. Aborting the signal stops all of it. */
export function listen(tiny: Tiny, signal: AbortSignal) {
  hearYou(tiny, signal);
  feelTouch(tiny, signal);
  followItems(tiny, signal);
  followRoomLinks(tiny, signal);
  followScroll(tiny, signal);

  const { gaze, media } = tiny;
  const passive = { signal, passive: true };
  // A tap counts as well, and he goes on looking at it.
  for (const type of ["pointermove", "pointerdown"] as const)
    window.addEventListener(
      type,
      ({ clientX: x, clientY: y }) => gaze.follow({ x, y }),
      passive,
    );
  document.documentElement.addEventListener(
    "pointerleave",
    // A finger leaves whenever it is lifted.
    ({ pointerType }) => pointerType === "mouse" && gaze.lose(),
    passive,
  );
  window.addEventListener("scroll", () => gaze.wake(), passive);
  media.still.addEventListener("change", () => tiny.motionChanged(), {
    signal,
  });
  window.addEventListener("resize", () => tiny.resized(), passive);

  const reading = window.setInterval(() => {
    const reads = tiny.place.page === "essay" && !document.hidden;
    if (reads && !media.still.matches) gaze.readAlong();
  }, 620);
  signal.addEventListener("abort", () => window.clearInterval(reading));
}

function hearYou(tiny: Tiny, signal: AbortSignal) {
  let last = 0;
  const hear = () => {
    const now = Date.now();
    if (tiny.idle === "no" && now - last <= 500) return;
    last = now;
    tiny.stir();
  };
  for (const type of [
    "pointermove",
    "pointerdown",
    "keydown",
    "scroll",
    "touchmove",
  ])
    window.addEventListener(type, hear, { signal, passive: true });
}

function feelTouch(tiny: Tiny, signal: AbortSignal) {
  tiny.picture.addEventListener(
    "click",
    ({ target }) => {
      const part = closest(target, "[data-act],[data-part],[data-job]");
      if (part) tiny.press(part.dataset);
    },
    { signal },
  );
  tiny.picture.addEventListener(
    "keydown",
    (event) => {
      const part = closest(event.target, "[data-act]");
      if (!part || (event.key !== "Enter" && event.key !== " ")) return;
      event.preventDefault();
      tiny.press(part.dataset);
    },
    { signal },
  );
}

function followItems(tiny: Tiny, signal: AbortSignal) {
  const passive = { signal, passive: true };
  const itemAt = ({ target }: Event) =>
    closest(target, "[data-item]")?.dataset.item;
  // The torch and the close-up decide for themselves which piece is meant.
  const points = () => !isWorkView(tiny.place) || tiny.place.page === "gallery";
  tiny.view.addEventListener(
    "pointerover",
    (event) => {
      if (event.pointerType === "touch") return;
      const id = points() ? itemAt(event) : undefined;
      if (id) tiny.pointSoon(id);
      else tiny.letGo();
    },
    passive,
  );
  tiny.view.addEventListener("pointerleave", () => tiny.letGo(), passive);
  tiny.view.addEventListener(
    "focusin",
    (event) => {
      const id = itemAt(event);
      if (!id || !points()) return;
      tiny.pointSoon();
      tiny.point(id);
    },
    { signal },
  );
}

function followRoomLinks(tiny: Tiny, signal: AbortSignal) {
  const linkAt = (target: EventTarget | null) => closest(target, "a[data-to]");
  const enter = (event: Event) => {
    const to = linkAt(event.target)?.dataset.to;
    if (event instanceof PointerEvent && event.pointerType === "touch") return;
    if (to && isRoom(to)) tiny.peek(to === "home" ? null : to);
  };
  const leave = ({ target, relatedTarget }: PointerEvent | FocusEvent) => {
    if (linkAt(target) && !linkAt(relatedTarget)) tiny.peek(null);
  };
  document.addEventListener("pointerover", enter, { signal, passive: true });
  document.addEventListener("pointerout", leave, { signal, passive: true });
  document.addEventListener("focusin", enter, { signal });
  document.addEventListener("focusout", leave, { signal });
}

function followScroll(tiny: Tiny, signal: AbortSignal) {
  let waiting = false;
  const scrolled = () => {
    waiting = false;
    const distance = document.documentElement.scrollHeight - window.innerHeight;
    const progress = distance > 0 ? Math.min(1, window.scrollY / distance) : 0;
    const { touch, narrow } = tiny.media;
    if (tiny.place.page === "essay") tiny.readTo(progress, distance);
    else if (
      (touch.matches || narrow.matches) &&
      hasList(tiny.place) &&
      distance > 40 &&
      window.scrollY > 8
    ) {
      const id = itemInView(tiny, progress);
      if (id) tiny.point(id);
    }
  };
  window.addEventListener(
    "scroll",
    () => {
      if (!waiting) requestAnimationFrame(scrolled);
      waiting = true;
    },
    { signal, passive: true },
  );
}

/** Without a pointer, the item you have scrolled to is the one you mean. */
function itemInView({ media, view }: Tiny, progress: number) {
  const hanging = document.getElementById("hang");
  const top =
    10 +
    (media.narrow.matches && hanging
      ? hanging.getBoundingClientRect().bottom
      : 0);
  const floor = document.getElementById("floor")?.offsetHeight ?? 0;
  const y = top + (window.innerHeight - floor - 20 - top) * progress;
  let nearest: { id?: string; gap: number } = { gap: Infinity };
  for (const item of view.querySelectorAll<HTMLElement>("[data-item]")) {
    const box = item.getBoundingClientRect();
    const gap = Math.max(box.top - y, y - box.bottom, 0);
    if (gap < nearest.gap) nearest = { id: item.dataset.item, gap };
  }
  return nearest.id;
}
