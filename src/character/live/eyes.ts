import { eyeCenters, eyeMarks, eyesOf, type Mood } from "../art/face";

export interface Point {
  x: number;
  y: number;
}
/** What he looks at: a spot on the screen, or a direction in his own face, where 1 is as far as an eye can go. */
export type Goal = { at: Point } | { toward: Point };

/** From this far away, in drawing units, an eye turns about three quarters of the way. Nearer, it turns less. */
const NEAR = 55;
/** How fast they get there, per second. */
const SPEED = 20;
/** The lids open this much further than the pupil goes up, so that it stays in sight. */
const LIFT = 1.35;

const STEP = eyeMarks[1].x - eyeMarks[0].x;
const middleOf = (element: Element): Point => {
  const box = element.getBoundingClientRect();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

/**
 * Turns both pupils towards something. It works in the coordinates of his face,
 * which it measures every time, so it holds however he is scaled, tilted,
 * walking or hanging upside down. Each eye aims for itself.
 */
export class Eyes {
  private readonly now: [Point, Point] = [
    { x: 0, y: 0 },
    { x: 0, y: 0 },
  ];

  /** `head` holds one portrait and its face. */
  constructor(private readonly head: () => Element) {}

  /** A spot on the screen in the coordinates of his face. Undefined while he is not on screen. */
  private inFace(spot: Point): Point | undefined {
    const [o, right, down] = [
      ...this.head().querySelectorAll(".marks > *"),
    ].map(middleOf);
    const a = (right.x - o.x) / STEP;
    const b = (right.y - o.y) / STEP;
    const c = (down.x - o.x) / STEP;
    const d = (down.y - o.y) / STEP;
    const size = a * d - b * c;
    if (Math.abs(size) < 1e-6) return undefined;
    const x = spot.x - o.x;
    const y = spot.y - o.y;
    return {
      x: eyeMarks[0].x + (x * d - y * c) / size,
      y: eyeMarks[0].y + (y * a - x * b) / size,
    };
  }

  /** Moves them for `dt` seconds, or all the way without it. Returns whether they have arrived. */
  step(goal: Goal, mood: Mood, watching: boolean, dt = Infinity) {
    const ease = 1 - Math.exp(-dt * SPEED);
    const spot = "at" in goal ? this.inFace(goal.at) : undefined;
    let arrived = true;
    eyesOf(mood, watching).forEach(({ reach: [across, down], rest }, i) => {
      const [x0, y0] = rest ?? [0, 0];
      let to: Point = { x: x0, y: y0 };
      if ("toward" in goal) {
        const { x, y } = goal.toward;
        to = within({ x: x0 + x * across, y: y0 + y * down }, across, down);
      } else if (spot) {
        const x = spot.x - eyeCenters[i].x;
        const y = spot.y - eyeCenters[i].y;
        const distance = Math.hypot(x, y) || 1;
        // To the edge of the eye along the true line, so that a flat eye does not bend it.
        const edge = 1 / (Math.hypot(x / across, y / down) || 1);
        const turned = edge * Math.tanh(distance / NEAR);
        to = { x: x * turned, y: y * turned };
      }
      const eye = this.now[i];
      eye.x += (to.x - eye.x) * ease;
      eye.y += (to.y - eye.y) * ease;
      if (Math.hypot(to.x - eye.x, to.y - eye.y) > 0.04) arrived = false;
    });
    this.draw();
    return arrived;
  }

  private draw() {
    const head = this.head();
    const move = (selector: string, place: (eye: Point) => string) =>
      head
        .querySelectorAll(selector)
        .forEach((part, i) =>
          part.setAttribute("transform", place(this.now[i])),
        );
    move(".see", ({ x, y }) => `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
    move(
      ".lid",
      ({ y }) => `translate(0 ${(y < 0 ? y * LIFT : y * 0.3).toFixed(2)})`,
    );
  }

  /** How far down the eyes look on average, for a blink to close around. */
  get down() {
    return (this.now[0].y + this.now[1].y) / 2;
  }
}

function within({ x, y }: Point, across: number, down: number): Point {
  const far = Math.hypot(x / (across || 1), y / (down || 1));
  return far > 1 ? { x: x / far, y: y / far } : { x, y };
}
