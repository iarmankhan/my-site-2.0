import { reach } from "../art/face";
import type { Timers } from "./timers";
import type { Tiny } from "./tiny";

/** How far up he looks at something landing on his head. */
const UP = -4.2;

/** Where his eyes point. */
export class Gaze {
  private x = 0;
  private y = 0;
  /** When you last moved the pointer. */
  pointedAt = 0;
  private sweep = 0;

  constructor(
    private readonly tiny: Tiny,
    private readonly timers: Timers,
  ) {}

  private get lookingUp() {
    return this.y === UP;
  }

  look(x: number, y: number) {
    this.x = x;
    this.y = y;
    const [across, down] = reach[this.tiny.mood] ?? [0, 0];
    const pupils = this.tiny.rig
      .part("tilt")
      .querySelector<SVGGElement>(".see");
    if (pupils)
      pupils.style.transform = `translate(${x * across}px,${y * down}px)`;
  }

  refresh() {
    this.look(this.x, this.y);
  }

  /** At the page, or straight at you where there is nothing to read. */
  rest() {
    const { place, media, room } = this.tiny;
    if (place.page === "essay") this.look(0, 3.2);
    else if (media.narrow.matches)
      room === "home" ? this.look(0, 0) : this.look(-1.5, 3);
    else
      this.look(
        room === "home" || room === "experience" ? 0 : -5,
        room === "home" ? 0 : 1.2,
      );
  }

  up() {
    this.look(0, UP);
  }

  glanceUp() {
    if (this.tiny.media.still.matches) return;
    if (this.lookingUp) this.rest();
    const { x, y } = this;
    this.up();
    this.timers.set(
      "glance",
      () => {
        if (this.lookingUp) this.look(x, y);
      },
      520,
    );
  }

  follow(event: PointerEvent) {
    const { media, rig, place, stage } = this.tiny;
    if (media.still.matches || event.pointerType === "touch") return;
    this.pointedAt = Date.now();
    // While you read he reads too, unless you point at him.
    if (
      place.page === "essay" &&
      event.clientX < stage.getBoundingClientRect().x
    )
      return;
    if (this.lookingUp) return;
    const eyes = rig.part("tilt").querySelector(".eyes");
    if (!eyes) return;
    const box = eyes.getBoundingClientRect();
    const dx = event.clientX - (box.x + box.width / 2);
    const dy = event.clientY - (box.y + box.height / 2);
    const distance = Math.max(95, Math.hypot(dx, dy));
    this.look((6 * dx) / distance, (3.2 * dy) / distance);
  }

  /** His eyes move along the line he is reading. */
  readAlong() {
    if (this.y <= 2.4) return;
    this.sweep = (this.sweep + 1) % 5;
    this.look(-3.4 + this.sweep * 1.7, 3.2);
  }
}
