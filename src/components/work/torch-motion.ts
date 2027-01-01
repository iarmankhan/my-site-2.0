import { aimTorch } from "@/character/torch";
import type { Arm } from "@/character/arms";
import type { Point } from "@/character/live/eyes";

/** How long you have to leave the torch alone before it wanders, and how long it then stays on a picture. */
const IDLE_MS = 3000;
const STAY_MS = 4600;
/** How eagerly the light goes somewhere, per second: after you, and by itself. */
const QUICK = 17;
const SLOW = 2.7;
/** Your pointer pulls the light this far off the middle of a picture, so that the picture stays in it. */
const PULL = 0.5;
/** In widths of a picture: the furthest it is pulled, and how near the light has to be for the clip to run. */
const FURTHEST = 0.34;
const NEAR = 0.45;
/** He walks to his spot first. */
const WALK_MS = 640;
/** His drawing: see viewBox in stage.tsx. */
const DRAWING = { left: 30, bottom: 372, width: 380, height: 456 };

/** Goes where it is told without overshooting, and starts softly. */
class Glide {
  x = 0;
  private v = 0;

  step(to: number, speed: number, dt: number) {
    // Exact, so a slow frame cannot make it fly off.
    const gap = this.x - to;
    const push = (this.v + speed * gap) * dt;
    const left = Math.exp(-speed * dt);
    this.x = to + (gap + push) * left;
    this.v = (this.v - speed * push) * left;
  }
  set(x: number) {
    this.x = x;
    this.v = 0;
  }
  restsAt(to: number) {
    return Math.abs(this.x - to) < 0.2 && Math.abs(this.v) < 3;
  }
}

interface Grab {
  pointer: number;
  x: number;
  y: number;
  /** Where the wall was. */
  from: number;
  touch: boolean;
  moved: boolean;
}

interface Options {
  room: HTMLElement;
  stage: HTMLElement;
  start: number;
  /** The torch is on already: you come from a picture or the gallery. */
  burning: boolean;
  still: () => boolean;
  /** The light goes to another picture, because of you or by itself. */
  onFocus: (i: number, byYou: boolean) => void;
  /** The picture the light is on, and nothing while it is between two. */
  onLit: (i: number | null) => void;
  onSwitch: () => void;
  /** He should point there. */
  onAim: (i: number, at: Point, arm: Arm) => void;
}

/**
 * Moves the light over the wall, and the wall under the light where it is too
 * narrow to show all of it. Every frame only changes transforms: the light is a
 * round window with its own copy of the wall, which moves the other way.
 */
export class TorchMotion {
  private readonly x = new Glide();
  private readonly y = new Glide();
  /** How far the wall is shifted. 0 where all of it fits. */
  private readonly pan = new Glide();
  private focus: number;
  private pointer?: Point;
  private speed = QUICK;
  private on = false;
  private lit: number | null = null;

  private spots: Point[] = [];
  private size = 0;
  private radius = 0;
  private middle = 0;
  /** The wall is a strip that moves, as on a phone. */
  private strip = false;
  private drawing = { x: 0, y: 0, scale: 1 };

  private frame = 0;
  private lastFrame = 0;
  private grab: Grab | null = null;
  private draggedAt = -Infinity;
  private byTouch = false;
  private mayWander = false;
  private idleTimer?: number;
  private switchTimer?: number;

  private readonly walls: HTMLElement[];
  private readonly items: HTMLElement[];
  private readonly lens: HTMLElement;
  private readonly beam: HTMLElement;
  private readonly watcher: ResizeObserver;
  private readonly listening = new AbortController();

  constructor(private readonly options: Options) {
    const { room, stage } = options;
    this.focus = options.start;
    this.walls = [...room.querySelectorAll<HTMLElement>(".wall")];
    this.items = [...this.walls[0].querySelectorAll<HTMLElement>("li")];
    this.lens = room.querySelector<HTMLElement>(".lens")!;
    this.beam = room.querySelector<HTMLElement>(".beam")!;
    this.measure();
    if (options.burning) this.light();
    this.listen(this.listening.signal);
    this.watcher = new ResizeObserver(() => this.measure());
    this.watcher.observe(room);
    this.watcher.observe(stage);
  }

