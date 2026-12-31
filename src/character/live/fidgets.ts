import { isSitting, shiftHand, stances, swingArm, type Stance } from "../arms";
import { pause, type Timers } from "./timers";
import type { Wiggle } from "./arms";
import type { Tiny } from "./tiny";

type Fidget =
  | "wave"
  | "wag"
  | "glasses"
  | "chin"
  | "nape"
  | "sip"
  | "sway"
  | "glance";

/** What he may do in each pose. Listed twice means twice as likely. */
const habits: Partial<Record<Stance, Fidget[]>> = {
  stand: ["glasses", "chin", "nape", "wave", "sway", "glance"],
  wave: ["wag", "wag", "glance", "sway"],
  chai: ["sip", "sip", "sip", "glance", "sway"],
  typing: ["glasses", "glance", "sway"],
  sit: ["chin", "glasses", "glance", "sway"],
  folded: ["sway", "glance"],
  pockets: ["sway", "glance"],
  thumb: ["sway", "glance"],
  peace: ["sway", "glance"],
};

const between = (low: number, high: number) =>
  low + Math.random() * (high - low);
const waggle: Wiggle = (a, s, fade) =>
  swingArm(a, Math.sin(s * 13) * 11 * fade);

/**
 * Small things he does on his own, at uneven times and never the same one twice
 * running. They move his arms, weight or eyes; the face stays whatever the page
 * asked for.
 */
export class Fidgets {
  private last?: Fidget;
  private stopped = false;

  constructor(
    private readonly tiny: Tiny,
    private readonly timers: Timers,
  ) {}

  stop() {
    this.stopped = true;
    this.timers.clear("fidget");
  }

  /** Waits a while, does something, and starts again. */
  restless(
    wait = 2400 - 3600 * Math.log(1 - Math.random() * 0.92),
    only?: Fidget,
  ) {
    this.timers.clear("fidget");
    if (this.stopped || this.tiny.media.still.matches) return;
    this.timers.set(
      "fidget",
      async () => {
        const next = this.pick(only);
        if (next) {
          this.last = next;
          await this.play(next);
        }
        this.restless();
      },
      wait,
    );
  }

  private pick(only?: Fidget) {
    const { tiny } = this;
    if (!tiny.free) return undefined;
    // On the height chart those two would cover the marks.
    const options = (habits[tiny.stance] ?? []).filter(
      (name) =>
        (only ? name === only : name !== this.last) &&
        !(tiny.place.page === "experience" && /^(chin|wave)$/.test(name)),
    );
    return options[Math.floor(Math.random() * options.length)];
  }

  async play(name: Fidget): Promise<void> {
    const { tiny } = this;
    switch (name) {
      case "wave":
        return this.gesture("wave", 480, between(1100, 1700), waggle);
      case "wag":
        await tiny.arms.hold(between(900, 1500), waggle);
        return;
      case "glasses":
        window.setTimeout(() => {
          if (tiny.arms.hand !== "point") return;
          tiny.rig
            .part("frames")
            .animate(
              [
                { transform: "none" },
                { transform: "translateY(3px)", offset: 0.2 },
                { transform: "translateY(-2.5px)", offset: 0.6 },
                { transform: "none" },
              ],
              { duration: 620, easing: "ease-in-out" },
            );
        }, 470);
        return this.gesture("glasses", 520, 700, (a, s, fade) =>
          shiftHand(
            a,
            0,
            s < 0.12 ? s * 25 : s < 0.4 ? 3 - (s - 0.12) * 20 : -2.6 * fade,
          ),
        );
      case "chin":
        this.nod(-2, 3000);
        return this.gesture("chin", 540, between(1500, 2600), (a, s, fade) => {
          const rub = Math.sin(s * 4.2) * fade;
          return shiftHand(a, rub * 2.2, rub * -1.4, rub * 4);
        });
      case "nape":
        this.nod(3, 2600);
        return this.gesture("nape", 560, between(1000, 1500), (a, s, fade) =>
          shiftHand(
            a,
            Math.sin(s * 15) * 1.6 * fade,
            Math.cos(s * 15) * 1.2 * fade,
          ),
        );
      case "sip":
        return this.sip();
      case "sway":
        return this.sway();
      case "glance":
        return this.glance();
      default: {
        const _exhaustive: never = name;
        throw new Error(`Unhandled fidget: ${_exhaustive}`);
      }
    }
  }

  /** Raises his left hand into another pose, keeps it there a moment and puts it back. */
  private async gesture(
    name: Stance,
    ms: number,
    hold: number,
    wiggle: Wiggle,
  ) {
    const { arms } = this.tiny;
    const lifted = [stances[this.tiny.stance][0], stances[name][1]] as const;
    if ((await arms.move(lifted, ms)) && (await arms.hold(hold, wiggle)))
      await arms.move(stances[this.tiny.stance], ms);
  }

  private async sip() {
    const { tiny } = this;
    window.setTimeout(() => {
      if (tiny.idle === "tea" && tiny.arms.hand === "chai") tiny.wear("sip");
    }, 420);
    const lifted = [stances.chai[0], stances.sip[1]] as const;
    const drink: Wiggle = (a, _, fade) =>
      shiftHand(a, -fade, -1.5 * fade, -7 * fade);
    if (
      (await tiny.arms.move(lifted, 760)) &&
      (await tiny.arms.hold(between(900, 1300), drink))
    )
      await tiny.arms.move(stances.chai, 700);
    if (tiny.mood !== "sip") return;
    window.setTimeout(() => {
      if (tiny.mood === "sip") tiny.settle();
    }, 500);
  }

  private async sway() {
    const side = Math.random() < 0.5 ? -1 : 1;
    const frames = isSitting(this.tiny.stance)
      ? ["none", ...Array(2).fill(`rotate(${side * 1.1}deg)`), "none"]
      : [
          "none",
          ...Array(2).fill(`skewX(${side * 1.7}deg)`),
          `skewX(${side * -1.1}deg)`,
          "none",
        ];
    await this.tiny.rig
      .part("sway")
      .animate(inAndOut(frames), between(2600, 4200)).finished;
  }

  private async glance() {
    const { gaze } = this.tiny;
    const unwatched = () => Date.now() - gaze.pointedAt > 2500;
    if (!unwatched()) return;
    const side = Math.random() < 0.5 ? -1 : 1;
    gaze.look(6 * side, between(-1.5, 1.5));
    await pause(between(500, 1100));
    if (unwatched() && Math.random() < 0.5) {
      gaze.look(-5 * side, between(-2, 1));
      await pause(between(400, 900));
    }
    if (unwatched()) gaze.rest();
  }

  private nod(deg: number, ms: number) {
    const tilted = `rotate(${deg}deg)`;
    this.tiny.rig
      .part("nod")
      .animate(inAndOut(["none", tilted, tilted, "none"]), ms);
  }
}

const inAndOut = (frames: string[]): Keyframe[] =>
  frames.map((transform) => ({ transform, easing: "ease-in-out" }));
