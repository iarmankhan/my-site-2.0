import { Spring } from "@/lib/spring";
import { extras, glasses, headphones, headwear, shirt } from "../art/clothes";
import { body, group, place as at } from "../art/draw";
import { face, portrait } from "../art/face";
import { Eyes, type Goal } from "../live/eyes";
import type { Media } from "../live/media";
import type { Tiny } from "../live/tiny";
import { HEADPHONES } from "../wardrobe";
import {
  drawCurtain,
  drawGrip,
  drawLimb,
  pendant,
  type Hold,
  type Point,
} from "./art";

/* All positions are CSS pixels. */
const HEM = 40;
/** Height of the whole strip along the top of the page. */
const HEAD = 158;
const SIZE = 0.48;
/** Where the hem crosses his own drawing. */
const HEM_AT = 246;
/** How far he pulls himself up while you read on. */
const HOIST = 30;
/** His hands from his middle. */
const REACH = 49;
const SCARF = 3;

const clamp = (v: number, low: number, high: number) =>
  Math.min(high, Math.max(low, v));
const mix = (a: Point, b: Point, t: number): Point => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});

type Habit = "swing" | "pull" | "shake";
const layers = [
  "string",
  "arms",
  "torso",
  "him",
  "curtain",
  "grip",
  "fx",
] as const;
type LayerName = (typeof layers)[number];

/** The groups Hanging draws into, back to front. */
export const HANGING_LAYERS = layers
  .map((name) => `<g data-hang="${name}"></g>`)
  .join("");

/**
 * On a phone an open page has no room for him, so he hangs upside down from a
 * curtain along the top and reads along. It is the same head and shirt, turned
 * over, with arms that are drawn again every frame.
 */
export class Hanging {
  private readonly swing = new Spring(36, 2.6);
  private readonly bob = new Spring(150, 8);
  private readonly drop = new Spring(80, 12);
  private readonly hoist = new Spring(60, 15);
  private readonly line = new Spring(30, 1.7);
  private readonly lower = new Spring(120, 13);
  /** 1 when his left hand has let go to wave. */
  private readonly loose = new Spring(90, 13);
  private readonly eyes = new Eyes(() => this.part.him);
  /** How far his glasses follow his eyes, in pixels. */
  private readonly lean: Point = { x: 0, y: 0 };

  private readonly part: Record<LayerName, SVGGElement>;
  private readonly listening = new AbortController();

  private width = 0;
  /** Seconds he has been hanging there. Everything below is measured in it. */
  private clock = 0;
  private watched?: Point;
  private watchUntil = 0;
  private waveUntil = 0;
  private arrivedAt = 0;
  private fidgetAt = 9;
  private blinkAt = 2;
  private blinkEnd = 0;
  private habit?: Habit;
  private shown = "";
  private wanted = "";
  private lastScroll = 0;
  /** He was hanging here before this page. */
  private wasHere = false;

  private frame = 0;
  private lastFrame = 0;
  /** Full frame rate until then, in page time. Half of it while nothing is happening. */
  private awakeUntil = 0;
  private skip = false;

  constructor(
    private readonly tiny: Tiny,
    private readonly host: HTMLElement,
    private readonly media: Media,
  ) {
    const find = (name: LayerName) =>
      host.querySelector<SVGGElement>(`[data-hang="${name}"]`)!;
    this.part = Object.fromEntries(
      layers.map((name) => [name, find(name)]),
    ) as Record<LayerName, SVGGElement>;
    this.dress();
    this.listen(this.listening.signal);
  }

  destroy() {
    this.listening.abort();
    this.pause();
  }

  private get still() {
    return this.media.still.matches;
  }
  private get open() {
    return document.documentElement.dataset.room === "open";
  }
  private get live() {
    return this.media.narrow.matches && this.open;
  }
  /** He has climbed down to hold the torch, so only the curtain is left: see torch.css. */
  private get down() {
    return this.tiny.place.page === "torch";
  }
  /** The curtain scrolls off with the page. */
  private get away() {
    return this.host.getBoundingClientRect().bottom <= 0;
  }
  private get middle() {
    return this.width - 80;
  }