  destroy() {
    this.listening.abort();
    this.watcher.disconnect();
    cancelAnimationFrame(this.frame);
    window.clearTimeout(this.idleTimer);
    window.clearTimeout(this.switchTimer);
  }

  /* Where everything is. */

  private measure() {
    const { room, stage } = this.options;
    const width = room.clientWidth;
    // A phone's room with the door shut.
    if (!width) return this.darken();
    const wall = getComputedStyle(this.walls[0]);
    this.strip = wall.getPropertyValue("--strip").trim() === "1";
    this.middle = width * (Number(wall.getPropertyValue("--middle")) || 0.5);
    this.spots = this.items.map((item) => ({
      x: item.offsetLeft + item.offsetWidth / 2,
      y: item.offsetTop + item.offsetHeight / 2,
    }));
    this.size = this.items[0].offsetWidth;
    this.radius = this.lens.offsetWidth / 2;

    // Offsets, because he may still be walking there.
    const box = room.getBoundingClientRect();
    const fixed = getComputedStyle(stage).position === "fixed";
    const left = stage.offsetLeft - (fixed ? 0 : window.scrollX) - box.left;
    const top = stage.offsetTop - (fixed ? 0 : window.scrollY) - box.top;
    const scale = Math.min(
      stage.offsetWidth / DRAWING.width,
      stage.offsetHeight / DRAWING.height,
    );
    this.drawing = {
      x:
        left +
        (stage.offsetWidth - DRAWING.width * scale) / 2 -
        DRAWING.left * scale,
      y: top + stage.offsetHeight - DRAWING.bottom * scale,
      scale,
    };
    const goal = this.goal;
    this.x.set(goal.x);
    this.y.set(goal.y);
    this.pan.set(goal.pan);
    this.draw();
    if (!this.on) this.switchSoon();
    this.touch();
  }

  /* On and off. */

  private switchSoon() {
    window.clearTimeout(this.switchTimer);
    this.switchTimer = window.setTimeout(
      () => {
        if (!this.options.room.clientWidth) return;
        this.light();
        // The page has stopped moving in.
        this.measure();
        this.options.onSwitch();
      },
      this.options.still() ? 0 : WALK_MS,
    );
  }

  private light() {
    this.on = true;
    this.options.room.dataset.on = "";
    this.notice();
  }

  private darken() {
    this.on = false;
    delete this.options.room.dataset.on;
    window.clearTimeout(this.switchTimer);
    window.clearTimeout(this.idleTimer);
    this.setLit(null);
  }

  /* What it is on. */

  get at() {
    return this.focus;
  }
  /** The end of a drag is not a click. */
  get justDragged() {
    return performance.now() - this.draggedAt < 60;
  }
  /** Pointing already lights a picture, so a click opens it. A finger and a strip light it first. */
  get pointing() {
    return !this.byTouch && !this.strip;
  }

  /** Puts the light on a picture. */
  show(i: number) {
    this.pointer = undefined;
    this.turnTo(i, true);
    this.go(QUICK * (this.strip ? 0.6 : 0.75));
  }

  step(by: number) {
    const count = this.items.length;
    this.show((this.focus + by + count) % count);
  }

  /** The nearest picture above or below. False if there is none. */
  climb(way: -1 | 1) {
    if (this.strip) return false;
    const from = this.spots[this.focus];
    const gaps = this.spots.map(({ x, y }) =>
      (y - from.y) * way > this.size / 3
        ? Math.hypot(x - from.x, (y - from.y) * 2)
        : Infinity,
    );
    const nearest = Math.min(...gaps);
    if (nearest === Infinity) return false;
    this.show(gaps.indexOf(nearest));
    return true;
  }

  allowWander(allowed: boolean) {
    this.mayWander = allowed;
    this.touch();
  }

  private turnTo(i: number, byYou: boolean) {
    if (i === this.focus) return;
    this.focus = i;
    this.options.onFocus(i, byYou);
  }

