/**
 * One swipe of a highlighter over one line of text. Nothing here is a picture
 * that gets stretched: every stroke is drawn from its seed, the way a hand
 * would, with its own angle, pressure, start, stop and number of passes. The
 * same seed on the same line always gives the same stroke.
 */
export interface Stroke {
  /** The box of the drawing, next to the top left corner of the line. */
  left: number;
  top: number;
  width: number;
  height: number;
  marks: { ink: "pass" | "pool"; d: string; opacity: number }[];
}

type Random = () => number;
type Point = readonly [x: number, y: number];
/** How the pen was put down or lifted. */
type Tip = "chisel" | "round" | "dry";

/** Room around the line for ink that runs past the words. */
const BLEED = 16;
/** The soft edge that rounds the corners. */
export const EDGE = 1.2;

/** FNV-1a, to turn the seed into a number. */
function hash(text: string) {
  let value = 2166136261;
  for (let i = 0; i < text.length; i++)
    value = Math.imul(value ^ text.charCodeAt(i), 16777619);
  return value >>> 0;
}

/** Mulberry32 */
function randomFrom(seed: string): Random {
  let state = hash(seed);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const between = (random: Random, from: number, to: number) =>
  from + (to - from) * random();
const mix = (from: number, to: number, t: number) => from + (to - from) * t;

/** A slow wander between -1 and 1 along a stroke, with a bend every `step` pixels or so. */
function wander(random: Random, length: number, step: number) {
  const count = Math.max(2, Math.ceil(length / step) + 1);
  const bends = Array.from({ length: count + 1 }, () => between(random, -1, 1));
  return (t: number) => {
    const at = Math.min(Math.max(t, 0), 1) * (count - 1);
    const i = Math.floor(at);
    const ease = (1 - Math.cos((at - i) * Math.PI)) / 2;
    return mix(bends[i], bends[i + 1], ease);
  };
}

const round = (value: number) => Math.round(value * 10) / 10;
const at = ([x, y]: Point) => `${round(x)} ${round(y)}`;
const straight = (points: Point[]) => points.map((p) => `L${at(p)}`).join("");

/** A smooth line through the points. The pen is already at the first one. */
function curve(points: Point[]) {
  let d = "";
  for (let i = 0; i < points.length - 1; i++) {
    const before = points[Math.max(i - 1, 0)];
    const from = points[i];
    const to = points[i + 1];
    const after = points[Math.min(i + 2, points.length - 1)];
    const leave: Point = [
      from[0] + (to[0] - before[0]) / 6,
      from[1] + (to[1] - before[1]) / 6,
    ];
    const arrive: Point = [
      to[0] - (after[0] - from[0]) / 6,
      to[1] - (after[1] - from[1]) / 6,
    ];
    d += `C${at(leave)} ${at(arrive)} ${at(to)}`;
  }
  return d;
}

interface Swipe {
  from: number;
  to: number;
  /** The middle of the stroke at both ends. */
  start: number;
  end: number;
  half: number;
  bow: number;
  /** How far the nib leans: the top of an end is this much ahead of its bottom. */
  lean: number;
  /** See SNUG. */
  loose: number;
}

const tipOf = (random: Random): Tip => {
  const roll = random();
  return roll < 0.54 ? "chisel" : roll < 0.78 ? "round" : "dry";
};

/** The short side of a stroke, from one corner to the other. `out` is the way the pen left. */
function endOf(random: Random, a: Point, b: Point, out: 1 | -1, loose: number) {
  const tip = tipOf(random);
  const along = (t: number, push: number): Point => [
    mix(a[0], b[0], t) + push * out,
    mix(a[1], b[1], t),
  ];
  switch (tip) {
    case "chisel": {
      const nick = between(random, -0.9, 0.9);
      return straight([along(between(random, 0.3, 0.7), nick), b]);
    }
    case "round":
      return `Q${at(along(between(random, 0.25, 0.75), between(random, 3, 7.5) * loose))} ${at(b)}`;
    case "dry": {
      // The felt lets go strand by strand. Most keep up, one or two fall short.
      const strands = 3 + Math.floor(random() * 3);
      const points: Point[] = [];
      let y = between(random, 0.08, 0.3);
      for (let i = 0; i < strands && y < 0.92; i++) {
        const gap = between(random, 0.03, 0.09);
        const short = random() < 0.35 ? between(random, 4, 9) : 2;
        points.push(
          along(y, between(random, -0.8, 1)),
          along(y + gap / 2, -between(random, 0.8, short)),
          along(y + gap, between(random, -1.2, 0.8)),
        );
        y += gap + between(random, 0.08, 0.34);
      }
      return straight([...points, b]);
    }
    default: {
      const _exhaustive: never = tip;
      throw new Error(`Unhandled tip: ${_exhaustive}`);
    }
  }
}

/** One pass of the pen. */
function swipe(random: Random, pass: Swipe) {
  const { from, to, start, end, half, bow, lean, loose } = pass;
  const length = to - from;
  const drift = wander(random, length, between(random, 60, 130));
  const above = wander(random, length, between(random, 26, 70));
  const below = wander(random, length, between(random, 26, 70));
  const looseness = between(random, 0.05, 0.17);
  // The hand presses harder at one end than at the other.
  const pressure = between(random, -0.17, 0.17);

  const edge = (t: number, side: -1 | 1): Point => {
    const middle =
      mix(start, end, t) + bow * 4 * t * (1 - t) + drift(t) * half * 0.11;
    const roughness = (side < 0 ? above : below)(t) * looseness;
    const reach = half * (1 + pressure * (t * 2 - 1) + roughness);
    return [mix(from, to, t) - side * lean, middle + side * reach];
  };
  const steps = Math.max(3, Math.round(length / 20));
  const side = (which: -1 | 1) =>
    Array.from({ length: steps + 1 }, (_, i) => edge(i / steps, which));
  const top = side(-1);
  const bottom = side(1).reverse();

  const outline =
    `M${at(top[0])}` +
    curve(top) +
    endOf(random, top[steps], bottom[0], 1, loose) +
    curve(bottom) +
    endOf(random, bottom[steps], top[0], -1, loose) +
    "Z";

  /** Gaps where the felt skipped over the paper, mostly once the ink runs low. */
  const streaks = () => {
    if (length < 34 || random() > 0.6) return "";
    let d = "";
    for (let i = 1 + Math.floor(random() * 3); i > 0; i--) {
      const size = between(random, 0.12, 0.5);
      const begin = Math.min(0.97 - size, between(random, 0.25, 0.95));
      const height = between(random, -0.72, 0.72);
      const thick = between(random, 0.8, 1.35);
      const points = [0, 0.3, 0.7, 1].map((t): Point => {
        const u = begin + size * t;
        const [, y0] = edge(u, -1);
        const [, y1] = edge(u, 1);
        return [mix(from, to, u), mix(y0, y1, (height + 1) / 2)];
      });
      const [first, second, third, last] = points;
      const shift = ([x, y]: Point, by: number): Point => [x, y + by];
      d += `M${at(first)}${curve([first, shift(second, -thick), shift(third, -thick * 0.8), last])}${curve([last, shift(third, thick * 0.8), shift(second, thick), first])}Z`;
    }
    return d;
  };

  /** Extra ink at one end, `size` of the stroke long, with the soft front it dried with. */
  const pool = (which: 0 | 1, size: number) => {
    const along = (share: number) => (which ? 1 - size * share : size * share);
    const shares = [0, 0.33, 0.66, 1];
    const upper = shares.map((share) => edge(along(share), -1));
    const lower = shares.map((share) => edge(along(share), 1)).reverse();
    const inward = which ? -1 : 1;
    const front = (share: number): Point => [
      mix(upper[3][0], lower[0][0], share) +
        inward * between(random, -0.5, 1) * Math.min(5, size * length * 0.4),
      mix(upper[3][1], lower[0][1], share),
    ];
    return `M${at(upper[0])}${curve(upper)}${curve([upper[3], front(0.3), front(0.7), lower[0]])}${curve(lower)}Z`;
  };

  return { outline: outline + streaks(), pool };
}

/** How often the pen went over the words. */
type Habit = "once" | "again" | "stacked";

function habitOf(random: Random, width: number): Habit {
  const roll = random();
  if (width < 44 || roll < 0.56) return "once";
  return roll < 0.77 ? "again" : "stacked";
}

/** How much of its freedom at both ends a stroke keeps when other words stand right next to it. */
const SNUG = 0.25;

/** Draws the stroke behind a line of text of this size. A `snug` one stays off the words around it. */
export function drawStroke(
  seed: string,
  width: number,
  height: number,
  snug = false,
) {
  const loose = snug ? SNUG : 1;
  const random = randomFrom(seed);
  const habit = habitOf(random, width);
  // It starts a little early or late, and is rarely lifted right on the last letter.
  const from = -between(random, -2, 7) * loose;
  const to = width + between(random, -3.5, 9.5) * loose;
  const steep = Math.min(height * 0.3, 1.4 + width * 0.03);
  const tilt = between(random, -1, 0.75) * steep;
  const middle = height * (0.5 + between(random, -0.09, 0.13));
  const lean = between(random, -2.2, 5.2) * loose;
  const bow = between(random, -1, 1) * Math.min(height * 0.13, width * 0.016);
  const half = (height / 2) * between(random, 0.84, 1.1);
  const density = between(random, 0.66, 1);
  const first: Swipe = {
    from,
    to,
    start: middle - tilt / 2,
    end: middle + tilt / 2,
    half,
    bow,
    lean,
    loose,
  };

  const marks: Stroke["marks"] = [];
  const add = (pass: Swipe, opacity: number, pools = 0.5) => {
    const { outline, pool } = swipe(random, pass);
    marks.push({ ink: "pass", d: outline, opacity: round(opacity * 10) / 10 });
    const length = pass.to - pass.from;
    const rest = (end: 0 | 1, size: number, strength: number) =>
      marks.push({
        ink: "pool",
        d: pool(end, Math.min(size / length, 0.8)),
        opacity: round(strength * 10) / 10,
      });
    // Where the pen rested before it left, or before it was lifted.
    for (const end of [0, 1] as const)
      if (random() < pools)
        rest(
          end,
          Math.min(between(random, 2.5, 10), length * 0.2),
          between(random, 0.25, 0.6),
        );
    // A full pen starts out wetter than it ends.
    if (random() < 0.35)
      rest(
        random() < 0.7 ? 0 : 1,
        length * between(random, 0.2, 0.65),
        between(random, 0.12, 0.3),
      );
  };

  switch (habit) {
    case "once":
      add(first, density);
      break;
    case "again": {
      add(first, density - 0.06, 0.3);
      // Back over part of it, from whichever end the hand was at.
      const share = between(random, 0.28, 0.82);
      const fromEnd = random() < 0.6;
      const slip = between(random, -0.13, 0.13) * height;
      add(
        {
          ...first,
          from: fromEnd
            ? mix(to, from, share)
            : from - between(random, -4, 3) * loose,
          to: fromEnd
            ? to - between(random, -4, 8) * loose
            : mix(from, to, share),
          start: middle + slip + between(random, -1.4, 1.4),
          end: middle + slip - tilt / 2,
          half: half * between(random, 0.7, 0.96),
          bow: -bow,
          lean: lean + between(random, -1.5, 1.5) * loose,
        },
        between(random, 0.4, 0.7),
        0.25,
      );
      break;
    }
    case "stacked": {
      // Two narrower swipes, one under the other, that do not quite line up.
      const thin = half * between(random, 0.58, 0.7);
      const apart = half - thin;
      for (const row of [-1, 1] as const)
        add(
          {
            ...first,
            from: from + between(random, -3, 5) * loose,
            to:
              to + between(random, -10, 4) * (to > width + 3 ? 1 : 0.3) * loose,
            start: first.start + row * apart + between(random, -1, 1),
            end: first.end + row * apart + between(random, -1.2, 1.2),
            half: thin,
            lean: lean + between(random, -1, 1) * loose,
          },
          density - 0.08,
          0.25,
        );
      break;
    }
    default: {
      const _exhaustive: never = habit;
      throw new Error(`Unhandled habit: ${_exhaustive}`);
    }
  }

  return {
    left: -BLEED,
    top: -BLEED / 2,
    width: width + BLEED * 2,
    height: height + BLEED,
    marks,
  } satisfies Stroke;
}