  /* What he looks like. */

  dress() {
    const { worn } = this.tiny;
    const scarf = worn.extra === SCARF ? extras(SCARF) : "";
    this.part.torso.innerHTML = body(shirt(worn.top) + scarf);
    this.part.him.innerHTML = at(
      portrait() +
        headwear(worn.head) +
        group(glasses(), 'data-hang="specs"') +
        (worn.extra === HEADPHONES ? headphones() : ""),
      "translate(22 0) scale(.9 .95)",
    );
    this.feel();
    this.want();
  }

  private get mood() {
    const { mood } = this.tiny;
    return mood === "calm" ? "smile" : mood;
  }

  /** The same mood as the big drawing, turned over with him. A small closed smile reads as a frown upside down, so he grins. The doodle beside him stays upright. */
  feel() {
    const { doodle, watching } = this.tiny;
    // The stylesheet blinks .eyes. Here the lids are drawn with everything else.
    this.part.him.querySelector(".face")!.innerHTML = face(
      this.mood,
      watching,
    ).replace('class="eyes"', 'data-hang="lids"');
    this.look(0);
    this.part.fx.innerHTML = doodle && `<g class="pop">${doodle}</g>`;
    if (!this.still) this.blinkEnd = this.clock + 0.12;
    else if (this.live) this.settle();
  }

  /** Pulls up what hangs on the string and lets the next thing down. */
  private want() {
    this.wanted = pendant(this.tiny.look()).id;
    if (this.still || !this.shown || this.wanted === this.shown) this.hang();
    else this.lower.to = -120;
    if (this.still) this.settle();
  }

  private hang() {
    this.shown = this.wanted;
    this.part.string.innerHTML =
      this.shown &&
      `<path data-hang="cord" stroke-width="2" style="stroke:var(--ink)"/><g data-hang="prop">${pendant(this.tiny.look()).art}</g>`;
  }

  /* What happens to him. */

  arrive() {
    const { open } = this;
    const { page } = this.tiny.place;
    if (open) {
      if (this.wasHere) {
        this.bob.v += 60;
        this.swing.v -= 22;
      } else {
        this.drop.x = -150;
        this.drop.v = 0;
        this.swing.x = -9;
        this.hoist.set();
        this.lower.set();
        this.hang();
      }
      this.lastScroll = window.scrollY;
      this.hoist.to = this.lastScroll > 24 ? HOIST : 0;
      this.arrivedAt = this.clock;
      // He lets go with one hand to say hi.
      this.waveUntil = page === "contact" ? this.clock + 3 : 0;
    }
    this.wasHere = open && !this.down && !this.tiny.away;
    this.run();
  }

  private listen(signal: AbortSignal) {
    const passive = { signal, passive: true };
    const { view } = this.tiny;
    for (const type of ["pointermove", "pointerdown"] as const)
      window.addEventListener(
        type,
        (e) => this.watch({ x: e.clientX, y: e.clientY }, 3),
        passive,
      );
    // A scrolling finger stops sending pointer events but keeps sending touches.
    window.addEventListener(
      "touchmove",
      ({ touches: [touch] }) =>
        this.watch({ x: touch.clientX, y: touch.clientY }, 2),
      passive,
    );
    window.addEventListener("scroll", () => this.scrolled(), passive);
    view.addEventListener(
      "click",
      (event) => {
        const target = (event.target as Element).closest<HTMLElement>(
          "[data-item],a,button",
        );
        if (!target || !this.live || this.still) return;
        const box = target.getBoundingClientRect();
        this.watch(
          {
            x: event.clientX || box.left + 80,
            y: event.clientY || box.top + box.height / 2,
          },
          2,
        );
        if (target.dataset.item && this.tiny.place.page === "contact")
          this.wave();
        this.bob.v += 70;
        this.blinkEnd = this.clock + 0.1;
      },
      { signal },
    );
    view.addEventListener(
      "focusin",
      ({ target }) => {
        if (!(target instanceof Element) || !target.matches(":focus-visible"))
          return;
        const box = target.getBoundingClientRect();
        this.watch({ x: box.left + 80, y: box.top + box.height / 2 }, 1.6);
      },
      { signal },
    );
    this.part.him.addEventListener("click", () => this.poke(), { signal });
    for (const query of [this.media.narrow, this.media.still])
      query.addEventListener("change", () => this.run(), { signal });
    window.addEventListener("resize", () => this.run(), passive);
    document.addEventListener("visibilitychange", () => this.run(), {
      signal,
    });
  }

