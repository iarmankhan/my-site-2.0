import { blue, ink, line, path, place } from "./art/draw";
import { fabrics, tops } from "./art/clothes";
import { curl, hands, type HandName } from "./art/hands";

/**
 * One sleeve from shoulder to elbow to wrist, so no pose can come apart. All
 * numbers are his left arm; his right one is the same drawing, mirrored.
 */
export interface Arm {
  /** Elbow. */
  ex: number;
  ey: number;
  /** Wrist. */
  wx: number;
  wy: number;
  /** Degrees the hand is turned, 0 with the fingers up. */
  turn: number;
  hand: HandName;
  /** The forearm passes over his chest. */
  front: boolean;
  /** It rests on something that does not breathe with him. */
  still: boolean;
}
/** His right arm, then his left. */
export type Arms = readonly [Arm, Arm];

const arm = (
  ex: number,
  ey: number,
  wx: number,
  wy: number,
  turn: number,
  hand: HandName,
  more?: Partial<Pick<Arm, "front" | "still">>,
): Arm => ({ ex, ey, wx, wy, turn, hand, front: false, still: false, ...more });
const both = (a: Arm): Arms => [a, a];

const down = arm(269, 259, 272, 281, 176, "rest");
/** Behind his back, where he keeps the mug. */
export const behind = arm(283, 262, 254, 284, 190, "none");

export const stances = {
  stand: both(down),
  wave: [down, arm(284, 271, 303, 236, 20, "open")],
  peace: [down, arm(289, 272, 302, 234, 8, "peace")],
  thumb: [down, arm(289, 272, 301, 235, 4, "thumb")],
  chai: [down, arm(286, 277, 287, 251, 0, "chai", { front: true })],
  sip: [down, arm(298, 236, 263, 188, -26, "chai", { front: true })],
  glasses: [down, arm(304, 236, 290, 181, -6, "point", { front: true })],
  chin: [down, arm(292, 256, 263, 210, -14, "chin", { front: true })],
  // The hand is behind his head.
  nape: [down, arm(316, 220, 282, 156, -24, "none")],
  raised: both(arm(291, 221, 321, 184, 16, "open")),
  folded: [
    arm(281, 271, 224, 263, -90, "none", { front: true }),
    arm(281, 275, 200, 258, -84, "grip", { front: true }),
  ],
  pockets: both(arm(283, 262, 259, 288, 192, "stub", { front: true })),
  /** Where the light is decides the rest: see torch.ts. */
  torch: [down, arm(291, 238, 321, 203, 12, "torch")],
  typing: both(arm(287, 277, 262, 292, -100, "none")),
  sit: both(
    arm(288, 264, 269, 283, -140, "grip", { front: true, still: true }),
  ),
  reading: both(arm(294, 266, 289, 291, -8, "palm")),
  /** On his way, still reading. */
  walking: both(arm(294, 266, 289, 291, -8, "palm")),
} satisfies Record<string, Arms>;
export type Stance = keyof typeof stances;

export const isSitting = (stance: Stance) =>
  stance === "typing" || stance === "sit" || stance === "reading";

const SHOULDER = [249, 231] as const;
const SLEEVE = 18;
const OTHER_SIDE = "translate(440 0) scale(-1 1)";
const bothSides = (art: string) => art + place(art, OTHER_SIDE);

/** What covers his hands: fingers over the book, or the edge of a pocket. */
export function overHands(stance: Stance, bottom: number) {
  if (stance === "reading" || stance === "walking")
    return bothSides(curl(289, 274, [[269], [276, 1], [283, 1], [290, -1]]));
  if (stance === "pockets")
    return bothSides(
      path(
        "M241 306Q253 306 262 300L265 320L245 322Z",
        fabrics[bottom],
        'stroke="none"',
      ) + line("M240 306.5Q253 306 263.5 299.5", ink, 2.4),
    );
  return "";
}

const degrees = (radians: number) => (radians * 180) / Math.PI;
const radians = (deg: number) => (deg * Math.PI) / 180;
const mix = (from: number, to: number, t: number) => from + (to - from) * t;

/** Between two poses the forearm turns about the elbow, out to the side, instead of shrinking through it. */
const outward = (deg: number) => (deg <= -120 ? deg + 360 : deg);
const forearm = (a: Arm) => ({
  angle: outward(degrees(Math.atan2(a.wx - a.ex, a.ey - a.wy))),
  length: Math.hypot(a.wx - a.ex, a.wy - a.ey),
});

export function mixArms(a: Arm, b: Arm, t: number): Arm {
  const from = forearm(a);
  const to = forearm(b);
  const angle = radians(mix(from.angle, to.angle, t));
  const length = mix(from.length, to.length, t);
  const ex = mix(a.ex, b.ex, t);
  const ey = mix(a.ey, b.ey, t);
  return {
    ...b,
    ex,
    ey,
    wx: ex + Math.sin(angle) * length,
    wy: ey - Math.cos(angle) * length,
    turn: mix(outward(a.turn), outward(b.turn), t),
  };
}

export function swingArm(a: Arm, deg: number): Arm {
  const cos = Math.cos(radians(deg));
  const sin = Math.sin(radians(deg));
  const x = a.wx - a.ex;
  const y = a.wy - a.ey;
  return {
    ...a,
    wx: a.ex + x * cos - y * sin,
    wy: a.ey + x * sin + y * cos,
    turn: a.turn + deg * 1.5,
  };
}