  private nearest({ x, y }: Point) {
    const gaps = this.spots.map((spot) => Math.hypot(spot.x - x, spot.y - y));
    return gaps.indexOf(Math.min(...gaps));
  }

  private get goal() {
    const spot = this.spots[this.focus];
    if (this.strip) {
      const pan = this.grab?.moved ? this.pan.x : this.middle - spot.x;
      return { x: this.middle, y: spot.y, pan };
    }
    if (!this.pointer) return { ...spot, pan: 0 };
    const x = (this.pointer.x - spot.x) * PULL;
    const y = (this.pointer.y - spot.y) * PULL;
    const far = Math.hypot(x, y) / (this.size * FURTHEST);
    const less = far > 1 ? 1 / far : 1;
    return { x: spot.x + x * less, y: spot.y + y * less, pan: 0 };
  }

  /* Motion. */

  private go(speed: number) {
    this.speed = speed;
    if (!this.spots.length) return;
    if (this.options.still()) {
      const { x, y, pan } = this.goal;
      this.x.set(x);
      this.y.set(y);
      this.pan.set(pan);
      return this.draw();
    }
    if (this.frame) return;
    this.lastFrame = 0;
    this.frame = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number) => {
    const dt = this.lastFrame
      ? Math.min(0.05, (now - this.lastFrame) / 1000)
      : 1 / 60;
    this.lastFrame = now;
    const { x, y, pan } = this.goal;
    this.x.step(x, this.speed, dt);
    this.y.step(y, this.speed, dt);
    this.pan.step(pan, this.speed, dt);
    this.draw();
    const rests =
      this.x.restsAt(x) && this.y.restsAt(y) && this.pan.restsAt(pan);
    this.frame = rests ? 0 : requestAnimationFrame(this.tick);
  };

  private draw() {
    const { radius, drawing } = this;
    const x = this.x.x;
    const y = this.y.x;
    const pan = this.pan.x;
    const move = (left: number, top: number) =>
      `translate3d(${left.toFixed(2)}px,${top.toFixed(2)}px,0)`;
    const [dark, bright] = this.walls;
    dark.style.transform = move(pan, 0);
    this.lens.style.transform = move(x - radius, y - radius);
    bright.style.transform = move(pan + radius - x, radius - y);

    const { arm, glass } = aimTorch({
      x: (x - drawing.x) / drawing.scale,
      y: (y - drawing.y) / drawing.scale,
    });
    const from = {
      x: drawing.x + glass.x * drawing.scale,
      y: drawing.y + glass.y * drawing.scale,
    };
    // The beam touches the circle of light on both sides.
    const away = Math.hypot(x - from.x, y - from.y);
    const sine = Math.min(1, radius / (away || 1));
    const length = away * (1 - sine * sine);
    const angle = Math.atan2(y - from.y, x - from.x);
    this.beam.style.transform = `${move(from.x, from.y - radius)} rotate(${angle.toFixed(4)}rad) scale(${(length / 100).toFixed(4)},${Math.sqrt(1 - sine * sine).toFixed(4)})`;

    const box = this.options.room.getBoundingClientRect();
    this.options.onAim(this.focus, { x: box.left + x, y: box.top + y }, arm);
    this.notice();
  }

  private notice() {
    const spot = this.spots[this.focus];
    if (!this.on || !spot) return;
    const gap = Math.hypot(spot.x + this.pan.x - this.x.x, spot.y - this.y.x);
    this.setLit(gap < this.size * NEAR ? this.focus : null);
  }

  private setLit(i: number | null) {
    if (i === this.lit) return;
    this.lit = i;
    this.options.onLit(i);
  }

  /* By itself. */

  /** You did something, so it waits until you are done. */
  private touch() {
    window.clearTimeout(this.idleTimer);
    this.idleTimer = window.setTimeout(() => this.wander(), IDLE_MS);
  }

  /** You point at a picture, or the keyboard is on one or on him. */
  private get attended() {
    return (
      // After a tap a picture stays :hover.
      (!this.byTouch && this.walls[0].querySelector(".frame:hover") !== null) ||
      document.querySelector(":is(.room, #stage) :focus-visible") !== null
    );
  }

