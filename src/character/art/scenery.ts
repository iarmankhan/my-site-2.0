import {
  blue,
  dot,
  green,
  group,
  ink,
  line,
  mirror,
  paper,
  path,
  place,
  red,
  repeat,
  wash,
  yellow,
} from "./draw";

export function star(x: number, y: number, scale = 1, color = yellow) {
  return place(
    group(
      path(
        "M0-15Q2-2 11 0Q1 2 0 15Q-2 2-11 0Q-2-3 0-15Z",
        color,
        'stroke-width="2"',
      ),
      'class="glint"',
    ),
    `translate(${x} ${y}) scale(${scale})`,
  );
}
function flower(x: number, y: number, s: number) {
  return place(
    group(
      line("M3 0Q0 14 2 33", green, 2.8) +
        path(
          "M1 22Q-15 23-13 12Q-2 12 1 22M2 28Q8 14 16 17Q12 28 2 28",
          green,
        ) +
        repeat(6, (i) =>
          place(
            path("M0 0C-17-17 13-23 0 0", paper, 'stroke-width="1.85"'),
            `rotate(${i * 60})`,
          ),
        ) +
        dot(0, 0, 6, ink) +
        dot(0, 0, 4, yellow),
      'class="drift"',
    ),
    `translate(${x} ${y}) scale(${s})`,
  );
}
function music(x: number, y: number, s: number) {
  return place(
    group(
      path(
        "M-3 6V-13L14-18V2Q3 13 3 4Q3 0 11 0V-12L0-9V9Q-9 19-11 12Q-12 6-3 6Z",
        red,
        'stroke-width="2"',
      ),
      'class="drift"',
    ),
    `translate(${x} ${y}) rotate(-15) scale(${s})`,
  );
}
export type Setting = "stars" | "sunny" | "music" | "garden" | "plain";

/** The ground he is on and what is around him. */
export function environment(setting: Setting) {
  let ground =
    wash(
      "M109 366Q129 356 229 358Q330 360 334 366Q331 376 224 377Q130 376 109 366Z",
      "var(--ground)",
    ) +
    line(
      "M114 367l34-1m133 2 25 1m7-3 10 1M158 374l32-1M208 368l18-1",
      "#786958",
      1.3,
    );
  // Contact: a sunny spot with flowers, clear of the hand he waves.
  if (setting === "sunny")
    return (
      ground +
      place(
        path("M-25 0a25 25 0 1 1 50 0a25 25 0 1 1-50 0", yellow) +
          group(
            repeat(9, (i) =>
              place(line("M0-34v-9", "#ee9950", 3), `rotate(${i * 40})`),
            ),
            'class="glint"',
          ),
        "translate(361 70)",
      ) +
      flower(75, 317, 1.08) +
      flower(365, 322, 1.05) +
      flower(100, 338, 0.62) +
      line("M133 366l-3-8m8 8 5-6M318 366l-4-7m9 7 4-5", green, 2.2)
    );
  if (setting === "music")
    return (
      ground +
      music(81, 154, 1) +
      music(352, 72, 1.3) +
      music(65, 235, 0.65) +
      star(370, 133, 0.77) +
      star(108, 96, 0.86) +
      line("M87 265l-18 15m30-11-9 17M332 280l13 17m-3-25 16 11", blue, 3)
    );
  if (setting === "garden")
    return (
      wash(
        "M54 352Q50 324 199 320Q371 323 386 353Q357 380 205 376Q66 377 54 352",
        "#e4edd8",
      ) +
      flower(97, 306, 1.2) +
      flower(332, 291, 1.48) +
      flower(368, 333, 0.68) +
      mirror(
        line(
          "M113 352l-5-8m10 8 4-6M144 365l5-1m-71-14-6-4m78 13 24 1",
          green,
          2.2,
        ),
      ) +
      star(85, 187, 0.7) +
      star(352, 130, 1)
    );
  if (setting === "plain") return ground;
  return (
    ground +
    star(347, 93) +
    star(370, 118, 0.56) +
    star(94, 254, 0.88) +
    star(117, 235, 0.5) +
    dot(358, 138, 2.75, red) +
    dot(75, 239, 2.5, red)
  );
}
export const laptop =
  path(
    "M163 246Q220 242 277 246Q282 247 281 253L275 311H165L159 253Q158 247 163 246Z",
    "#d5d8e2",
  ) +
  wash("M163 248L180 247L184 310L166 310Z", "url(#tiny-hatch)") +
  path("M155 310Q220 306 285 310L282 318Q220 321 158 318Z", "#aeb4c6") +
  place(
    path(
      "M0-15Q2-2 11 0Q1 2 0 15Q-2 2-11 0Q-2-3 0-15Z",
      yellow,
      'stroke-width="2"',
    ),
    "translate(220 278) scale(1.05)",
  );
export const mug = place(
  path("M-13-26H13L11 0Q0 2-11 0Z", blue) +
    path("M12-21Q24-22 21-12Q19-5 11-7", "none", 'stroke-width="2.6"') +
    group(
      line("M-5-34q-5-6 0-11t0-11M5-34q-5-6 0-11", "#a9adc6", 2.2),
      'class="drift"',
    ),
  "translate(98 368)",
);
const bookColors = [red, blue, yellow, green, "#9479c9"],
  bookLeans = [2, -4, 3, -1, -3];
const bookColor = (i: number) => bookColors[i % bookColors.length];
/** How crooked each book sits in the pile. */
export const bookLean = (i: number) => bookLeans[i % bookLeans.length];
/** A closed book, lying down with its lower edge at y. */
export const shutBook = (i: number, y: number) =>
  path(
    `M-44 ${y - 16}Q0 ${y - 18} 42 ${y - 16}V${y}H-44Q-50 ${y - 8}-44 ${y - 16}Z`,
    bookColor(i),
  ) +
  path(
    `M-38 ${y - 12.5}H44V${y - 3.5}H-38Q-42 ${y - 8}-38 ${y - 12.5}Z`,
    paper,
    'stroke-width="1.6"',
  ) +
  line(`M-28 ${y - 8}H42`, "#b9b2a6", 1);
/** The same book open in front of him. The leaf is the page that turns. */
export const openBook = (i: number) =>
  path(
    "M160 248Q194 236 220 252Q246 236 280 248L279 256Q246 245 220 260Q194 245 161 256Z",
    paper,
    'stroke-width="2"',
  ) +
  group(
    path(
      "M220 251Q234 233 264 237L273 245Q244 240 220 253Z",
      paper,
      'stroke-width="1.8"',
    ),
    'data-rig="leaf"',
  ) +
  path("M158 253Q194 243 220 258V318Q194 305 162 314Z", bookColor(i)) +
  path("M282 253Q246 243 220 258V318Q246 305 278 314Z", bookColor(i));
