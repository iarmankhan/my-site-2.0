import { aimTorch } from "@/character/torch";
import type { Arm } from "@/character/arms";
import type { Point } from "@/character/live/eyes";
import {
  cellAt,
  cellsIn,
  copyNear,
  hook,
  isSame,
  pieceIn,
  type Cell,
} from "./wall";

/** How long the wall waits for you after you did something, and after you put the light on a picture. */
const IDLE_MS = 2600;
const LOOK_MS = 6500;
/** A mouse that has not moved for this long belongs to somebody who is doing something else. */
const PARKED_MS = 12000;
/** How long the light stays on a picture by itself. */
const STAY_MS = 5600;
/** How fast the wall drifts, in widths of a picture per second. */
const DRIFT = 0.07;
/** How soon the wall gets up to that speed, and how soon it is still, per second. */
const START = 0.9;
const STOP = 3.4;
/** How eagerly the light goes somewhere, per second: after you, and by itself. */
const QUICK = 17;
const SLOW = 2.7;
/** And the wall: to a picture, and under your wheel. */
const MOVE = 7.5;
const ROLL = 24;
/** The fastest you can throw the wall, in pixels per second. */
const THROW = 2600;
/** Your pointer pulls the light this far off the middle of a picture, so that the picture stays in it. */
const PULL = 0.5;
/** In widths of a picture: the furthest it is pulled, and how near the light has to be for the clip to run. */
const FURTHEST = 0.34;
const NEAR = 0.45;
/** On a strip the light goes along with a picture for this part of the way. */
const ALONG = 0.6;
/** The light does not go back to a picture within this many. */
const MEMORY = 8;
/** He walks to his spot first. */
/** The narrowest picture worth lighting, in px. */
const SMALLEST = 40;
const WALK_MS = 640;
/** His drawing: see viewBox in stage.tsx. */
const DRAWING = { left: 30, bottom: 372, width: 380, height: 456 };

/** Goes where it is told without overshooting, and starts softly. */
class Glide {
  x = 0;
  v = 0;

  step(to: number, speed: number, dt: number) {
    // Exact, so a slow frame cannot make it fly off.
    const gap = this.x - to;
    const push = (this.v + speed * gap) * dt;
    const left = Math.exp(-speed * dt);
    this.x = to + (gap + push) * left;
    this.v = (this.v - speed * push) * left;
  }
  /** Goes nowhere in particular, at a speed that it gets to by and by. */
  coast(cruise: number, grip: number, dt: number) {
    this.v += (cruise - this.v) * (1 - Math.exp(-grip * dt));
    this.x += this.v * dt;
  }
  set(x: number) {
    this.x = x;
    this.v = 0;
  }
  restsAt(to: number) {
    return Math.abs(this.x - to) < 0.2 && Math.abs(this.v) < 3;
  }
}

interface Box {
  left: number;
  top: number;
  right: number;
}

interface Grab {
  pointer: number;
  x: number;
  y: number;
  /** Where the wall was, and what was lit. */
  from: Point;
  lit: Cell;
  touch: boolean;
  moved: boolean;
  /** The last few moments, for how fast you let go. */
  trail: { x: number; y: number; time: number }[];
}

/** What you were looking at, and how far the wall had moved, in widths of a picture. */
export interface WallView {
  cell: Cell;
  pan?: Point;
}

interface Options {
  room: HTMLElement;
  stage: HTMLElement;
  view: WallView;
  /** The torch is on already: you come from a picture or the gallery. */
  burning: boolean;
  still: () => boolean;
  /** The pictures that are in view or nearly. */
  onCells: (cells: Cell[]) => void;
  /** The light goes to another picture, because of you or by itself. */
  onFocus: (cell: Cell, byYou: boolean) => void;
  /** Whether the light is on that picture, or still on its way. */
  onLit: (lit: boolean) => void;
  onSwitch: () => void;
  /** He should point there. */
  onAim: (piece: number, at: Point, arm: Arm) => void;
}

