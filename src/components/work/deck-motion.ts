import { NARROW } from "@/lib/breakpoints";

/** How long you have to leave the deck alone before it turns by itself. */
const IDLE_MS = 3000;
/** Cards per second as one passes the front, and how much faster it goes between two. */
const LINGER = 0.035;
const GLIDE = 0.75;
/** Seconds until it is up to speed. */
const EASE_IN = 1.4;

const wrap = (i: number, count: number) => ((i % count) + count) % count;
/** Degrees between a card and the front one. The first step is wide, the rest sit close together. */
const bend = (steps: number) => steps * 10.5 + 8 * Math.tanh(steps * 3);
/** 0 before `from`, 1 after `to`, and soft at both ends. */
const ramp = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

export interface CardPose {
  transform: string;
  zIndex: number;
  filter: string;
  opacity: number;
  pointerEvents?: "none";
}

/**
 * Where card `i` is while `at` is in front. The cards are a fan that goes
 * round, so there is always one on both sides. --radius is set in work.css.
 * Far cards go out of focus and sink into the paper (`fog`), so the ends of the
 * fan are never seen. The front card and its neighbours stay sharp.
 */
export function cardPose(
  i: number,
  at: number,
  count: number,
): { card: CardPose; fog: number } {
  let steps = wrap(i - at, count);
  if (steps > count / 2) steps -= count;
  const angle = (bend(steps) * Math.PI) / 180;
  const far = Math.abs(steps);
  const near = Math.max(0, 1 - far) ** 2;
  const end = count / 2 - 1;
  // In half pixels, so that a slow turn rarely has to blur anything again.
  const blur = Math.round(ramp(1.5, end, far) * 28) / 2;
  const x = Math.sin(angle).toFixed(4);
  const y = (1 - Math.cos(angle)).toFixed(4);
  const card: CardPose = {
    transform: `translate(calc(var(--radius) * ${x}), calc(var(--radius) * ${y} + ${((1 - near) * 14).toFixed(1)}px)) rotate(${bend(steps).toFixed(2)}deg) scale(${(0.84 + 0.16 * near).toFixed(3)})`,
    zIndex: 100 - Math.round(far * 8),
    filter: blur ? `blur(${blur}px)` : "none",
    opacity: Number((1 - ramp(end - 1.2, end - 0.1, far)).toFixed(3)),
    pointerEvents: far > end - 0.3 ? "none" : undefined,
  };
  return { card, fog: Number(ramp(2, end - 0.2, far).toFixed(3)) };
}

interface Grab {
  pointer: number;
  x: number;
  from: number;
  /** Pixels per millisecond, smoothed. */
  speed: number;
  time: number;
  last: number;
  moved: boolean;
}

interface Options {
  deck: HTMLElement;
  /** Scrolling anywhere in here turns the deck. */
  area: HTMLElement;
  start: number;
  still: () => boolean;
  /** Another card is in front. */
  onFront: (i: number) => void;
  /** The deck has come to rest. */
  onRest: (i: number) => void;
}

/** Turns the deck by dragging, scrolling and keys, and by itself when you do nothing. */
export class DeckMotion {
  private at: number;
  private to: number;
  private front: number;
  private frame = 0;
  private lastFrame = 0;
  private grab: Grab | null = null;
  private draggedAt = -Infinity;
  private wheelTimer?: number;
  /** Turning by itself, and for how many seconds. */
  private drifting = false;
  private driftTime = 0;
  private mayDrift = false;
  private onScreen = false;
  private idleTimer?: number;
  private byTouch = false;
  private readonly watcher: IntersectionObserver;
  private readonly fogs: HTMLElement[];
  private readonly cards: HTMLElement[];
  private readonly listening = new AbortController();

  constructor(private readonly options: Options) {
    this.at = this.to = this.front = options.start;
    this.cards = [...options.deck.querySelectorAll<HTMLElement>(".card")];
    this.fogs = [...options.deck.querySelectorAll<HTMLElement>(".fog")];
    this.listen(this.listening.signal);
    this.watcher = new IntersectionObserver(([entry]) => {
      this.onScreen = entry.isIntersecting;
      this.touch();
    });
    this.watcher.observe(options.deck);
  }

