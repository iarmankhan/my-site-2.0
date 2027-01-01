import type { Look } from "../figure";
import { openEssay } from "../figure";
import { tops } from "../art/clothes";
import {
  blue,
  dot,
  ink,
  line,
  paper,
  path,
  place as at,
  skin,
  wash,
} from "../art/draw";
import { hands } from "../art/hands";
import { drawProp } from "../art/props";
import { bookLean, shutBook } from "../art/scenery";
import { isStriped } from "../arms";
import { jobLooks } from "../scenes";

export interface Point {
  x: number;
  y: number;
}
const n1 = (v: number) => v.toFixed(1);
const THIN = 'stroke-width="1.35"';

/** Four fingers from the palm below the hem up over the cloth. Open at the base, so they grow out of the hand. */
const fingers =
  [
    [-7.4, -4.6, -9],
    [-2.5, -6.8, -3],
    [2.5, -6.6, 3],
    [7.3, -4, 9],
  ]
    .map(([x, y, turn]) =>
      at(
        path(
          `M${x - 2.6} 6L${x - 2.7} ${y + 2.6}Q${x - 2.4} ${y - 0.8} ${x} ${y - 0.8}Q${x + 2.4} ${y - 0.8} ${x + 2.7} ${y + 2.6}L${x + 2.6} 6`,
          skin,
          THIN,
        ) + line(`M${x - 1.2} ${y + 4.4}q1.2 1 2.4 0`, "#dd8765", 0.9),
        `rotate(${turn * 0.6} ${x} 6)`,
      ),
    )
    .join("") + wash("M-9.3 4H9.3V8H-9.3Z", skin);

export const drawGrip = ({ x, y, turn }: Point & { turn: number }) =>
  at(fingers, `translate(${n1(x)} ${n1(y)}) rotate(${n1(turn)})`);

const backOfHand = path(
  "M-9.9 4L-9.6-5H9.6L9.9 4Q10 9 6.4 15H-6.4Q-10 9-9.9 4Z",
  skin,
  THIN,
);
const openHand = at(hands.open(), "scale(.52)");
const STEPS = 18;

/** The curve of an arm: from the shoulder, along two handles, to the wrist. */
export interface Limb {
  shoulder: Point;
  out: Point;
  elbow: Point;
  wrist: Point;
}

function alongLimb(
  { shoulder: a, out: b, elbow: c, wrist: d }: Limb,
  t: number,
) {
  const u = 1 - t;
  const axis = (k: "x" | "y") => ({
    at:
      u * u * u * a[k] +
      3 * u * u * t * b[k] +
      3 * u * t * t * c[k] +
      t * t * t * d[k],
    slope:
      3 * u * u * (b[k] - a[k]) +
      6 * u * t * (c[k] - b[k]) +
      3 * t * t * (d[k] - c[k]),
  });
  const x = axis("x");
  const y = axis("y");
  const length = Math.hypot(x.slope, y.slope) || 1;
  return { x: x.at, y: y.at, dx: x.slope / length, dy: y.slope / length };
}

/** One sleeve with a hand, drawn again every frame, so it cannot come apart. */
export function drawLimb(limb: Limb, top: number, waving: boolean) {
  const cloth = tops[top];
  const middle = Array.from({ length: STEPS + 1 }, (_, i) => {
    const t = i / STEPS;
    return {
      ...alongLimb(limb, t),
      width: t < 0.3 ? 6.6 + 5 * t : 8.6 - 1.7 * t,
    };
  });
  const edge = (side: 1 | -1) =>
    middle.map(
      ({ x, y, dx, dy, width }) =>
        `${n1(x - side * dy * width)} ${n1(y + side * dx * width)}`,
    );
  const left = edge(1);
  const right = edge(-1);
  const end = waving ? 17 : 15;
  const cuffAt = middle[end];
  // The way the forearm points.
  const turn = (Math.atan2(cuffAt.dy, cuffAt.dx) * 180) / Math.PI + 90;
  const sleeve = path(
    `M${left.slice(0, end + 1).join("L")}L${right
      .slice(0, end + 1)
      .reverse()
      .join("L")}`,
    cloth,
    THIN,
  );
  const fold = middle.slice(3, end).map(({ x, y, dx, dy }) => {
    const inset = (dx > 0 ? 1 : -1) * 4.6;
    return `${n1(x - dy * inset)} ${n1(y + dx * inset)}`;
  });
  const detail = isStriped(top)
    ? [5, 8, 11].map((i) => line(`M${left[i]}L${right[i]}`, blue, 2.5)).join("")
    : path(
        `M${fold.join("L")}`,
        "none",
        'stroke="#262137" stroke-width="2.4" opacity=".16"',
      );
  const cuff = at(
    path("M-7.6 2.6Q0 4.6 7.6 2.6L7.2-2.4Q0-.6-7.2-2.4Z", cloth, THIN),
    `translate(${n1(cuffAt.x)} ${n1(cuffAt.y)}) rotate(${n1(turn)})`,
  );
  const wrist = `translate(${n1(limb.wrist.x)} ${n1(limb.wrist.y)})`;
  const hand = waving
    ? at(openHand, `${wrist} rotate(${n1(turn)})`)
    : at(
        backOfHand,
        `${wrist} rotate(${n1((((turn + 540) % 360) - 180) * 0.8)})`,
      );
  return hand + sleeve + detail + cuff;
}