/**
 * Moves the wall, which has no end, and the light over it. The wall drifts until you
 * point at something, and the light goes along with a picture. Every frame only
 * changes transforms: the light is a round window with its own copy of the wall,
 * which moves the other way.
 */
export class TorchMotion {
  private readonly x = new Glide();
  private readonly y = new Glide();
  private readonly panX = new Glide();
  private readonly panY = new Glide();
  /** Where the wall has to go. Without it the wall coasts. */
  private panTo: Point | null = null;
  private focus: Cell;
  private pointer?: Point;
  private hovering = false;
  private byKeys = false;
  private speed = QUICK;
  private pace = MOVE;
  private on = false;
  private lit = false;

  /** How wide a picture is. 0 until the room is measured. */
  private size = 0;
  private width = 0;
  private height = 0;
  private radius = 0;
  /** Where the first picture hangs when the wall has not moved. */
  private home: Point = { x: 0, y: 0 };
  /** One row that moves sideways, as on a phone. */
  private strip = false;
  /** What stands in front of the wall: he and the words. */
  private inFront: Box[] = [];
  private corner: Point = { x: 0, y: 0 };
  private drawing = { x: 0, y: 0, scale: 1 };

  private shown = "";
  private recent: number[] = [];
  private frame = 0;
  private lastFrame = 0;
  private touchedAt = -Infinity;
  private quietUntil = 0;
  private hopAt = 0;
  private grab: Grab | null = null;
  private draggedAt = -Infinity;
  private byTouch = false;
  private rolling = false;
  private mayDrift = false;
  private idleTimer?: number;
  private rollTimer?: number;
  private switchTimer?: number;

  private readonly dark: HTMLElement;
  private readonly bright: HTMLElement;
  private readonly squares: HTMLElement;
  private readonly lens: HTMLElement;
  private readonly beam: HTMLElement;
  private readonly caption: HTMLElement;
  private readonly watcher: ResizeObserver;
  private readonly listening = new AbortController();

  constructor(private readonly options: Options) {
    const { room, stage } = options;
    const find = (part: string) => room.querySelector<HTMLElement>(part)!;
    this.focus = options.view.cell;
    this.dark = find(".expanse .wall");
    this.bright = find(".lens .wall");
    this.squares = find(".squares");
    this.lens = find(".lens");
    this.beam = find(".beam");
    this.caption = find(".caption");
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
    window.clearTimeout(this.rollTimer);
    window.clearTimeout(this.switchTimer);
  }

  /** For when you come back. */
  get view(): WallView {
    const { focus: cell, size } = this;
    if (!size) return { cell };
    return { cell, pan: { x: this.panX.x / size, y: this.panY.x / size } };
  }

  /* Where everything is. */

  private measure() {
    const { room, stage } = this.options;
    this.width = room.clientWidth;
    this.height = room.clientHeight;
    // A phone's room with the door shut.
    if (!this.width) return this.darken();
    const before = this.view.pan ?? this.options.view.pan;
    const style = getComputedStyle(this.dark);
    const strip = style.getPropertyValue("--strip").trim() === "1";
    // A window squeezed almost flat leaves the pictures no size, and the wall
    // would then need endlessly many of them.
    const size = this.dark.offsetWidth;
    if (size < SMALLEST) return this.darken();
    this.size = size;
    this.home = { x: this.dark.offsetLeft, y: this.dark.offsetTop };
    this.radius = this.lens.offsetWidth / 2;
    if (strip && this.focus.row)
      this.turnTo({ col: pieceIn(this.focus), row: 0 }, false);
    const changed = strip !== this.strip;
    this.strip = strip;

    // Offsets, because he may still be walking there.
    const box = room.getBoundingClientRect();
    this.corner = { x: box.left, y: box.top };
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
    const { caption } = this;
    this.inFront = [
      { left, top, right: left + stage.offsetWidth },
      {
        left: caption.offsetLeft,
        top: caption.offsetTop,
        right: caption.offsetLeft + caption.offsetWidth,
      },
    ];

    const spot = this.spotOf(this.focus);
    const pan =
      before && !changed
        ? { x: before.x * this.size, y: before.y * this.size }
        : { x: this.home.x - spot.x, y: this.home.y - spot.y };
    this.panTo = null;
    this.panX.set(pan.x);
    this.panY.set(strip ? 0 : pan.y);
    const better = this.panFor(this.focus);
    this.panX.set(better.x);
    this.panY.set(better.y);
    const goal = this.goal;
    this.x.set(goal.x);
    this.y.set(goal.y);
    this.draw();
    if (!this.on) this.switchSoon();
    this.touch();
  }

