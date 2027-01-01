import {
  green,
  group,
  ink,
  line,
  paper,
  path,
  red,
  shade,
  skin,
  wash,
  yellow,
} from "./draw";

/* Hands. Wrist at 0,0 and fingers up, drawn as his left hand; the other side is the same art mirrored.
   Fingers are capsules: every outline first, then every fill, so they grow out of the palm with no seam. */
type Finger = [path: string, width: number];

const stick = (d: string, w: number, color: string, ink = false) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${ink ? w + 4.6 : w}"/>`;
const flesh = (list: Finger[]) =>
  list.map(([d, w]) => stick(d, w, ink, true)).join("") +
  list.map(([d, w]) => stick(d, w, skin)).join("");
// Each finger over the last one.
const stack = (list: Finger[]) => list.map((f) => flesh([f])).join("");
const crease = (d: string) => line(d, shade, 1.8);
/** Bent fingers, lying across from x1 to x2. */
export const curl = (
  x1: number,
  x2: number,
  ys: [y: number, from?: number, to?: number][],
) =>
  stack(
    ys.map(
      ([y, a = 0, b = 0]): Finger => [
        `M${x1 + a} ${y}L${x2 + b} ${y + 0.6}`,
        5.6,
      ],
    ),
  );
const cup =
  path(
    "M-37-31C-51-33-52-10-36-11",
    "none",
    `stroke="${ink}" stroke-width="8.6"`,
  ) +
  path(
    "M-37-31C-51-33-52-10-36-11",
    "none",
    `stroke="${paper}" stroke-width="3.8"`,
  ) +
  path("M-39-37Q-22-41-5-37L-7 0Q-22 6-36 0Z", paper) +
  path("M-39-37Q-22-42-5-37Q-22-31-39-37Z", "#a3563d", 'stroke-width="1.8"') +
  line("M-37.6-27.5Q-22-23-6-27.5", green, 3.6);
export type HandName =
  | "rest"
  | "open"
  | "peace"
  | "thumb"
  | "point"
  | "chin"
  | "chai"
  | "grip"
  | "torch"
  | "palm"
  | "stub"
  | "none";

/** Straight through his fist, with the glass at TORCH_GLASS. */
const torch =
  path("M-7 8L-7-27H7L7 8Q0 11-7 8Z", red) +
  path("M-7-27L-14-44H14L7-27Z", yellow) +
  path("M-14-44Q0-51 14-44Q0-38-14-44Z", "#fffcf2", 'stroke-width="2"');
/** How far the glass is from his wrist. */
export const TORCH_GLASS = 45;

export const hands: Record<HandName, () => string> = {
  rest: () =>
    flesh([["M0-8L0-12.5", 13.5]]) +
    flesh([["M-5.4-8Q-8.4-10-6.4-14", 4.8]]) +
    wash("M-5-3L5-3L5-10L-5-10Z", skin) +
    line("M1-20.4v3.6M4.8-18.6v3.2", ink, 1.7),
  open: () =>
    flesh([
      ["M0-10L1-19", 19],
      ["M-5-9Q-14-13-19-21", 6.6],
      ["M-6-22L-10-39", 6.6],
      ["M-.5-24L-1-44", 6.6],
      ["M5-23L8-42", 6.6],
      ["M9-19L16-34", 6.2],
    ]) + crease("M-6-11Q1-13 2-4M1-20Q6-21 9-17"),
  peace: () =>
    flesh([
      ["M0-10L1-17", 19],
      ["M-5-20L-12-43", 6.8],
      ["M1-22L8-44", 6.8],
    ]) +
    stack([
      ["M10-20L9.6-13", 6.2],
      ["M4.2-21L3.8-13", 6.2],
      ["M-7-10Q-3-14.5 5-14", 6.2],
    ]),
  thumb: () =>
    flesh([
      ["M-.5-9L-1-18", 17.5],
      ["M-5-17Q-3-26-4-38", 8.4],
    ]) + curl(9.5, 1, [[-26], [-19.4, 1.4], [-12.8, 1], [-6.4, -1]]),
  point: () =>
    flesh([
      ["M.5-9L1-15", 17.5],
      ["M-5-14L-10-35", 6.6],
    ]) + line("M1-23.5v5M6-22.5v5", ink, 1.8),
  chin: () =>
    flesh([
      ["M.5-9L1-14", 17.5],
      ["M-3-16L-15-29", 6.4],
      ["M-5-8L-21-13", 6.4],
    ]) + line("M3-22.5v5M7.5-20.5v4.6", ink, 1.8),
  chai: () =>
    cup +
    flesh([
      ["M.5-8Q3-14-1-23", 10],
      ["M-1-25L-18-25.4", 5],
      ["M0-17.8L-20-18", 5],
      ["M0-10.6L-19.4-10.8", 5],
      ["M-1-3.6L-16.6-3.8", 5],
    ]) +
    `<g class="steam">${group(line("M-27-46q-6-6 0-12t0-12M-16-46q7-8 2-15", "#9e9ab3", 2.2), 'class="drift"')}</g>`,
  grip: () =>
    flesh([["M0-10L0-11", 18]]) +
    stack([
      ["M7.6-9L8.4-21", 5.8],
      ["M2.6-10L2.8-24", 5.8],
      ["M-2.6-10L-2.8-23.5", 5.8],
      ["M-7.6-9L-8.2-20", 5.8],
    ]) +
    wash("M-9 -4H9V-12H-9.4Z", skin),
  torch: () => torch + hands.grip(),
  palm: () => flesh([["M0-7L-4-14", 13]]), // The part behind a book.
  stub: () => flesh([["M0-6L0-19", 12.5]]),
  none: () => "",
};
