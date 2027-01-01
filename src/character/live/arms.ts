import type { Place } from "@/lib/places";
import {
  armLayers,
  armShape,
  behind,
  drawArmLayer,
  isStriped,
  mixArms,
  type Arm,
  type ArmLayer,
  type Arms,
} from "../arms";
import { canWave } from "../figure";
import type { Rig } from "./rig";

interface Side {
  /** What the current markup was drawn for. */
  key: string;
  now: Arm;
  hosts: { layer: ArmLayer; element: Element }[];
}

/** Moves the left arm: the pose, seconds since it started, and how far it is faded in. */
export type Wiggle = (pose: Arm, seconds: number, fade: number) => Arm;

const ease = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const holdsMug = (a: Arm) => a.hand === "chai";

/** Draws both arms and moves them from pose to pose. */
export class LiveArms {
  private readonly sides: [Side, Side];
  /** Counts up with every move, so an older one knows it has been replaced. */
  private run = 0;
  /** On his way to a pose. */
  private moving = false;

  constructor(
    rig: Rig,
    pose: Arms,
    private readonly wearing: () => { top: number; place: Place },
    private readonly animated: () => boolean,
  ) {
    const side = (i: 0 | 1): Side => ({
      key: "",
      now: pose[i],
      hosts: armLayers.map((layer) => ({
        layer,
        element: rig.part(layer).children[i],
      })),
    });
    this.sides = [side(0), side(1)];
  }

  /** What his left hand is doing. */
  get hand() {
    return this.sides[1].now.hand;
  }

  /** Draws the arms again where they are, in the current sleeves. */
  redraw() {
    this.sides.forEach((side, i) => this.draw(i, side.now));
  }

  stop() {
    this.run++;
    this.moving = false;
  }

  private draw(i: number, a: Arm) {
    const side = this.sides[i];
    const { top, place } = this.wearing();
    const button = i === 1 && canWave(place, a);
    const key = [a.hand, top, a.front, a.still, button].join();
    side.now = a;
    if (side.key !== key) {
      const focused = side.hosts.some(({ element }) =>
        element.contains(document.activeElement),
      );
      side.key = key;
      for (const { layer, element } of side.hosts)
        element.innerHTML = drawArmLayer(a, layer, { top, button });
      if (focused)
        for (const { element } of side.hosts)
          element
            .querySelector<SVGElement>("[tabindex]")
            ?.focus({ preventScroll: true });
      return;
    }
    for (const { layer, element } of side.hosts) {
      const limb = element.querySelector(".limb");
      if (!limb) continue;
      const shape = armShape(a, layer !== "behind", isStriped(top));
      const [edge, cloth, detail] = limb.children;
      edge.setAttribute("d", shape.edge);
      cloth.setAttribute("d", shape.cloth);
      detail.setAttribute("d", shape.detail);
      element.querySelector(".hand")?.setAttribute("transform", shape.hand);
      element.querySelector(".cuff")?.setAttribute("transform", shape.cuff);
      const steam = element.querySelector<SVGElement>(".steam");
      if (steam) steam.style.opacity = String(shape.steam);
    }
  }

  /** His left arm follows something at once, unless it is still on its way up. */
  aim(a: Arm) {
    if (!this.moving) this.draw(1, a);
  }

  /** Resolves false if something else took over his arms on the way. */
  move(to: Arms, ms = 460): Promise<boolean> {
    const run = ++this.run;
    const from = this.sides.map((side) => side.now);
    if (!this.animated() || !ms) {
      this.moving = false;
      to.forEach((a, i) => this.draw(i, a));
      return Promise.resolve(true);
    }
    // A mug cannot appear in an empty hand, so he fetches it from behind his back and puts it away there.
    const fetches = to.map((a, i) => holdsMug(a) !== holdsMug(from[i]));
    const length = ms * (fetches.some(Boolean) ? 1.9 : 1);
    return this.play(run, length, (t) =>
      to.forEach((b, i) => {
        const a = from[i];
        if (t === 1) this.draw(i, b);
        else if (fetches[i]) this.draw(i, fetchMug(a, b, t));
        else {
          const { hand, front, still } = ease(t) > 0.45 ? b : a;
          this.draw(i, { ...mixArms(a, b, ease(t)), hand, front, still });
        }
      }),
    );
  }

  /** Stays in the pose, moving the left arm if there is a wiggle. */
  hold(ms: number, wiggle?: Wiggle): Promise<boolean> {
    const pose = this.sides[1].now;
    return this.play(this.run, ms, (t) => {
      if (!wiggle) return;
      const near = Math.min(1, Math.min(t, 1 - t) * 4);
      this.draw(
        1,
        t === 1
          ? pose
          : wiggle(pose, (t * ms) / 1000, Math.sin((Math.PI * near) / 2)),
      );
    });
  }

  private play(run: number, ms: number, frame: (t: number) => void) {
    this.moving = true;
    return new Promise<boolean>((done) => {
      let start: number | undefined;
      const tick = (at: number) => {
        if (run !== this.run) return done(false);
        start ??= at;
        const t = Math.min(1, (at - start) / ms);
        frame(t);
        if (t < 1) requestAnimationFrame(tick);
        else {
          this.moving = false;
          done(true);
        }
      };
      requestAnimationFrame(tick);
    });
  }
}

function fetchMug(a: Arm, b: Arm, t: number): Arm {
  const away = t < 0.5;
  const k = ease(away ? t * 2 : t * 2 - 1);
  const shown = away ? a : b;
  const between = away ? mixArms(a, behind, k) : mixArms(behind, b, k);
  return {
    ...between,
    // The mug stays level.
    turn: holdsMug(shown) ? shown.turn : between.turn,
    hand: shown.hand,
    front: shown.front && (away ? k < 0.5 : k > 0.5),
    still: false,
  };
}