/** A hand on the hem: where, how tight, and how far it pulls the cloth. */
export interface Hold {
  x: number;
  strength: number;
  pull: number;
}

/** The curtain along the top. Its hem is scallops plus whatever each hand pulls down. */
export function drawCurtain(
  width: number,
  hem: number,
  top: number,
  holds: Hold[],
) {
  const folds = Math.round(width / 31);
  const fold = width / folds;
  const near = (x: number, hold: Hold, reach: number) =>
    hold.strength * Math.exp(-(((x - hold.x) / reach) ** 2));
  const hemAt = (x: number) => {
    const wave = holds.reduce(
      (left, hold) => left - 0.8 * near(x, hold, 13),
      1,
    );
    const pulled = holds.reduce(
      (sum, hold) => sum + hold.pull * near(x, hold, 25),
      0,
    );
    return (
      top +
      hem -
      6 +
      5.5 * Math.abs(Math.sin((Math.PI * x) / fold)) * wave +
      pulled
    );
  };
  const edge: string[] = [];
  const trim: string[] = [];
  for (let x = -4; x <= width + 4; x += 4) {
    edge.push(`${x} ${n1(hemAt(x))}`);
    trim.push(`${x} ${n1(hemAt(x) - 8)}`);
  }
  let creases = "";
  let shade = "";
  for (let i = 0; i <= folds; i++) {
    const x = i * fold;
    const bottom = hemAt(x);
    creases += `M${x} ${n1(bottom)}Q${x - 2} ${n1(bottom - 15)} ${x + 1} ${top + 8 + (i % 3) * 4}`;
    shade += `M${x + 1} ${top + 2}L${x + 1} ${n1(bottom - 1)}L${x + 9} ${n1(hemAt(x + 9) - 1)}L${x + 5} ${top + 2}Z`;
  }
  return (
    `<path d="M-4 -40L${edge.join("L")}L${width + 4} -40Z" stroke="none" style="fill:var(--cloth)"/>` +
    `<path d="M${trim.join("L")}" stroke-width="3.4" style="stroke:var(--trim)"/>` +
    path(shade, ink, 'stroke="none" opacity=".17"') +
    `<path d="${creases}" stroke-width="1.7"/>` +
    `<path d="M${edge.join("L")}" stroke-width="2.4"/>`
  );
}

/** What dangles beside him on a string: whatever he would carry on his head. */
export function pendant(look: Look): { id: string; art: string } {
  const { place, library, job, load, flipped } = look;
  if (place.page === "essay")
    return {
      id: place.slug,
      art: at(shutBook(openEssay(look), -6), "scale(1.05)"),
    };
  if (load === "books") {
    const { essays } = library;
    return {
      id: load,
      art: essays
        .map((_, i) =>
          at(
            shutBook(i, (i - essays.length + 1) * 17),
            `translate(${bookLean(i)} 0)`,
          ),
        )
        .reverse()
        .join(""),
    };
  }
  if (place.page === "experience")
    return {
      id: job,
      art:
        path("M-30-46Q0-50 30-46L31-6Q0-2-31-6Z", paper) +
        dot(0, -39, 3) +
        `<text class="tag" text-anchor="middle" y="-14">${jobLooks[job].mark}</text>`,
    };
  if (load) return { id: load, art: drawProp(load, flipped) };
  if (place.page === "contact")
    return { id: "contact", art: drawProp("email", false) };
  return { id: "", art: "" };
}