export const shiftHand = (a: Arm, x: number, y: number, turn = 0): Arm => ({
  ...a,
  wx: a.wx + x,
  wy: a.wy + y,
  turn: a.turn + turn,
});

/** The middle of the sleeve, softened at the elbow. */
function sleevePath({ ex, ey, wx, wy }: Arm, from = 0) {
  const soft = 0.24;
  const n = (v: number) => v.toFixed(1);
  const ax = mix(ex, SHOULDER[0], soft);
  const ay = mix(ey, SHOULDER[1], soft);
  const bx = mix(ex, wx, soft);
  const by = mix(ey, wy, soft);
  const x = mix(SHOULDER[0], ax, from);
  const y = mix(SHOULDER[1], ay, from);
  return `M${n(x)} ${n(y)}L${n(ax)} ${n(ay)}Q${n(ex)} ${n(ey)} ${n(bx)} ${n(by)}L${n(wx)} ${n(wy)}`;
}

/** A short line across the sleeve, `t` of the way from a to b. */
function across(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  t: number,
  width: number,
) {
  const length = Math.hypot(bx - ax, by - ay) || 1;
  const x = mix(ax, bx, t);
  const y = mix(ay, by, t);
  const px = (-(by - ay) / length) * width;
  const py = ((bx - ax) / length) * width;
  return `M${(x + px).toFixed(1)} ${(y + py).toFixed(1)}L${(x - px).toFixed(1)} ${(y - py).toFixed(1)}`;
}

/** The numbers that change while an arm moves. */
export interface ArmShape {
  edge: string;
  cloth: string;
  /** Stripes on the Breton top, a fold at the elbow on the others. */
  detail: string;
  hand: string;
  cuff: string;
  steam: number;
}

export function armShape(a: Arm, over: boolean, striped: boolean): ArmShape {
  const [sx, sy] = SHOULDER;
  const { ex, ey, wx, wy, turn } = a;
  const edge = sleevePath(a, over ? 0.95 : 0);
  const at = `translate(${wx.toFixed(1)} ${wy.toFixed(1)})`;
  const stripes =
    [0.3, 0.62].map((t) => across(ex, ey, wx, wy, t, 9)).join("") +
    (over ? "" : [0.3, 0.56].map((t) => across(sx, sy, ex, ey, t, 9)).join(""));
  return {
    edge,
    // The cloth starts first, so no seam shows.
    cloth: over ? sleevePath(a, 0.8) : edge,
    detail: striped
      ? stripes
      : across(ex, ey, (sx + wx) / 2, (sy + wy) / 2, 0.2, 3),
    hand: `${at} rotate(${turn.toFixed(1)})`,
    cuff: `${at} rotate(${degrees(Math.atan2(wx - ex, ey - wy)).toFixed(1)})`,
    steam: Math.max(0, 1 - Math.abs(turn) / 12),
  };
}

export interface ArmLook {
  top: number;
  /** This is the copy in front of his chest. */
  over: boolean;
  /** The hand can be pressed to make him wave. */
  button: boolean;
}

export const isStriped = (top: number) => top === 1;
/** Dark sleeves get a light rim at night, and the blue one on the blueprint: see stage.css and blueprint.css. */
const rims = [" rim", "", " rim", " blue", ""];

/** Built once per hand, sleeve and layer. While he moves only the numbers in ArmShape change. */
export function drawArm(a: Arm, { top, over, button }: ArmLook) {
  const shape = armShape(a, over, isStriped(top));
  const rim = rims[top];
  const cloth = tops[top];
  const detail = isStriped(top)
    ? `stroke="${blue}" stroke-width="4.6" stroke-linecap="butt"`
    : 'stroke="#262137" stroke-width="1.7" opacity=".55"';
  const limb = `<g class="limb${over ? " over" : ""}" data-part="top"><path class="edge${rim}" d="${shape.edge}" fill="none"/><path d="${shape.cloth}" fill="none" stroke="${cloth}" stroke-width="${SLEEVE}"/><path d="${shape.detail}" fill="none" ${detail}/></g>`;
  if (a.front && !over) return limb;

  const press = button
    ? 'data-act="wave" role="button" tabindex="0" aria-label="Wave"'
    : 'data-part="top"';
  const hand = hands[a.hand]().replace(
    'class="steam"',
    `class="steam" style="opacity:${shape.steam}"`,
  );
  return (
    limb +
    `<g class="hand" ${press} transform="${shape.hand}">${hand}</g>` +
    `<g class="cuff" data-part="top" transform="${shape.cuff}"><path class="edge${rim}" d="M-8.4-1.4H8.4" style="--w:5.6"/><path d="M-8.4-1.4H8.4" stroke="${cloth}" stroke-width="5.6"/></g>`
  );
}

/** The layers an arm can be in: behind his shirt, over it, or over it without breathing. */
export const armLayers = ["behind", "front", "resting"] as const;
export type ArmLayer = (typeof armLayers)[number];

export function drawArmLayer(
  a: Arm,
  layer: ArmLayer,
  look: Omit<ArmLook, "over">,
) {
  if (layer === "behind") return drawArm(a, { ...look, over: false });
  const used = a.front && layer === (a.still ? "resting" : "front");
  return used ? drawArm(a, { ...look, over: true }) : "";
}
