import type { DrawnPieceId } from "@/data/work";
import {
  blue,
  dot,
  green,
  ink,
  line,
  paper,
  path,
  place,
  red,
  repeat,
  wash,
  white,
  yellow,
} from "./draw";
import { crate, leaf, pot } from "./props";
import { star } from "./scenery";

/* The work with nothing public to film gets a drawing, from the same things he carries on his head. */
const ground = (c: string) =>
  `<rect width="400" height="300" fill="${c}" stroke="none"/>` +
  wash("M0 251Q110 247 210 250T400 248V300H0Z", "rgb(41 39 57/.12)") +
  line("M-4 251Q110 247 210 250T404 248", ink, 2.7);
const big = (art: string, x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})" stroke-width="${(2.7 / s) * 1.15}">${art}</g>`;
const write = (d: string, delay: number, w = 6) =>
  `<path class="c-line" pathLength="1" style="animation-delay:${delay}s" d="${d}" stroke="${blue}" stroke-width="${w}"/>`;
/** One without a drawing gets its first letter instead. */
export const covers: Partial<Record<DrawnPieceId, () => string>> = {
  "production-ai": () =>
    ground("#8fa9e0") +
    path(
      "M42 66Q42 42 66 41Q128 37 190 41Q214 42 214 66L212 116Q212 138 190 139L116 140L92 170L88 140H64Q43 139 42 116Z",
      white,
    ) +
    [88, 128, 168]
      .map(
        (x, i) =>
          `<g class="c-dot" style="animation-delay:${i * 0.13}s">${dot(x, 90, 10, ink)}</g>`,
      )
      .join("") +
    `<g class="c-answer">${path("M160 132Q160 110 182 109Q264 104 342 109Q364 110 364 132L362 196Q362 218 340 219L318 220L313 250L282 221L184 219Q162 218 161 196Z", "#ffe39c")}` +
    write("M188 137Q230 133 282 137", 0) +
    write("M188 163Q250 167 336 163", 0.25) +
    write("M188 190Q220 187 262 190", 0.5) +
    `</g><g class="c-star" style="transform-origin:center">${star(336, 122, 1.7, yellow)}</g>`,
  "backend-platform": () => {
    const box = (x: number, y: number, c: string, s = 2) =>
      big(crate(0, 0, c), x, y, s);
    return (
      ground("#ffd069") +
      path("M168 212Q262 208 372 212L374 250Q262 253 166 250Z", green) +
      wash("M169 213L190 212L188 250L167 250Z", "url(#tiny-hatch)") +
      line("M236 211l-1 39M304 211l1 39", ink, 2.2) +
      [185, 253, 321, 357].map((x) => dot(x, 231, 3.4, paper)).join("") +
      box(68, 250, blue) +
      `<g class="c-set">${box(228, 211, blue) + box(310, 211, white) + box(269, 152, green)}</g><g class="c-move">${box(269, 93, red)}</g>`
    );
  },
  "git-tidy": () => {
    const wood2 = "#7b5a45",
      tw = (
        o: string,
        r: number,
        x: number,
        y: number,
        d: number,
        art: string,
      ) =>
        `<g class="c-twig" style="--o:${o};--r:${r}deg;--x:${x}px;--y:${y}px;animation-delay:${d}s">${art}</g>`,
      k = 2.08;
    return (
      ground("#a9cfb0") +
      big(
        tw(
          "100% 60%",
          6,
          -22,
          44,
          0,
          line("M0-46L-26-62L-34-58M-15-55L-20-68", wood2, 2.8) +
            leaf(-34, -57, 120, "#c9a26a"),
        ) +
          tw(
            "0% 80%",
            -6,
            24,
            52,
            0.35,
            line("M1-60L28-76L31-88M17-70L29-68", wood2, 2.8) +
              leaf(30, -67, 80, "#c9a26a"),
          ) +
          tw(
            "100% 100%",
            7,
            -30,
            72,
            0.7,
            line("M0-74L-18-90L-17-99", wood2, 2.8),
          ) +
          line("M0-32Q-4-52 1-66T-1-92", wood2, 4.4) +
          `<g class="c-leaf">${leaf(0, -90, -32) + leaf(-1, -88, -118)}</g><g class="c-leaf" style="animation-delay:.2s">${leaf(0, -60, 20) + leaf(0, -50, -140)}</g>` +
          pot,
        200,
        254,
        k,
      )
    );
  },
  "agentic-debugger": () => {
    const bug =
      line(
        "M-18-22L-32-30M-20-14L-36-14M-17-7L-26 1M18-22L32-30M20-14L36-14M17-7L26 1",
      ) +
      path("M-9-36Q-10-46 0-46Q10-46 9-36Z", ink) +
      line("M-5-45L-12-56M5-45L12-56") +
      path("M-22-16C-22-46 22-46 22-16C22 6-22 6-22-16Z", red) +
      line("M0-38V0") +
      repeat(
        2,
        (i) => dot(-11 + i * 22, -24, 3.6) + dot(-10 + i * 20, -10, 3.2),
      );
    const row = (x: number, w: number) =>
      line(`M${x} 204v26`, "#d9c7ab", 1.6) +
      dot(x + 13, 211, 3.6, red) +
      line(`M${x + 22} 211h${w}M${x + 10} 223h22`, blue, 3.4);
    return (
      ground("#f4b99b") +
      `<svg x="214" y="180" width="186" height="70" viewBox="214 180 186 70"><g class="c-tape">${path("M190 196H366L360 203L366 210L360 217L366 224L360 231L366 238H190Z", paper) + row(226, 12) + row(270, 14) + row(314, 10)}</g></svg>` +
      big(
        path(
          "M-30-62Q-38-56-38-46V-8Q-38 0-30 0H30Q38 0 38-8V-46Q38-56 30-62Z",
          "#e8f4f4",
          'fill-opacity=".9"',
        ) +
          `<g class="c-bug">${place(bug, "translate(0 -9) scale(.8)")}</g>` +
          path(
            "M-30-62Q-38-56-38-46V-8Q-38 0-30 0H30Q38 0 38-8V-46Q38-56 30-62Z",
            "#cfe6ee",
            'fill-opacity=".3"',
          ) +
          path("M-32-76H32V-62H-32Z", yellow) +
          line("M-29-46V-14M-22-52V-46", white, 4) +
          line("M-24-75V-63M-12-75V-63M0-75V-63M12-75V-63M24-75V-63", ink, 1.2),
        136,
        250,
        2.5,
      )
    );
  },
};
