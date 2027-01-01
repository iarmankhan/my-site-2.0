import type { Timers } from "./timers";
import type { Tiny } from "./tiny";
import { Eyes, type Goal, type Point } from "./eyes";

/** While you read he looks up at the pointer for this long after it moved. */
const READING_MS = 1600;
/** The eyes are measured again for this long after anything that could have moved him or you. */
const AWAKE_MS = 900;
const UP: Point = { x: 0, y: -1 };

/**
 * Where his eyes point: the light of his torch, else something that just landed on his head, else your
 * pointer or last touch, else whatever suits the page.
 */
export class Gaze {
  /** When you last moved the pointer. */
  pointedAt = -Infinity;
  private readonly eyes: Eyes;
  private pointer?: Point;
  /** Without a pointer to follow. */
  private idle: Point = { x: 0, y: 0 };
  /** Somewhere he glances on his own. */
  private wandering?: Point;
  private lookingUp = false;
  private sweep = 0;
  private frame = 0;
  private lastFrame = 0;
  private awakeUntil = 0;

  constructor(
    private readonly tiny: Tiny,
    private readonly timers: Timers,
  ) {
    this.eyes = new Eyes(() => tiny.rig.part("tilt"));
  }

  stop() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  private get goal(): Goal {
    if (this.tiny.light) return { at: this.tiny.light.at };
    if (this.lookingUp) return { toward: UP };
    if (this.wandering) return { toward: this.wandering };
    if (this.pointer && this.follows) return { at: this.pointer };
    return { toward: this.idle };
  }
  private get follows() {
    return (
      !this.tiny.media.still.matches &&
      (this.tiny.place.page !== "essay" ||
        performance.now() - this.pointedAt < READING_MS)
    );
  }
  /** You have not moved for a while, so he may look around. */
  get unwatched() {
    return performance.now() - this.pointedAt > 8000;
  }

  /* All of these only set what he looks at. The eyes follow in `tick`. */

  follow(pointer: Point) {
    this.pointer = pointer;
    this.wandering = undefined;
    this.pointedAt = performance.now();
    this.timers.set("read", () => this.wake(), READING_MS);
    this.wake();
  }

  /** The pointer left the window. */
  lose() {
    this.pointer = undefined;
    this.rest();
  }

  /** Somewhere else for a moment, if you leave him alone. */
  wander(x: number, y: number) {
    this.wandering = { x, y };
    this.wake();
  }

  /** At the page, or straight at you where there is nothing to read. */
  rest() {
    const { place, media, room } = this.tiny;
    this.wandering = undefined;
    if (place.page === "essay") this.idle = { x: 0, y: 1 };
    else if (media.narrow.matches)
      this.idle = room === "home" ? { x: 0, y: 0 } : { x: -0.25, y: 0.9 };
    else
      this.idle = {
        x: room === "home" || room === "experience" ? 0 : -0.8,
        y: room === "home" ? 0 : 0.35,
      };
    this.wake();
  }

  /** At something landing on his head. */
  up(ms = 520) {
    if (this.tiny.media.still.matches) return;
    this.lookingUp = true;
    this.timers.set(
      "glance",
      () => {
        this.lookingUp = false;
        this.wake();
      },
      ms,
    );
    this.wake();
  }

  /** His eyes move along the line he is reading. */
  readAlong() {
    if (this.pointer && this.follows) return;
    this.sweep = (this.sweep + 1) % 5;
    this.idle = { x: -0.6 + this.sweep * 0.3, y: 0.9 };
    this.wake();
  }

  /** The face was drawn again. It starts with the eyes where they were. */
  refresh() {
    this.step(0);
    this.wake();
  }

  /** He or you moved, so the line between you may have changed. */
  wake() {
    if (this.tiny.media.still.matches) {
      this.step();
      return;
    }
    // A drawing that is not shown, as on a phone's open page, has nothing to move.
    if (!this.tiny.picture.getClientRects().length) return;
    this.awakeUntil = performance.now() + AWAKE_MS;
    if (this.frame) return;
    this.lastFrame = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, now - this.lastFrame) / 1000);
    this.lastFrame = now;
    const arrived = this.step(dt);
    this.frame =
      arrived && now > this.awakeUntil ? 0 : requestAnimationFrame(this.tick);
  };

  private step(dt?: number) {
    return this.eyes.step(this.goal, this.tiny.mood, this.tiny.watching, dt);
  }
}
