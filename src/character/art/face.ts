import {
  blue,
  dot,
  group,
  hair,
  ink,
  line,
  mirror,
  paper,
  path,
  place,
  red,
  shade,
  skin,
  wash,
  yellow,
} from "./draw";
import { star } from "./scenery";

/** Between his eyes, then a step to the right and one down: invisible points that tell where the head is on the screen and how it is turned. */
export const eyeMarks = [
  { x: 220, y: 142 },
  { x: 270, y: 142 },
  { x: 220, y: 192 },
] as const;
/** The middle of his right eye and of his left, as drawn. */
export const eyeCenters = [
  { x: 186, y: 142 },
  { x: 254, y: 142 },
] as const;

/** His head without hair, glasses or an expression, which goes into the empty .face group. */
export function portrait() {
  const ear =
    path("M147 135C135 123 119 133 127 151Q130 166 149 161", skin) +
    line("M132 143q1-8 9 2l-5 3 4 5", shade, 2.4);
  const stubble =
    wash(
      "M144 145Q151 165 167 177L178 184Q192 192 208 194L220 194L220 208Q200 207 183 195L157 176Q144 166 144 145Z",
      "#4f3a3c",
    ) +
    line(
      "M149 157l1 4M153 163l1 4M158 166l1 5M162 171l2 4M168 174l1 5M173 179l1 3M177 180l2 5M183 185l1 4M188 186l2 5M193 190l1 4M197 192l2 5M203 196l1 4M207 197l2 5M213 200l1 4M217 199l1 5",
      "#2b2126",
      1.6,
    ) +
    line(
      "M155 157l1 3M160 163l1 3M165 165l1 4M171 170l1 3M176 171l1 3M179 175l1 3M184 179l1 3M189 180l1 3M194 184l1 3M200 187l1 3M205 189l1 4M211 191l1 3M216 193l1 3",
      "#2b2126",
      1.38,
    );
  return (
    mirror(ear) +
    path(
      "M141 117Q138 48 222 49Q303 48 299 117L296 147Q295 164 282 177L251 199Q237 209 220 209Q202 209 188 199L157 176Q145 166 144 149Z",
      skin,
    ) +
    wash(
      "M144 109Q192 63 289 98L295 131Q281 107 258 104L249 115L222 102L211 116L198 102L170 115L154 125L149 140Z",
      "#e99b71",
    ) +
    mirror(
      wash("M155 162Q169 154 182 163Q176 172 162 169Z", "#f09276") +
        line("M163 167l2-4m4 6 3-5m3 4 2-4", "#c66b54", 1.3),
    ) +
    mirror(stubble) +
    line(
      "M156 175L188 199Q202 209 220 209Q237 209 251 199L281 177",
      ink,
      2.55,
    ) +
    group(
      eyeMarks
        .map(({ x, y }) => `<circle cx="${x}" cy="${y}" r="1"/>`)
        .join(""),
      'class="marks" fill="none" stroke="none"',
    ) +
    line("M213 190l2 3m1-3 2 4m2-4 1 3m3-3v3m3-4v2", "#2b2126", 1.8) +
    mirror(
      wash(
        "M185 176Q186 166 198 164Q206 162 220 165L220 169Q208 168 197 169Q189 170 185 176Z",
        "#342529",
      ) +
        line(
          "M188 169l-2 5m6-7-2 4m6-6-2 4m6-5-2 4m6-4-1 4m5-4-1 4m5-4-1 4m5-3v3",
          "#211a20",
          1.55,
        ),
    ) +
    '<g class="face"></g>' +
    path(
      "M219 144Q219 150 214 155Q216 160 226 158",
      "#eea174",
      'stroke-width="1.9"',
    )
  );
}

function heart(x: number, y: number, size = 1) {
  return place(
    path(
      "M0 10C-2 7-16-2-9-9Q-3-13 0-6Q5-13 10-8C15-2 5 6 0 10Z",
      "#f04855",
      'stroke="#a93648" stroke-width="1.6"',
    ) + line("M-7-5l2-2", paper, 1.8),
    `translate(${x} ${y}) scale(${size})`,
  );
}

export const moods = [
  "smile",
  "laugh",
  "wink",
  "surprised",
  "thinking",
  "sleepy",
  "smug",
  "focused",
  "love",
  "sad",
  "dizzy",
  "silly",
  "calm",
  "sip",
] as const;
export type Mood = (typeof moods)[number];

/** How far his head leans with each mood, in degrees. */
export const lean: Partial<Record<Mood, number>> = {
  thinking: -4,
  sleepy: 6,
  surprised: -1,
  smug: 3,
  love: 3,
  silly: -5,
  laugh: -2,
  sad: 4,
  dizzy: 5,
};