  private poke() {
    const times = this.tiny.poke();
    if (this.tiny.place.page === "contact") this.wave();
    if (this.still) return;
    const away = this.swing.x > 0 ? -1 : 1;
    this.swing.v += away * (times > 2 ? 155 : 95);
    this.bob.v += 130;
    this.blinkEnd = this.clock + 0.16;
    this.watchUntil = 0;
    this.wake();
  }

  private wave(seconds = 2) {
    if (this.still) return;
    this.waveUntil = this.clock + seconds;
    this.wake();
  }

  private wake() {
    this.awakeUntil = performance.now() + 2500;
  }

  private watch(target: Point, seconds: number) {
    if (!this.live || this.still) return;
    this.watched = target;
    this.watchUntil = this.clock + seconds;
    this.wake();
  }

  private scrolled() {
    if (!this.live) return;
    const moved = window.scrollY - this.lastScroll;
    this.lastScroll = window.scrollY;
    this.hoist.to = this.lastScroll > 24 ? HOIST : 0;
    if (this.away) return this.pause();
    if (this.still || this.down) return this.settle();
    if (!this.frame) this.run();
    // Hold on!
    if (Math.abs(moved) > 150 && this.clock - this.arrivedAt > 1)
      this.tiny.react("surprised", 700);
    this.bob.v = clamp(this.bob.v - moved * 1.6, -90, 90);
    this.swing.v = clamp(this.swing.v + moved * 0.35, -32, 32);
    this.line.v = clamp(this.line.v - moved * 0.7, -60, 60);
    this.wake();
  }

  /* Motion. */

  private pause() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  private run() {
    this.pause();
    if (!this.live || document.hidden || this.away) return;
    this.width = window.innerWidth;
    if (this.still || this.down) return this.settle();
    this.lastFrame = performance.now();
    this.awakeUntil = this.lastFrame + 3000;
    this.frame = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number) => {
    this.frame = requestAnimationFrame(this.tick);
    // For zen mode the whole curtain goes up.
    if (this.tiny.away && this.away) return this.pause();
    if (now > this.awakeUntil && (this.skip = !this.skip)) return;
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    this.step(dt);
    this.draw();
    // After he is drawn, since they are measured from where his head is now.
    this.look(dt);
  };

  /** One finished picture, for when he should not move. */
  private settle() {
    if (!this.width) return;
    this.swing.x = 5;
    this.blinkEnd = 0;
    for (const spring of [
      this.bob,
      this.drop,
      this.line,
      this.lower,
      this.loose,
    ])
      spring.set();
    this.hoist.x = this.hoist.to;
    this.draw();
    this.look();
  }

  /** The line you are probably on, or now and then at you. */
  private reading(): Point | undefined {
    const height = window.innerHeight;
    if (!this.still && this.clock % 8.5 > 7.6) return undefined;
    const lit = this.tiny.view
      .querySelector("[data-item].on")
      ?.getBoundingClientRect();
    if (lit && lit.bottom > HEAD && lit.top < height)
      return {
        x: lit.left + Math.min(lit.width, 200) * 0.6,
        y: (lit.top + lit.bottom) / 2,
      };
    const distance = document.documentElement.scrollHeight - height;
    const progress = distance > 0 ? clamp(window.scrollY / distance, 0, 1) : 0;
    const sweep = this.still ? 0.4 : Math.min(1, (this.clock % 2.3) / 2);
    return {
      x: 22 + (this.width - 60) * sweep,
      y: HEAD + (height - HEAD) * (0.2 + 0.65 * progress),
    };
  }