  private wander() {
    const ready =
      this.mayWander &&
      this.on &&
      !this.grab &&
      !document.hidden &&
      !this.options.still() &&
      !this.attended;
    if (ready) {
      this.pointer = undefined;
      this.turnTo((this.focus + 1) % this.items.length, false);
      this.go(SLOW);
    }
    this.idleTimer = window.setTimeout(() => this.wander(), STAY_MS);
  }

  /* You. */

  private pointAt(event: PointerEvent) {
    const box = this.options.room.getBoundingClientRect();
    this.pointer = { x: event.clientX - box.left, y: event.clientY - box.top };
    // The lit picture is larger and covers its neighbours.
    const item =
      event.target instanceof Element ? event.target.closest("li") : null;
    const over = item ? this.items.indexOf(item) : -1;
    this.turnTo(over < 0 ? this.nearest(this.pointer) : over, true);
    this.go(QUICK);
  }

  private listen(signal: AbortSignal) {
    const { room } = this.options;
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
    // His eyes are on a spot of the screen, and that moves with the page.
    window.addEventListener("scroll", () => this.spots.length && this.draw(), {
      signal,
      passive: true,
    });

    let last = "";
    room.addEventListener(
      "pointermove",
      (event) => {
        // The wall also moves under a pointer that lies still. That is not you.
        const spot = `${event.clientX} ${event.clientY}`;
        const moved = spot !== last;
        last = spot;
        if (!moved || event.pointerType === "touch") return;
        this.touch();
        if (!this.strip) this.pointAt(event);
      },
      { signal },
    );
    room.addEventListener(
      "pointerleave",
      ({ pointerType }) => {
        if (pointerType === "touch" || !this.pointer) return;
        this.pointer = undefined;
        this.go(QUICK / 2);
      },
      { signal },
    );
    room.addEventListener(
      "pointerdown",
      (event) => {
        if (!event.isPrimary || event.button) return;
        this.grab = {
          pointer: event.pointerId,
          x: event.clientX,
          y: event.clientY,
          from: this.pan.x,
          touch: event.pointerType === "touch",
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
  }

  private drag(event: PointerEvent) {
    const { grab } = this;
    if (!grab || event.pointerId !== grab.pointer) return;
    // A mouse moves the light without being pressed.
    if (!grab.touch && !this.strip) return;
    const dx = event.clientX - grab.x;
    if (!grab.moved) {
      const far = this.strip
        ? Math.abs(dx)
        : Math.hypot(dx, event.clientY - grab.y);
      if (far < 7) return;
      grab.moved = true;
      this.options.room.setPointerCapture(event.pointerId);
    }
    this.touch();
    if (!this.strip) return this.pointAt(event);
    const [first, final] = [this.spots[0], this.spots[this.spots.length - 1]];
    const pan = grab.from + dx * 1.15;
    const end = this.size * 0.2;
    this.pan.set(
      Math.min(
        this.middle - first.x + end,
        Math.max(this.middle - final.x - end, pan),
      ),
    );
    const y = this.spots[this.focus].y;
    this.turnTo(this.nearest({ x: this.middle - this.pan.x, y }), true);
    this.go(QUICK);
  }

  private drop(event: PointerEvent) {
    const { grab } = this;
    if (!grab || event.pointerId !== grab.pointer) return;
    this.grab = null;
    if (!grab.moved) return;
    this.draggedAt = performance.now();
    this.pointer = undefined;
    // A short flick is enough for the next picture.
    const dx = event.clientX - grab.x;
    const start = this.nearest({
      x: this.middle - grab.from,
      y: this.spots[this.focus].y,
    });
    const next = start - Math.sign(dx);
    if (
      this.strip &&
      this.focus === start &&
      event.type === "pointerup" &&
      Math.abs(dx) > 28 &&
      this.items[next]
    )
      this.turnTo(next, true);
    this.go(QUICK * 0.6);
  }
}