/** `still` is the white and stays put. `pupil` is drawn in the middle of the eye and follows you. */
interface Eye {
  still: string;
  pupil: string;
  /** How far the pupil can go, sideways and up or down, before it would leave the eye. */
  reach: readonly [number, number];
  /** Where the pupil is when nothing has his attention. */
  rest?: readonly [number, number];
  /** An upper lid over the pupil. It opens as he looks up. */
  lid?: string;
}

const gleam =
  wash("M179 142c0-14 14-14 14 0 0 14-14 14-14 0Z", "#27212c") +
  dot(188, 138, 2.3, "#fff") +
  dot(184, 147, 1.3, "#ab7356");
const bead = dot(186, 142, 8) + dot(188, 139, 2.4, paper);
const shut = (d: string, width: number): Eye => ({
  still: line(d, ink, width),
  pupil: "",
  reach: [0, 0],
});
const open: Eye = { still: "", pupil: gleam, reach: [9, 6.5] };
const closed = shut("M172 141q13 13 27 0", 3.8);
const happy = shut("M173 147q12-19 26-1", 4.2);
const squeezed = shut("M177 134l20 9-19 7", 3.9);
const swirl = shut(
  "M199 149C192 161 169 154 173 139S200 126 197 141S180 151 181 142Q183 135 189 141",
  3.2,
);
const wide: Eye = {
  still: path(
    "M171 143C170 123 201 124 201 143C202 161 170 160 171 143Z",
    paper,
    'stroke-width="2.1"',
  ),
  pupil: dot(186, 142, 5.4) + dot(188, 140, 1.6, paper),
  reach: [8, 8],
};
const narrowed = path(
  "M172 142C172 130 200 130 200 142C200 154 172 154 172 142Z",
  paper,
  'stroke-width="1.6"',
);
const half: Eye = {
  still: narrowed,
  pupil: dot(186, 142, 5),
  reach: [8, 4.6],
  lid: wash("M170 126H202V139H170Z", skin) + line("M171 139h29", ink, 3.8),
};
const grim: Eye = {
  still: narrowed,
  pupil: dot(186, 142, 5.2),
  reach: [8, 4.6],
  lid:
    wash("M169 124H203V139.5L171 135.5Z", skin) +
    line("M171 135.5l30 4", ink, 3.8),
};
const up: Eye = {
  still: "",
  pupil: bead,
  reach: [9, 7],
  rest: [-4, -4],
};
const lowered: Eye = { still: "", pupil: bead, reach: [9, 7], rest: [0, 4] };
const smitten: Eye = {
  still: "",
  pupil: heart(186, 142, 1.22),
  reach: [7, 5],
};

const grin =
  path(
    "M192 173Q220 176 248 172Q241 187 221 187Q202 187 192 173Z",
    "#6e323c",
    'stroke-width="2.2"',
  ) +
  wash("M195 174Q219 177 246 173L242 178Q217 184 200 178Z", "#fffdf7") +
  wash("M210 184Q220 181 232 184Q221 188 210 184", "#ff9078");
const round =
  path(
    "M211 180c-1-12 18-13 19-1 0 13-19 14-19 1Z",
    "#552d37",
    'stroke-width="2"',
  ) + wash("M214 184q5-6 13-1-5 8-13 1", "#f69782");
const wideOpen =
  path(
    "M190 172Q217 175 249 171Q243 194 220 194Q197 194 190 172Z",
    "#673241",
    'stroke-width="2.4"',
  ) +
  wash("M193 173Q217 176 246 172L242 179Q218 183 197 178Z", paper) +
  wash("M206 189Q219 179 235 189Q220 197 206 189", "#ff847a");
const tears = mirror(
  wash("M164 162q6 8 3 14c-6 6-14 0-3-14", "#81c9ec") +
    dot(163, 174, 1.7, paper),
);

interface Expression {
  /** His right eye, on the left of the drawing. */
  left: Eye;
  /** Drawn on the left too, then reflected. The same as `left` unless given. */
  right?: Eye;
  mouth: string;
  /** Degrees each brow turns. */
  brows: number;
  /** Both brows turn the same way instead of mirroring each other. */
  crooked?: boolean;
  /** The pupils keep their own highlight side, so both eyes look the same way. */
  parallel?: boolean;
  tears?: string;
}

