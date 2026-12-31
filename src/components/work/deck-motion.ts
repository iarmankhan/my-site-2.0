import { NARROW } from "@/lib/breakpoints";

const wrap = (i: number, count: number) => ((i % count) + count) % count;
/** Degrees between a card and the front one. The first step is wide, the rest sit close together. */
const bend = (steps: number) => steps * 10.5 + 6.5 * Math.tanh(steps * 1.6);

export interface CardPose {
  transform: string;
  zIndex: number;
  opacity: number;
}

/**
 * Where card `i` is while `at` is in front. The cards are a fan that goes
 * round, so there is always one on both sides. --radius is set in work.css.
 */
export function cardPose(i: number, at: number, count: number): CardPose {
  let steps = wrap(i - at, count);
  if (steps > count / 2) steps -= count;
  const angle = (bend(steps) * Math.PI) / 180;
  const near = Math.max(0, 1 - Math.abs(steps));
  const x = Math.sin(angle).toFixed(4);
  const y = (1 - Math.cos(angle)).toFixed(4);
  return {
    transform: `translate(calc(var(--radius) * ${x}), calc(var(--radius) * ${y} + ${((1 - near) * 14).toFixed(1)}px)) rotate(${bend(steps).toFixed(2)}deg) scale(${(0.84 + 0.16 * near).toFixed(3)})`,
    zIndex: 100 - Math.round(Math.abs(steps) * 8),
    opacity: Math.min(1, Math.max(0, (count / 2 - 0.3 - Math.abs(steps)) * 2)),
  };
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

/** Turns the deck by dragging, scrolling and keys. */
export class DeckMotion {
  private at: number;
  private to: number;
  private front: number;
  private frame = 0;
  private lastFrame = 0;
  private grab: Grab | null = null;
  private draggedAt = -Infinity;
  private wheelTimer?: number;
  private readonly cards: HTMLElement[];
  private readonly listening = new AbortController();

  constructor(private readonly options: Options) {
    this.at = this.to = this.front = options.start;
    this.cards = [...options.deck.querySelectorAll<HTMLElement>(".card")];
    this.listen(this.listening.signal);
  }

  destroy() {
    this.listening.abort();
    cancelAnimationFrame(this.frame);
    window.clearTimeout(this.wheelTimer);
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

  private deal(to: number) {
    this.to = to;
    if (this.options.still()) return this.rest();
    // Already moving, so it follows.
    if (this.frame) return;
    this.lastFrame = 0;
    this.frame = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number) => {
    const dt = this.lastFrame
      ? Math.min(0.05, (now - this.lastFrame) / 1000)
      : 0.016;
    this.lastFrame = now;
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
      const { transform, zIndex, opacity } = cardPose(i, this.at, this.count);
      card.style.transform = transform;
      card.style.zIndex = String(zIndex);
      card.style.opacity = String(opacity);
    });
    const front = wrap(Math.round(this.at), this.count);
    if (front === this.front) return;
    this.front = front;
    this.options.onFront(front);
  }

  private listen(signal: AbortSignal) {
    const { deck, area } = this.options;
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