  destroy() {
    this.listening.abort();
    cancelAnimationFrame(this.frame);
    window.clearTimeout(this.wheelTimer);
    window.clearTimeout(this.idleTimer);
    this.watcher.disconnect();
  }

  private get count() {
    return this.cards.length;
  }
  /** The card that is in front, or will be. */
  get goal() {
    return wrap(Math.round(this.to), this.count);
  }
  /** The end of a drag is not a click. */
  get justDragged() {
    return performance.now() - this.draggedAt < 60;
  }

  step(by: number) {
    this.deal(Math.round(this.to) + by);
    return this.goal;
  }

  /** The short way round to a card. */
  bring(i: number) {
    let steps = wrap(i - this.to, this.count);
    if (steps > this.count / 2) steps -= this.count;
    this.deal(Math.round(this.to) + Math.round(steps));
  }

  /** Whether it may turn by itself. If not, the nearest card comes to the front. */
  allowDrift(allowed: boolean) {
    this.mayDrift = allowed;
    if (this.drifting && !allowed) this.deal(Math.round(this.at));
    else this.touch();
  }

  /** You did something: it stops where it is, and waits until you are done. */
  private touch() {
    if (this.drifting) {
      this.drifting = false;
      cancelAnimationFrame(this.frame);
      this.frame = 0;
      this.to = this.at;
      this.options.onRest(this.front);
    }
    window.clearTimeout(this.idleTimer);
    this.idleTimer = window.setTimeout(() => this.drift(), IDLE_MS);
  }

  /** You point at a card, or the keyboard is on one or on him. Leaving calls `touch`. */
  private get attended() {
    const { deck } = this.options;
    return (
      // After a tap a card stays :hover.
      (!this.byTouch && deck.querySelector(".card:hover") !== null) ||
      document.querySelector(":is(.deck, #stage) :focus-visible") !== null
    );
  }

  private drift() {
    const busy = this.grab || this.frame || this.attended;
    if (!this.mayDrift || !this.onScreen || document.hidden || busy) return;
    this.drifting = true;
    this.lastFrame = this.driftTime = 0;
    this.frame = requestAnimationFrame(this.glide);
  }

  /** Lingers on each card and glides to the next, without ever standing still. */
  private readonly glide = (now: number) => {
    const dt = this.sinceLastFrame(now);
    this.driftTime += dt;
    const between = Math.sin(Math.PI * this.at) ** 2;
    const speed = (LINGER + GLIDE * between) * ramp(0, EASE_IN, this.driftTime);
    this.at = this.to = wrap(this.at + speed * dt, this.count);
    this.draw();
    // Close enough to the front to start its clip.
    if (between < 0.25) this.options.onRest(this.front);
    this.frame = requestAnimationFrame(this.glide);
  };

  private sinceLastFrame(now: number) {
    const dt = this.lastFrame
      ? Math.min(0.05, (now - this.lastFrame) / 1000)
      : 0.016;
    this.lastFrame = now;
    return dt;
  }

  private deal(to: number) {
    this.touch();
    this.to = to;
    if (this.options.still()) return this.rest();
    // Already moving, so it follows.
    if (this.frame) return;
    this.lastFrame = 0;
    this.frame = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number) => {
    const dt = this.sinceLastFrame(now);
    this.at += (this.to - this.at) * (1 - Math.exp(-dt * 11));
    if (Math.abs(this.to - this.at) < 0.002 && !this.grab) return this.rest();
    this.draw();
    this.frame = requestAnimationFrame(this.tick);
  };

  private rest() {
    this.frame = 0;
    this.at = this.to = wrap(this.to, this.count);
    this.draw();
    this.options.onRest(this.front);
  }