const expressions: Record<Mood, Expression> = {
  smile: { left: open, mouth: grin, brows: 0, parallel: true },
  laugh: { left: happy, mouth: wideOpen, brows: -9 },
  wink: {
    left: squeezed,
    right: open,
    mouth: line("M199 176q20 16 43-3", ink, 3.2),
    brows: 10,
    parallel: true,
  },
  surprised: { left: wide, mouth: round, brows: -10, parallel: true },
  thinking: {
    left: up,
    mouth: line("M204 180q8-2 17 0q4 1 7-2", ink, 3.3),
    brows: -9,
    crooked: true,
    parallel: true,
  },
  sleepy: {
    left: closed,
    mouth: place(round, "translate(77 56) scale(.65 .7)"),
    brows: 4,
  },
  smug: {
    left: half,
    mouth: line("M203 179q20 5 36-6m-2-2 4 5", ink, 3.1),
    brows: 13,
    crooked: true,
  },
  focused: {
    left: grim,
    mouth: line("M203 179q18 2 34-1", ink, 3.1),
    brows: 4,
  },
  love: { left: smitten, mouth: wideOpen, brows: -7 },
  sad: {
    left: lowered,
    mouth: line("M200 182q19-16 40 0", ink, 3.6),
    brows: -19,
    parallel: true,
    tears,
  },
  dizzy: { left: swirl, mouth: round, brows: -10 },
  silly: {
    left: squeezed,
    right: happy,
    mouth:
      line("M198 175q21 13 44-1", ink, 3.3) +
      path(
        "M213 181Q214 197 226 195Q239 194 237 177Z",
        "#f28480",
        'stroke-width="2"',
      ) +
      line("M224 181l1 5", "#bf5551", 1.8),
    brows: 10,
  },
  calm: {
    left: open,
    mouth: line("M202 177q17 9 35-1", ink, 3.2),
    brows: -3,
    parallel: true,
  },
  sip: { left: happy, mouth: line("M204 178q16 7 32-1", ink, 3.2), brows: -6 },
};
const flip = "translate(440 0) scale(-1 1)";

/**
 * Both eyes of a mood. Laughing, winking and the like shut them, which is fine
 * for a moment. `watching` keeps the rest of the face and opens the eyes.
 */
export function eyesOf(mood: Mood, watching = false): readonly [Eye, Eye] {
  const { left, right = left } = expressions[mood];
  const opened = (eye: Eye) => (watching && !eye.pupil ? open : eye);
  return [opened(left), opened(right)];
}
export const shutsEyes = (mood: Mood) =>
  eyesOf(mood).some(({ pupil }) => !pupil);

/** Mouth, brows and eyes for a mood. */
export function face(mood: Mood, watching = false) {
  const { mouth, brows, crooked, parallel, tears = "" } = expressions[mood];
  const [left, right] = eyesOf(mood, watching);
  const see = ({ rest: [x, y] = [0, 0] }: Eye, pupil: string) =>
    group(pupil, `class="see" transform="translate(${x} ${y})"`);
  const lid = (art = "") => art && group(art, 'class="lid"');
  const same = parallel || (watching && shutsEyes(mood));
  const eyes =
    left.still +
    place(right.still, flip) +
    see(left, left.pupil) +
    see(right, place(right.pupil, same ? "translate(68 0)" : flip)) +
    lid(left.lid) +
    place(lid(right.lid), flip);
  const brow = wash(
    "M159 119Q167 111 182 111Q198 111 204 118Q205 122 199 120Q179 114 159 119Z",
    hair,
  );
  return (
    mouth +
    place(brow, `rotate(${brows} 183 116)`) +
    place(brow, `${flip} rotate(${crooked ? -brows : brows} 183 116)`) +
    group(eyes, 'class="eyes"') +
    tears
  );
}

/** A small doodle beside his head, drawn around 0,0. Only for reactions, never for how he sits by default. */
export function doodle(name: Mood | ""): string {
  const z = (x: number, y: number, n: number) =>
    place(
      line("M-10-9H8L-9 10H9", "#6d8bdb", 3.4),
      `translate(${x} ${y}) rotate(-14) scale(${n})`,
    );
  const ha = (x: number, y: number) =>
    place(
      line("M0 0v19M12-1v20M0 9h11m7 9 7-19 8 18m-12-5h10", red, 3.6),
      `translate(${x} ${y}) rotate(-20)`,
    );
  const doodles: Partial<Record<Mood, string>> = {
    laugh: ha(-26, -12) + ha(-9, 18),
    surprised: line("M14 8l-25-5M20-8l-15-20M30-18l-2-20", red, 4.2),
    sleepy: z(16, 20, 0.7) + z(-3, -4, 0.92) + z(-24, -35, 1.2),
    love: heart(10, 8, 1.55) + heart(-16, -20, 0.95),
    wink: star(8, 16, 1.25),
    dizzy: path("M0-36L-17 7L-2 4L-8 29L22-12L8-10L20-34Z", yellow),
    silly: line("M14 8l-25-5M20-8l-15-20M30-18l-2-20", red, 4.2),
    sad: line("M-16-6Q-7-14 0-5T17-5M-12 5Q-3-3 5 5T19 5", blue, 4),
  };
  return (name && doodles[name]) || "";
}
