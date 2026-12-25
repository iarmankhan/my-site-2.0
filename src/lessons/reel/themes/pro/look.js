// Pro: an inspector. Neutral surfaces, hairlines, JetBrains Mono, and colour only where it ties a token in the code to
// what that token does on the stage. Two schemes, dark and light (?scheme=light), from one set of names.
import { INTER, photo } from './assets.js';

export const NAME = 'pro';

export const SCHEME = new URLSearchParams(globalThis.location?.search).get('scheme') === 'light' ? 'light' : 'dark';

const SCHEMES = {
  dark: {
    page: '#0b0b0c', pane: '#141416', surface: '#232326', raised: '#161618', rule: '#2b2b2e', edge: '#3a3a3e',
    ink: '#f1f1ef', soft: '#b4b4b2', quiet: '#8a8a89', faint: '#66666a', selection: '#34353f',
    hues: { violet: '#a3adff', green: '#93d18f', amber: '#e6bd78', wrong: '#ff8073' },
    tint: 0.17, light: 'dusk',
  },
  light: {
    page: '#f0f0ee', pane: '#e6e6e3', surface: '#ffffff', raised: '#ffffff', rule: '#e1e1de', edge: '#cdcdc9',
    ink: '#191918', soft: '#50504e', quiet: '#6e6e6b', faint: '#93938f', selection: '#dcdef0',
    hues: { violet: '#3f4bc4', green: '#26733b', amber: '#8a5a00', wrong: '#c4301f' },
    tint: 0.2, light: 'day',
  },
};
export const COLORS = SCHEMES[SCHEME];
/** Three photographs, see photo/make.mjs. */
export const PHOTOS = Object.fromEntries(['ridge', 'cliff', 'mesa'].map((scene) => [scene, photo(`${scene}-${COLORS.light}`)]));
export const IMAGES = Object.values(PHOTOS);
/** Handed to look.css, so that every colour is written down once. */
export const VARS = Object.fromEntries(Object.entries({ ...COLORS, ...COLORS.hues }).filter(([, value]) => typeof value === 'string' && value[0] === '#').map(([name, value]) => [`--${name}`, value]));

/** violet, green and amber each belong to one thing for a whole film; wrong is only for what is not as it should be. */
export const HUES = { ...COLORS.hues, ink: COLORS.ink, soft: COLORS.soft, quiet: COLORS.quiet, faint: COLORS.faint };

/** In the code, only what the lesson is about has a colour. The rest is tone. */
export const SYNTAX = {
  selector: { color: COLORS.ink, weight: 600 },
  property: { color: COLORS.soft, weight: 400 },
  value: { color: COLORS.ink, weight: 500 },
  call: { color: COLORS.soft, weight: 400 },
  punctuation: { color: COLORS.quiet, weight: 400 },
  at: { color: COLORS.ink, weight: 600 },
  ghost: { color: COLORS.faint, weight: 400 },
  owned: { weight: 600 },
};

/** The type the probe lays the concept's HTML out in; the same as #film in look.css, so that lines break alike. */
export const PROBE = `@font-face { font-family: Inter; src: url(${INTER}); font-weight: 100 900; }
  body { margin: 0; font-family: Inter; font-weight: 500; letter-spacing: -0.011em; text-rendering: geometricPrecision; -webkit-font-smoothing: antialiased; }`;
export const PROBE_FONT = '500 34px Inter';

export const FONTS = ['400 34px JetBrains', '600 34px JetBrains', '500 34px Inter', '600 34px Inter'];

/**
 * Canvas pixels. The phone rule: at 390px wide the canvas is 0.36 of this, so nothing to read is under 32. The editor
 * is `steady`: as tall as the film's longest code all the way through. Browser support sits in its title bar and the
 * watermark on its last row, where there is only ever a closing brace, so nothing on screen moves for layout.
 */
export const LAYOUT = {
  left: 48, width: 984, centre: 675, gap: 28, pills: 0, support: 13,
  editor: { char: 20.4, line: 50, bar: 64, top: 16, bottom: 18, gutter: 74, right: 14, steady: true },
  smallest: 32,
};

const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const isHue = (value) => typeof value === 'string' && value in HUES;
export const hueRgb = (name) => channels(HUES[name]);
/** A hue name, a hex colour or an rgb() string becomes something CSS accepts. */
export const ink = (hue) => HUES[hue] ?? hue;
/** A hue as a wash over a surface: the way a row or a line is marked. */
export const wash = (hue, amount) => `${HUES[hue]}${Math.round(amount * 255).toString(16).padStart(2, '0')}`;
export const letters = ink;
export const on = () => COLORS.page;

/** The number being scrubbed is an input in focus: an outline in its hue, never a filled chip. */
export const CHIP = {
  text: ink,
  pad: 4,
  box: (hue, held) => `background:${COLORS.raised};box-shadow:inset 0 0 0 ${held ? 3 : 2}px ${held ? ink(hue) : COLORS.edge}`,
};

const TRACK = 372;
const along = (value, [least, most]) => ((value - least) / (most - least)) * TRACK;
/** A slider that unfolds at the end of the line. It starts right of every line of code, so the pointer is never on words. */
export const SCRUBBER = {
  column: 22,
  at: ({ value, range }) => along(value, range),
  markup({ value, range, marks, hue }) {
    const x = along(value, range).toFixed(2);
    const ticks = marks.map((mark) => `<path d="M${along(mark.at, range)} -13V13" stroke="${ink(mark.hue)}" stroke-width="3"/>`).join('');
    return `<path d="M0 0H${TRACK}" stroke="${COLORS.edge}" stroke-width="4" stroke-linecap="round"/>${ticks}<path d="M0 0H${x}" stroke="${ink(hue)}" stroke-width="4" stroke-linecap="round"/><circle cx="${x}" r="11" fill="${COLORS.raised}" stroke="${ink(hue)}" stroke-width="4"/>`;
  },
};

const arrow = (x, y) => `<path transform="translate(${x} ${y})" d="M0 0V31L7.6 24.2L12.4 35.2L17.6 33L12.8 22.2H22.6Z" fill="#111" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/>`;
/** The tip is at (20, 14) for the arrow and at (36, 36) while it drags; it stays an arrow, just under the knob. */
export const CURSORS = { arrow: arrow(20, 14), resize: arrow(38, 40) };