  /** Your finger or what you tapped, then the page. Undefined is straight at you. */
  private get target() {
    return this.clock < this.watchUntil ? this.watched : this.reading();
  }

  private look(dt?: number) {
    const at = this.target;
    const goal: Goal = at ? { at } : { toward: { x: 0, y: 0 } };
    this.eyes.step(goal, this.mood, this.tiny.watching, dt);
  }

  private step(dt: number) {
    this.clock += dt;
    const { clock } = this;
    const at = this.target ?? { x: this.middle, y: 100 };
    const side = clamp((at.x - this.middle) / (this.width * 0.55), -1, 1);
    const down = clamp((at.y - 100) / (window.innerHeight * 0.55), -0.4, 1);
    const ease = 1 - Math.exp(-dt * 15);
    this.lean.x += (side * 2.6 - this.lean.x) * ease;
    this.lean.y += (down * 2.6 - this.lean.y) * ease;
    this.loose.to = clock < this.waveUntil ? 1 : 0;
    this.swing.to = -side * 8 + Math.sin(clock * 1.5) * 1.7 + this.loose.x * 7;
    this.line.to = Math.sin(clock * 1.2 + 1) * 2;
    if (clock > this.fidgetAt) this.fidget();
    if (clock > this.blinkAt) {
      this.blinkEnd = clock + 0.13;
      // Sometimes twice in a row.
      this.blinkAt =
        clock + (Math.random() < 0.2 ? 0.32 : 2.2 + Math.random() * 3);
    }
    if (this.lower.to < 0 && this.lower.x < -85) {
      this.hang();
      this.lower.to = 0;
    }
    for (let i = 0; i < 3; i++)
      for (const spring of [
        this.swing,
        this.bob,
        this.drop,
        this.hoist,
        this.line,
        this.lower,
        this.loose,
      ])
        spring.step(dt / 3);
  }

  /** A small shift of grip now and then, never twice the same. */
  private fidget() {
    const { clock } = this;
    this.fidgetAt = clock + 7 + Math.random() * 15;
    if (clock <= this.watchUntil || clock <= this.waveUntil) return;
    const reads = this.tiny.place.page === "essay";
    const options = (["swing", "pull", "shake"] as const).filter(
      (habit) => habit !== this.habit && !(reads && habit === "shake"),
    );
    this.habit = options[Math.floor(Math.random() * options.length)];
    this.wake();
    switch (this.habit) {
      case "swing":
        this.swing.v +=
          (Math.random() < 0.5 ? -1 : 1) * (26 + Math.random() * 16);
        break;
      case "pull":
        this.bob.v -= 75;
        break;
      case "shake":
        // A tired hand gets a shake.
        this.waveUntil = clock + 0.9 + Math.random() * 0.5;
        break;
      default: {
        const _exhaustive: never = this.habit;
        throw new Error(`Unhandled habit: ${_exhaustive}`);
      }
    }
  }

  /* Drawing. */

  private draw() {
    const { part, middle, loose } = this;
    const tilt = (this.swing.x * Math.PI) / 180;
    const cos = Math.cos(tilt);
    const sin = Math.sin(tilt);
    const sag = this.drop.x + this.bob.x;
    // He never stretches into the text.
    const y = HEM + (sag > 0 ? 5 * Math.tanh(sag / 5) : sag);
    const pose = `translate(${middle} ${(y - this.hoist.x).toFixed(2)}) rotate(${(180 + this.swing.x).toFixed(2)}) scale(${SIZE}) translate(-220 -${HEM_AT})`;
    part.him.setAttribute("transform", pose);
    part.torso.setAttribute("transform", pose);

    const left = this.arm(-1, y, cos, sin);
    const right = this.arm(1, y, cos, sin);
    part.arms.innerHTML = left.art + right.art;
    part.grip.innerHTML = [left, right]
      .filter((hand) => !hand.waving)
      .map(drawGrip)
      .join("");
    part.curtain.innerHTML = drawCurtain(
      this.width,
      HEM,
      Math.min(0, this.drop.x * 0.4),
      this.down ? [] : [left, right],
    );
    part.fx.setAttribute(
      "transform",
      `translate(${middle - 80} ${HEM + 46 - this.hoist.x * 0.5 + loose.x * 30}) scale(.54)`,
    );
    this.drawFace(tilt);
    this.drawString();
  }