  private draw() {
    this.cards.forEach((card, i) => {
      const { card: pose, fog } = cardPose(i, this.at, this.count);
      card.style.transform = pose.transform;
      card.style.zIndex = String(pose.zIndex);
      card.style.filter = pose.filter;
      card.style.opacity = String(pose.opacity);
      card.style.pointerEvents = pose.pointerEvents ?? "";
      this.fogs[i].style.opacity = String(fog);
    });
    const front = wrap(Math.round(this.at), this.count);
    if (front === this.front) return;
    this.front = front;
    this.options.onFront(front);
  }

  private listen(signal: AbortSignal) {
    const { deck, area } = this.options;
    const touch = () => this.touch();
    for (const type of ["pointerdown", "pointermove"] as const)
      window.addEventListener(
        type,
        ({ pointerType }) => {
          this.byTouch = pointerType === "touch";
        },
        { signal, capture: true },
      );
    for (const type of ["pointerdown", "pointerup", "pointercancel"] as const)
      window.addEventListener(type, touch, { signal, capture: true });
    for (const type of ["keydown", "focusin", "focusout"] as const)
      document.addEventListener(type, touch, { signal });
    document.addEventListener("visibilitychange", touch, { signal });
    const isCard = (target: EventTarget | null) =>
      target instanceof Element && target.closest(".card") !== null;
    let pointer = "";
    deck.addEventListener(
      "pointermove",
      (event) => {
        // Cards also pass under a pointer that lies still. That is not you.
        const spot = `${event.clientX} ${event.clientY}`;
        const moved = spot !== pointer;
        pointer = spot;
        if (moved && event.pointerType !== "touch" && isCard(event.target))
          this.touch();
      },
      { signal },
    );
    deck.addEventListener(
      "pointerout",
      () => {
        if (!this.drifting) this.touch();
      },
      { signal },
    );
    deck.addEventListener(
      "pointerdown",
      (event) => {
        if (!event.isPrimary || event.button) return;
        this.grab = {
          pointer: event.pointerId,
          x: event.clientX,
          from: this.at,
          speed: 0,
          time: performance.now(),
          last: event.clientX,
          moved: false,
        };
      },
      { signal },
    );
    window.addEventListener("pointermove", (event) => this.drag(event), {
      signal,
    });
    for (const type of ["pointerup", "pointercancel"] as const)
      window.addEventListener(type, (event) => this.drop(event), { signal });
    area.addEventListener(
      "wheel",
      (event) => {
        this.touch();
        if (window.matchMedia(NARROW).matches || event.ctrlKey) return;
        event.preventDefault();
        const { deltaX, deltaY, deltaMode } = event;
        const delta = Math.abs(deltaX) > Math.abs(deltaY) ? deltaX : deltaY;
        this.deal(this.to + (delta * (deltaMode ? 18 : 1)) / 260);
        window.clearTimeout(this.wheelTimer);
        this.wheelTimer = window.setTimeout(
          () => this.deal(Math.round(this.to)),
          130,
        );
      },
      { signal, passive: false },
    );
  }

  private drag({ pointerId, clientX }: PointerEvent) {
    const { grab } = this;
    if (!grab || pointerId !== grab.pointer) return;
    const { deck } = this.options;
    const moved = clientX - grab.x;
    const now = performance.now();
    if (!grab.moved) {
      if (Math.abs(moved) < 7) return;
      grab.moved = true;
      deck.classList.add("held");
      deck.setPointerCapture(pointerId);
    }
    grab.speed =
      0.7 * grab.speed +
      (0.3 * (clientX - grab.last)) / Math.max(1, now - grab.time);
    grab.last = clientX;
    grab.time = now;
    const perCard = window.matchMedia(NARROW).matches
      ? window.innerWidth * 0.4
      : 240;
    this.deal(grab.from - moved / perCard);
  }

  private drop({ pointerId }: PointerEvent) {
    const { grab } = this;
    if (!grab || pointerId !== grab.pointer) return;
    this.grab = null;
    this.options.deck.classList.remove("held");
    if (!grab.moved) return;
    this.draggedAt = performance.now();
    // Let go while moving and it flies on, three cards at most.
    const fling = this.draggedAt - grab.time < 80 ? grab.speed * 1.1 : 0;
    this.deal(Math.round(this.to - Math.max(-3, Math.min(3, fling))));
  }
}