  /** Where a picture is when the wall has not moved. */
  private spotOf(cell: Cell): Point {
    const { x, y } = hook(cell);
    return { x: this.home.x + x * this.size, y: this.home.y + y * this.size };
  }
  /** Where it is now. */
  private placeOf(cell: Cell): Point {
    const { x, y } = this.spotOf(cell);
    return { x: x + this.panX.x, y: y + this.panY.x };
  }
  /** The other way around: a spot in the room, in widths of a picture on the wall. */
  private onWall(x: number, y: number): [number, number] {
    return [
      (x - this.home.x - this.panX.x) / this.size,
      (y - this.home.y - this.panY.x) / this.size,
    ];
  }

  /** How much of a picture has to be free: all of it and its name, or only enough to stay on it. */
  private isFree({ x, y }: Point, part = 1) {
    const half = this.size * 0.52 * part;
    const up = this.size * 0.44 * part;
    const down = this.size * 0.56 * part;
    return (
      x >= half &&
      x <= this.width - half &&
      y >= up &&
      y <= this.height - down &&
      !this.inFront.some(
        ({ left, top, right }) =>
          x + half > left && x - half < right && y + down > top,
      )
    );
  }

  /** Where the wall goes to show a picture. It moves as little as it can. */
  private panFor(cell: Cell): Point {
    const spot = this.spotOf(cell);
    if (this.strip) return { x: this.home.x - spot.x, y: 0 };
    const now = { x: this.panX.x, y: this.panY.x };
    const at = { x: spot.x + now.x, y: spot.y + now.y };
    if (this.isFree(at)) return now;
    const { size } = this;
    const inside = {
      x: Math.min(this.width - size * 0.6, Math.max(size * 0.6, at.x)),
      y: Math.min(this.height - size * 0.64, Math.max(size * 0.52, at.y)),
    };
    const ways = [
      inside,
      ...this.inFront.flatMap(({ top, right }) => [
        { x: inside.x, y: Math.min(inside.y, top - size * 0.6) },
        { x: Math.max(inside.x, right + size * 0.56), y: inside.y },
      ]),
    ].filter((way) => this.isFree(way));
    const far = (way: Point) => Math.hypot(way.x - at.x, way.y - at.y);
    const to = ways.length
      ? ways.reduce((a, b) => (far(b) < far(a) ? b : a))
      : this.home;
    return { x: to.x - spot.x, y: to.y - spot.y };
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
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.setLit(false);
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

  /** Puts the light on a picture, and brings it into view. */
  show(cell: Cell) {
    this.pointer = undefined;
    this.turnTo(cell, true);
    const to = this.panFor(cell);
    this.panTo = to.x === this.panX.x && to.y === this.panY.x ? null : to;
    this.rolling = false;
    this.pace = MOVE;
    this.touch(LOOK_MS);
    this.go(this.strip ? QUICK * 0.6 : QUICK * 0.75);
  }

  /** The nearest copy of a piece. */
  showPiece(piece: number) {
    if (!this.size) return;
    const near = pieceIn(this.focus) === piece;
    const [x, y] = this.onWall(this.width / 2, this.height * 0.4);
    this.show(near ? this.focus : copyNear(piece, x, y, this.strip));
  }

  /** To the picture next to it. False if there is none, above and below a strip. */
  step(across: number, down: number) {
    if (this.strip && down) return false;
    const { col, row } = this.focus;
    if (!down) this.show({ col: col + across, row });
    else {
      const { x } = hook(this.focus);
      // The rows do not line up.
      const { y } = hook({ col, row: row + down });
      const next = cellAt(x, y, false);
      this.show({ col: next.col, row: row + down });
    }
    return true;
  }

  allowDrift(allowed: boolean) {
    this.mayDrift = allowed;
    this.go(this.speed);
  }

  private turnTo(cell: Cell, byYou: boolean) {
    this.hopAt = performance.now() + STAY_MS;
    if (isSame(cell, this.focus)) return;
    this.focus = cell;
    this.recent = [pieceIn(cell), ...this.recent].slice(0, MEMORY);
    this.options.onFocus(cell, byYou);
  }

  /** The picture under a spot. The lit one is larger and covers its neighbours. */
  private under({ x, y }: Point) {
    const lit = this.placeOf(this.focus);
    const covers =
      Math.abs(lit.x - x) < this.size * 0.58 &&
      Math.abs(lit.y - y) < this.size * 0.435;
    return covers ? this.focus : cellAt(...this.onWall(x, y), this.strip);
  }

  private get goal() {
    const spot = this.placeOf(this.focus);
    if (this.strip) {
      const x = this.home.x + (spot.x - this.home.x) * ALONG;
      return { x, y: spot.y };
    }
    if (!this.pointer) return spot;
    const x = (this.pointer.x - spot.x) * PULL;
    const y = (this.pointer.y - spot.y) * PULL;
    const far = Math.hypot(x, y) / (this.size * FURTHEST);
    const less = far > 1 ? 1 / far : 1;
    return { x: spot.x + x * less, y: spot.y + y * less };
  }

  /* Motion. */

  private go(speed: number) {
    this.speed = speed;
    if (!this.size || !this.width) return;
    if (this.options.still()) {
      if (this.panTo) {
        this.panX.set(this.panTo.x);
        this.panY.set(this.panTo.y);
        this.panTo = null;
      }
      this.choose(performance.now(), false);
      const { x, y } = this.goal;
      this.x.set(x);
      this.y.set(y);
      return this.draw();
    }
    if (this.frame) return;
    this.lastFrame = 0;
    this.frame = requestAnimationFrame(this.tick);
  }

  private readonly tick = () => {
    const now = performance.now();
    const dt = this.lastFrame
      ? Math.min(0.1, (now - this.lastFrame) / 1000)
      : 1 / 60;
    this.lastFrame = now;
    const drifts = this.drifts(now);
    this.moveWall(now, dt, drifts);
    this.choose(now, drifts);
    const { x, y } = this.goal;
    this.x.step(x, this.speed, dt);
    this.y.step(y, this.speed, dt);
    this.draw();
    const rests =
      !drifts &&
      !this.panTo &&
      Math.hypot(this.panX.v, this.panY.v) < 1 &&
      this.x.restsAt(x) &&
      this.y.restsAt(y);
    this.frame = rests ? 0 : requestAnimationFrame(this.tick);
  };

  private moveWall(now: number, dt: number, drifts: boolean) {
    const { panX, panY, panTo } = this;
    if (this.grab?.moved) return;
    if (panTo) {
      panX.step(panTo.x, this.pace, dt);
      panY.step(panTo.y, this.pace, dt);
      if (panX.restsAt(panTo.x) && panY.restsAt(panTo.y)) this.panTo = null;
      return;
    }
    // It wanders a little up and down on its way.
    const speed = drifts ? this.size * DRIFT : 0;
    const rise = this.strip ? 0 : speed * 0.45 * Math.sin(now / 19000);
    const grip = drifts && Math.abs(panX.v) < 60 ? START : STOP;
    panX.coast(-speed, grip, dt);
    panY.coast(rise, grip, dt);
  }

  /** What the light is on, when the wall has moved. */
  private choose(now: number, drifts: boolean) {
    const moves = this.grab?.moved || this.rolling;
    if (this.strip) {
      // It was told where to go.
      if (this.panTo && !moves) return;
      const { x } = this.placeOf(this.focus);
      // A little past half way, so that it does not go back and forth.
      if (Math.abs(x - this.home.x) < this.size * 0.63) return;
      this.turnTo(cellAt(...this.onWall(this.home.x, 0), true), !!moves);
      if (!moves) this.speed = SLOW;
      return;
    }
    if (this.pointer) {
      if (!this.grab?.moved) this.turnTo(this.under(this.pointer), false);
      return;
    }
    if (this.panTo && !this.rolling) return;
    const lost = !this.isFree(this.placeOf(this.focus), 0.6);
    if (lost || (drifts && now > this.hopAt)) {
      this.hop();
      this.speed = SLOW;
    }
  }

  /** To a picture nearby that the light has not been on for a while, and that stays in view. */
  private hop() {
    const from = this.placeOf(this.focus);
    const ahead = (this.size * DRIFT * STAY_MS) / 1000;
    const near = cellsIn(
      ...this.onWall(0, 0),
      ...this.onWall(this.width, this.height),
      false,
    )
      .filter((cell) => !isSame(cell, this.focus))
      .map((cell) => {
        const at = this.placeOf(cell);
        return {
          cell,
          free: this.isFree(at) && this.isFree({ x: at.x - ahead, y: at.y }),
          known: this.recent.includes(pieceIn(cell)),
          gap: Math.hypot(at.x - from.x, at.y - from.y),
        };
      })
      .filter(({ free }) => free)
      .sort((a, b) => Number(a.known) - Number(b.known) || a.gap - b.gap);
    // In a small room there may be nowhere to go.
    if (near.length) this.turnTo(near[0].cell, false);
    else this.hopAt = performance.now() + 1000;
  }

  private draw() {
    const { radius, drawing, size } = this;
    const x = this.x.x;
    const y = this.y.x;
    const panX = this.panX.x;
    const panY = this.panY.x;
    const move = (left: number, top: number) =>
      `translate3d(${left.toFixed(2)}px,${top.toFixed(2)}px,0)`;
    this.dark.style.transform = move(panX, panY);
    this.lens.style.transform = move(x - radius, y - radius);
    this.bright.style.transform = move(panX + radius - x, panY + radius - y);
    // The lines on the blueprint are 60px apart: see blueprint.css.
    this.squares.style.transform = move(panX % 60, panY % 60);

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

    const { corner } = this;
    this.options.onAim(
      pieceIn(this.focus),
      { x: corner.x + x, y: corner.y + y },
      arm,
    );
    this.notice();

    // Hung a little before they come into view.
    const over = size * 0.95;
    const cells = cellsIn(
      ...this.onWall(-over, -over),
      ...this.onWall(this.width + over, this.height + over),
      this.strip,
    );
    const first = cells[0];
    const final = cells[cells.length - 1];
    const shown = `${cells.length} ${first.col} ${first.row} ${final.col} ${final.row}`;
    if (shown === this.shown) return;
    this.shown = shown;
    this.options.onCells(cells);
  }

  private notice() {
    if (!this.on || !this.size) return;
    const { x, y } = this.placeOf(this.focus);
    const gap = Math.hypot(x - this.x.x, y - this.y.x);
    this.setLit(gap < this.size * NEAR);
  }

  private setLit(lit: boolean) {
    if (lit === this.lit) return;
    this.lit = lit;
    this.options.onLit(lit);
  }

  /* By itself. */

  /** You did something, so the wall is yours for a while. */
  private touch(wait = IDLE_MS) {
    const now = performance.now();
    this.touchedAt = now;
    this.quietUntil = Math.max(this.quietUntil, now + wait);
    this.wakeLater();
  }

  /** The frames stop when nothing moves, so somebody has to start them again. */
  private wakeLater() {
    window.clearTimeout(this.idleTimer);
    const until = Math.max(
      this.quietUntil,
      this.hovering ? this.touchedAt + PARKED_MS : 0,
    );
    this.idleTimer = window.setTimeout(
      () => this.go(this.speed),
      until - performance.now() + 30,
    );
  }

  private drifts(now: number) {
    const parked = now - this.touchedAt > PARKED_MS;
    const ready =
      this.mayDrift &&
      this.on &&
      !this.grab &&
      !this.byKeys &&
      now > this.quietUntil &&
      (!this.hovering || parked);
    if (ready) this.pointer = undefined;
    return ready;
  }

  /* You. */

  private spotIn(event: MouseEvent): Point {
    return {
      x: event.clientX - this.corner.x,
      y: event.clientY - this.corner.y,
    };
  }

  private pointAt(event: MouseEvent, byYou: boolean) {
    this.pointer = this.spotIn(event);
    this.turnTo(this.under(this.pointer), byYou);
    this.go(QUICK);
  }

  private listen(signal: AbortSignal) {
    const { room } = this.options;
    for (const type of ["pointerdown", "pointermove"] as const)
      window.addEventListener(
        type,
        ({ pointerType }) => {
          this.byTouch = pointerType === "touch";
        },
        { signal, capture: true },
      );
    /** The keyboard is on a picture or on him, so nothing moves away from it. */
    const keys = () => {
      this.byKeys =
        document.querySelector(":is(.room, #stage) :focus-visible") !== null;
      this.touch();
    };
    for (const type of ["keydown", "focusin", "focusout"] as const)
      // After the focus has moved.
      document.addEventListener(type, () => queueMicrotask(keys), { signal });
    window.addEventListener(
      "scroll",
      () => {
        if (!this.size || !this.width) return;
        const { left, top } = room.getBoundingClientRect();
        this.corner = { x: left, y: top };
        // His eyes are on a spot of the screen, and that moves with the page.
        this.draw();
      },
      { signal, passive: true },
    );

    let last = "";
    room.addEventListener(
      "pointermove",
      (event) => {
        // The wall also moves under a pointer that lies still. That is not you.
        const spot = `${event.clientX} ${event.clientY}`;
        const moved = spot !== last;
        last = spot;
        if (!moved || event.pointerType === "touch") return;
        this.hovering = true;
        this.touch();
        if (this.strip || this.grab?.moved || this.isOnWords(event)) return;
        // The light leaves the keyboard's picture, so the keyboard lets go of
        // it too. Otherwise Enter would open one that is not lit.
        const focused = document.activeElement;
        if (focused instanceof HTMLElement && focused.closest(".room .sr-only"))
          focused.blur();
        // Where you point now matters more than where the wall was going.
        if (!this.rolling) this.panTo = null;
        this.pointAt(event, true);
      },
      { signal },
    );
    room.addEventListener(
      "pointerleave",
      ({ pointerType }) => {
        if (pointerType === "touch") return;
        this.hovering = false;
        this.touch();
        if (!this.pointer) return;
        this.pointer = undefined;
        this.go(QUICK / 2);
      },
      { signal },
    );
    room.addEventListener("wheel", (event) => this.roll(event), {
      signal,
      passive: false,
    });
    room.addEventListener(
      "pointerdown",
      (event) => {
        if (!event.isPrimary || event.button) return;
        // The keyboard is not on a picture any more.
        const { activeElement } = document;
        if (
          activeElement instanceof HTMLElement &&
          room.contains(activeElement)
        )
          activeElement.blur();
        this.touch();
        // You stop it with a finger.
        if (this.panTo || Math.hypot(this.panX.v, this.panY.v) > 60)
          this.panTo = null;
        this.panX.v = this.panY.v = 0;
        this.grab = {
          pointer: event.pointerId,
          x: event.clientX,
          y: event.clientY,
          from: { x: this.panX.x, y: this.panY.x },
          lit: this.focus,
          touch: event.pointerType === "touch",
          moved: false,
          trail: [],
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

  private isOnWords({ target }: Event) {
    return target instanceof Node && this.caption.contains(target);
  }

  private drag(event: PointerEvent) {
    const { grab } = this;
    if (!grab || event.pointerId !== grab.pointer) return;
    const dx = event.clientX - grab.x;
    const dy = event.clientY - grab.y;
    if (!grab.moved) {
      if ((this.strip ? Math.abs(dx) : Math.hypot(dx, dy)) < 7) return;
      grab.moved = true;
      // From here, so that it does not jump.
      grab.x = event.clientX;
      grab.y = event.clientY;
      this.options.room.setPointerCapture(event.pointerId);
      this.options.room.dataset.grabbed = "";
      this.panTo = null;
      return;
    }
    this.touch();
    grab.trail.push({ x: dx, y: dy, time: event.timeStamp });
    while (event.timeStamp - grab.trail[0].time > 90) grab.trail.shift();
    this.panX.set(grab.from.x + dx);
    if (!this.strip) {
      this.panY.set(grab.from.y + dy);
      this.pointAt(event, true);
    }
    this.go(QUICK);
  }

  private drop(event: PointerEvent) {
    const { grab } = this;
    if (!grab || event.pointerId !== grab.pointer) return;
    this.grab = null;
    if (!grab.moved) return this.go(this.speed);
    delete this.options.room.dataset.grabbed;
    this.draggedAt = performance.now();
    this.touch();
    // Only if you were still moving when you let go.
    const trail = grab.trail.filter(({ time }) => event.timeStamp - time < 90);
    const first = trail[0];
    const final = trail[trail.length - 1];
    const ms = first ? event.timeStamp - first.time : 0;
    const speed = (from: number, to: number) =>
      ms > 8 ? Math.min(THROW, Math.max(-THROW, ((to - from) / ms) * 1000)) : 0;
    const vx = speed(first?.x, final?.x);
    const vy = speed(first?.y, final?.y);
    if (this.strip) return this.settle(vx, event.clientX - grab.x, grab.lit);
    if (grab.touch) this.pointer = undefined;
    if (!this.options.still()) {
      this.panX.v = vx;
      this.panY.v = vy;
    }
    this.go(QUICK * 0.6);
  }

  /** A strip always stops with a picture in the middle. A short swipe is enough for the next one. */
  private settle(speed: number, swiped = 0, from?: Cell) {
    const [x] = this.onWall(this.home.x - speed * 0.16, 0);
    let to = cellAt(x, 0, true);
    if (from && isSame(to, from) && Math.abs(swiped) > 28)
      to = { col: to.col - Math.sign(swiped), row: 0 };
    this.panX.v = speed;
    this.show(to);
  }

  private roll(event: WheelEvent) {
    // That is a zoom.
    if (event.ctrlKey || !this.size) return;
    const unit = [1, 16, this.height][event.deltaMode];
    let dx = event.deltaX * unit;
    let dy = event.deltaY * unit;
    if (this.strip) {
      if (Math.abs(dy) > Math.abs(dx)) {
        const page = document.documentElement;
        if (page.scrollHeight > page.clientHeight + 1) return;
        dx = dy;
      }
      dy = 0;
    }
    event.preventDefault();
    this.touch();
    const from = this.panTo ?? { x: this.panX.x, y: this.panY.x };
    this.panTo = { x: from.x - dx, y: from.y - dy };
    this.pace = ROLL;
    this.rolling = true;
    window.clearTimeout(this.rollTimer);
    this.rollTimer = window.setTimeout(() => {
      this.rolling = false;
      if (this.strip) this.settle(0);
    }, 160);
    if (this.strip) this.go(QUICK);
    else this.pointAt(event, false);
  }
}