  /** `side` is -1 for the arm on the left of the screen, which is the one that waves. */
  private arm(side: -1 | 1, y: number, cos: number, sin: number) {
    const { middle } = this;
    const loose = side < 0 ? clamp(this.loose.x, 0, 1.1) : 0;
    const strength = side < 0 ? clamp(1 - loose * 2.2, 0, 1) : 1;
    const x = middle + side * REACH * cos;
    const height = y + side * REACH * sin + 2;
    const shoulder = {
      x: middle + side * 11 * cos - 8 * sin,
      y: y - this.hoist.x + 8 * cos + side * 11 * sin,
    };
    let out = {
      x: shoulder.x + side * 24,
      y: Math.max(shoulder.y + 7, height + 13),
    };
    let elbow = { x: x + side * 9 - sin * 8, y: height + 33 };
    let wrist = { x, y: height };
    if (loose > 0.01) {
      const flap = this.still
        ? 0
        : Math.sin(this.clock * 11) * Math.min(1, loose);
      out = mix(out, { x: shoulder.x - 14, y: shoulder.y + 6 }, loose);
      elbow = mix(elbow, { x: middle - 46, y: y + 22 }, loose);
      wrist = mix(
        wrist,
        { x: middle - 66 + flap * 3, y: y + 27 + flap * 7 },
        loose,
      );
    }
    const waving = strength < 0.5;
    const hold: Hold = {
      x,
      strength,
      // The hem follows the hand up as well as down.
      pull: Math.max(-14, 6 + y - HEM + side * REACH * sin),
    };
    return {
      ...hold,
      y: height,
      turn: this.swing.x * 0.7 + side * 4,
      waving,
      art: drawLimb(
        { shoulder, out, elbow, wrist },
        this.tiny.worn.top,
        waving,
      ),
    };
  }

  private drawFace(tilt: number) {
    const inside = (name: string) =>
      this.part.him.querySelector(`[data-hang="${name}"]`);
    const lids = this.clock < this.blinkEnd ? 0.1 : 1;
    const middle = 142 + this.eyes.down;
    inside("lids")?.setAttribute(
      "transform",
      `translate(0 ${middle}) scale(1 ${lids}) translate(0 ${-middle})`,
    );
    // Screen directions into his upside-down head.
    const cos = Math.cos(tilt + Math.PI);
    const sin = Math.sin(tilt + Math.PI);
    const { x, y } = this.lean;
    inside("specs")?.setAttribute(
      "transform",
      `translate(${(x * cos + y * sin).toFixed(2)} ${(y * cos - x * sin).toFixed(2)})`,
    );
  }

  private drawString() {
    if (!this.shown) return;
    const { string } = this.part;
    const low = HEAD - HEM - 12 - this.hoist.x + this.lower.x;
    string.setAttribute(
      "transform",
      `translate(${this.width * 0.44} ${HEM - 4}) rotate(${this.line.x.toFixed(2)})`,
    );
    // Next to a long word there is no room for it.
    string.style.display = this.width < 350 ? "none" : "";
    string
      .querySelector('[data-hang="cord"]')
      ?.setAttribute("d", `M0-8V${(low - 14).toFixed(1)}`);
    string
      .querySelector('[data-hang="prop"]')
      ?.setAttribute("transform", `translate(0 ${low.toFixed(1)}) scale(.46)`);
  }
}
