import type { ContactId } from "@/data/contact";
import type { PieceId } from "@/data/work";
import { glasses, headwear } from "./clothes";
import {
  blue,
  dot,
  green,
  group,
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
import { face, portrait } from "./face";
import { star } from "./scenery";

/** Everything he can carry: the pieces of work, and one thing for each way to reach me. */
export type PropId = PieceId | ContactId;

// Things he carries. Origin is the point that touches his head. Each has a before and an after; a toss switches them.
export const leaf = (x: number, y: number, r: number, c = green) =>
  place(
    path("M0 0C-3-15 14-19 17-14C18-5 11 3 0 0Z", c, 'stroke-width="2"') +
      line("M3-3L11-10", ink, 1.2),
    `translate(${x} ${y}) rotate(${r})`,
  );
export const pot =
  path("M-19-23H19L14-1Q0 2-14-1Z", red) +
  wash("M-18-22L-8-22L-6 0L-14-2Z", "url(#tiny-hatch)") +
  path("M-24-32Q0-34 24-32L23-22Q0-20-23-22Z", red);
export const crate = (x: number, y: number, c: string) =>
  place(
    path("M-19-29Q0-31 19-29L20 0Q0 1-20 0Z", c) +
      wash("M-19-28L-10-29L-9-1L-19-1Z", "url(#tiny-hatch)") +
      path("M-13-29V-35H-4V-29M4-29V-35H13V-29", c, 'stroke-width="2.2"'),
    `translate(${x} ${y})`,
  );
const wood = "#a65c3a",
  tooth = (x: number, y: number, r: number) =>
    place(
      path("M-7-7Q0-10 7-7L6 6Q0 9-6 6Z", white, 'stroke-width="2"'),
      `translate(${x} ${y}) rotate(${r})`,
    );
type Draw = (after: boolean) => string;
/** For a piece that has no thing of its own yet. */
const parcel: Draw = (b) => crate(0, 0, yellow) + (b ? star(0, -50, 1) : "");
export const drawProp = (id: PropId, after: boolean) =>
  (props[id] ?? parcel)(after);

const props: Partial<Record<PieceId, Draw>> & Record<ContactId, Draw> = {
  "git-tidy": (b) =>
    line("M0-32Q-4-52 1-66T-1-92", "#7b5a45", 4.4) +
    (b
      ? ""
      : line(
          "M0-46L-26-62L-34-58M-15-55L-20-68M1-60L28-76L31-88M17-70L29-68M0-74L-18-90L-17-99",
          "#7b5a45",
          2.6,
        ) +
        leaf(-34, -57, 120, "#c9a26a") +
        leaf(30, -67, 80, "#c9a26a")) +
    leaf(0, -90, -32) +
    leaf(-1, -88, -118) +
    leaf(0, -60, 20) +
    leaf(0, -50, -140) +
    pot,
  "backend-platform": (b) =>
    crate(-22, 0, blue) +
    crate(22, 0, yellow) +
    (b
      ? crate(0, -35, red)
      : place(crate(0, 0, red), "translate(30 -40) rotate(14)")),
  "production-ai": (b) =>
    path(
      "M-46-66Q-46-80-31-80Q0-83 32-80Q47-80 47-65L46-33Q46-19 31-19L10-19L-1 0L-9-19H-31Q-46-19-46-33Z",
      b ? "#dfe6ff" : white,
    ) +
    (b
      ? line(
          "M-31-62Q-10-65 12-62M-31-49Q0-52 31-49M-31-36Q-16-38 0-36",
          blue,
          3.6,
        ) + star(30, -66, 0.8)
      : dot(-20, -50, 5, blue) + dot(0, -50, 5, blue) + dot(20, -50, 5, blue)),
  "agentic-debugger": (b) => {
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
    return b
      ? place(bug, "translate(0 -9) scale(.8)") +
          path(
            "M-30-62Q-38-56-38-46V-8Q-38 0-30 0H30Q38 0 38-8V-46Q38-56 30-62Z",
            "#cfe6ee",
            'fill-opacity=".45"',
          ) +
          path("M-32-76H32V-62H-32Z", yellow) +
          line("M-29-46V-14M-22-52V-46", white, 4) +
          line("M-24-75V-63M-12-75V-63M0-75V-63M12-75V-63M24-75V-63", ink, 1.2)
      : bug;
  },
  "spit-it-out": (b) =>
    (b
      ? tooth(-36, -78, -24) +
        tooth(2, -90, 10) +
        tooth(38, -76, 28) +
        line("M-25-64l-4-6M2-68v-10M27-63l4-6", red, 3)
      : "") +
    path(
      "M-54-31Q-32-65-9-55Q0-51 9-55Q32-65 54-31Q34 1 0 1Q-34 1-54-31Z",
      red,
    ) +
    path(
      "M-41-31Q0-55 41-31Q27-11 0-11Q-27-11-41-31Z",
      "#4a1a2b",
      'stroke-width="2.2"',
    ) +
    wash("M-20-15Q0-29 20-15Q0-10-20-15Z", "#f2788c") +
    (b
      ? ""
      : repeat(4, (i) =>
          path(
            `M${-24 + i * 12}-${[41, 44, 44, 41][i]}h11v13q-5 3-11 0Z`,
            white,
            'stroke-width="1.7"',
          ),
        )) +
    line("M-34-14Q-22-6-8-4", "#ffb39a", 2.4),
  wherry: (b) =>
    b
      ? place(
          path("M-44-54Q0-57 44-54L45-1Q0 1-45-1Z", paper) +
            path("M22-47H37V-29H22Z", blue, 'stroke-width="1.8"') +
            line("M-34-44H-12M-34-36H-18", "#9c98a4", 2.4) +
            line("M-18-18H20M-12-10H12", ink, 2.2) +
            dot(29.5, -38, 3.4, yellow),
          "rotate(-4)",
        )
      : path("M-19-88Q0-90 19-88V-42H-19Z", paper) +
        line("M-11-78H8M-11-70H11M-11-62H2", "#9c98a4", 2.2) +
        path("M-37-53H37V-39H-37Z", "#5b6b70") +
        path(
          "M-45-51H-37V-41H-45ZM37-51H45V-41H37Z",
          wood,
          'stroke-width="2"',
        ) +
        path("M-34-40Q0-42 34-40L48-4Q48 0 43 0H-43Q-48 0-48-4Z", wood) +
        path("M-29-32H29L37-9H-37Z", "#2b3236", 'stroke-width="2"') +
        repeat(5, (i) => dot(-22 + i * 11, -26.5, 3, paper)) +
        repeat(6, (i) => dot(-27.5 + i * 11, -18.5, 3, paper)) +
        line("M-15-12H15", paper, 2.6),
  "doodle-qr": (b) => {
    const c = b ? blue : ink,
      eye = (x: number, y: number) =>
        path(
          `M${x}-${y}h17v17h-17Z`,
          "none",
          `stroke="${c}" stroke-width="3.4"`,
        ) + path(`M${x + 6}-${y - 6}h5v5h-5Z`, c, 'stroke="none"');
    return place(
      path("M-37-78Q0-80 37-78L38 0H-38Z", white) +
        eye(-30, 71) +
        eye(13, 71) +
        eye(-30, 25) +
        (b
          ? line("M-10-22Q4-6 26-24M-4-38v-6M18-38v-6", c, 3.6)
          : line(
              "M-6-68v14m0-7q7-3 7 7M-29-45q7-8 13 0t13 0 13 0 13 0M-4-28l8 7 8-7 8 7 8-7M-3-10h9m7 0h3m7 0h5",
              c,
              3,
            )),
      "rotate(-3)",
    );
  },
  fonts: (b) =>
    place(
      path("M-32-86Q0-88 32-86L33 0H-33Z", b ? yellow : "#dcdfe8") +
        (b
          ? line("M-16-68H17L-5-17", "#8456ee", 9)
          : repeat(35, (i) => {
              const x = i % 5,
                y = (i - x) / 5;
              return path(
                `M${-26 + x * 10.7}-${80 - y * 10.9}h8v8h-8Z`,
                "#####....#...#...#...#....#....#..."[i] === "#" ? ink : white,
                'stroke-width="1"',
              );
            })),
      "rotate(3)",
    ),
  "let-me-finish": (b) =>
    (b
      ? path("M-46-22L44-25L49-1L-49 0Z", paper) +
        line("M-26-19L-8-5M-8-19L-26-5M4-12H34", red, 4)
      : "") +
    place(
      path("M-7-34Q-4-48-9-54C-18-72 18-72 9-54Q4-48 7-34Z", wood) +
        path("M-29-34Q0-37 29-34V-14H-29Z", wood) +
        path("M-29-14H29V-5H-29Z", red, 'stroke-width="2.2"'),
      b ? "translate(20 -26) rotate(16)" : "translate(0 4)",
    ),
  tiny: (b) =>
    place(
      group(
        portrait().replace(
          '<g class="face"></g>',
          face(b ? "laugh" : "smile").replaceAll('class="see"', ""),
        ) +
          headwear(b ? 1 : 0) +
          glasses(),
        'stroke-width="4"',
      ),
      "scale(.44) translate(-220 -209)",
    ),
  "by-hand": (b) =>
    path("M-50-30H-8V0H-50Z", wood) +
    wash("M-49-29H-38V-1H-49Z", "url(#tiny-hatch)") +
    (b
      ? path(
          "M-46-41H-6C16-41 34-52 46-76L55-71C42-43 20-30-6-30H-46Z",
          "#cfd3dc",
        ) +
        line(
          "M-32-40v5M-20-40v5M-8-40v5M8-41l2 5M22-46l3 5M34-55l4 4",
          ink,
          1.7,
        ) +
        line("M60-58q-3 9-9 15M54-34q-5 6-11 10", blue, 3)
      : path("M-46-41H56V-30H-46Z", "#cfd3dc") +
        repeat(8, (i) =>
          line(`M${-34 + i * 12}-40v${i % 2 ? 4 : 6}`, ink, 1.7),
        )) +
    path("M-28-47H-16V-25H-28Z", red, 'stroke-width="2"'),
  lessons: (b) => {
    const card = (x: number, y: number, w: number, h: number, c: string) =>
      path(`M${x}-${y}h${w}v${h}h-${w}Z`, c, 'stroke-width="1.8"');
    return b
      ? path("M-23-92Q0-94 23-92V0H-23Z", "#3e4562") +
          card(-15, 84, 30, 21, red) +
          card(-15, 58, 30, 21, yellow) +
          card(-15, 32, 30, 21, blue)
      : path("M-52-66Q0-68 52-66V0H-52Z", "#3e4562") +
          card(-43, 56, 25, 34, red) +
          card(-12.5, 56, 25, 34, yellow) +
          card(18, 56, 25, 34, blue) +
          line("M-42-12H-14M-6-12H10", paper, 2.6);
  },
  email: (b) =>
    (b
      ? path("M-42-46L0-84L42-46Z", "#f4efdf") +
        path("M-31-70H31V-20H-31Z", white, 'stroke-width="2"') +
        path(
          "M0-42C-20-56-12-68 0-59C12-68 20-56 0-42Z",
          red,
          'stroke-width="2"',
        ) +
        path("M-42-46L0-20L42-46V0H-42Z", paper)
      : path("M-42-52Q0-54 42-52V0H-42Z", paper) +
        line("M-41-51L0-22L41-51") +
        dot(0, -22, 7, red)) + line("M-41-1L-12-27M41-1L12-27", ink, 1.8),
  github: (b) => drawProp("git-tidy", b),
  linkedin: (b) =>
    path("M-13-48V-59Q0-62 13-59V-48", "none", 'stroke-width="4"') +
    path("M-40-48Q0-51 40-48L41-1Q0 1-41-1Z", "#a56a48") +
    wash("M-40-47L-28-49L-26-1L-40-2Z", "url(#tiny-hatch)") +
    line("M-40-28Q0-18 40-28") +
    path("M-7-30H7V-16H-7Z", yellow, 'stroke-width="2"') +
    (b ? star(34, -66, 1) : ""),
  x: (b) =>
    path(
      "M-24-20C-34-22-40-30-46-32C-40-14-34-4-14-3H4C22-3 28-16 27-30C27-46 6-50 1-36C-2-26-14-20-24-20Z",
      "#7fb4dc",
    ) +
    path("M26-36L40-32L27-26Z", yellow, 'stroke-width="2"') +
    dot(14, -34, 3.2) +
    line("M-14-18Q-4-6 8-15") +
    line("M-4-3V0M5-3V0", ink, 2.4) +
    (b ? line("M44-42l8-6M47-32h10M44-22l8 6", red, 3) : ""),
};
