// Builds the QR codes the essay's widgets draw. Cut down from the solver in
// https://github.com/iarmankhan/doodle-qr to the two sizes the essay uses, both
// with one block and error correction level L.

export const QR_LINK = "https://qr.arman.wtf";

// data and ec are chunks (codewords): how many hold data and how many are for repair.
const VERSIONS = {
  2: { size: 25, data: 34, ec: 10 },
  4: { size: 33, data: 80, ec: 20 },
} as const;
type Version = keyof typeof VERSIONS;

const MASKS = [
  (x: number, y: number) => (x + y) % 2 === 0,
  (_x: number, y: number) => y % 2 === 0,
];

export interface QrCode {
  size: number;
  /** modules[y][x] is true for dark. */
  modules: boolean[][];
  /** Which bit a module carries, counted along the zigzag, or -1 for one that carries none. */
  bits: number[][];
}

const EXP: number[] = [];
const LOG: number[] = [];
for (let i = 0, v = 1; i < 255; i++) {
  EXP[i] = v;
  LOG[v] = i;
  v <<= 1;
  if (v & 256) v ^= 0x11d;
}
const mul = (a: number, b: number) =>
  a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0;

/** The repair chunks for some data: the remainder of a Reed-Solomon division. */
function repairs(data: number[], count: number) {
  let generator = [1];
  for (let i = 0; i < count; i++) {
    const next = [...generator, 0];
    generator.forEach((g, j) => {
      next[j + 1] ^= mul(g, EXP[i]);
    });
    generator = next;
  }
  const rest = new Array<number>(count).fill(0);
  for (const byte of data) {
    const factor = byte ^ (rest.shift() ?? 0);
    rest.push(0);
    for (let j = 0; j < count; j++) rest[j] ^= mul(generator[j + 1], factor);
  }
  return rest;
}

/** The modules every code of this size has, and the zigzag order of all the others. */
function layout(size: number, mask: number) {
  const fixed = Array.from({ length: size }, () =>
    new Array<boolean | null>(size).fill(null),
  );
  const set = (x: number, y: number, dark: boolean) => {
    if (x >= 0 && y >= 0 && x < size && y < size) fixed[y][x] = dark;
  };
  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  const rings = (cx: number, cy: number, reach: number, light: number[]) => {
    for (let dy = -reach; dy <= reach; dy++)
      for (let dx = -reach; dx <= reach; dx++) {
        const ring = Math.max(Math.abs(dx), Math.abs(dy));
        set(cx + dx, cy + dy, !light.includes(ring));
      }
  };
  rings(3, 3, 4, [2, 4]);
  rings(size - 4, 3, 4, [2, 4]);
  rings(3, size - 4, 4, [2, 4]);
  rings(size - 7, size - 7, 2, [1]);

  const info = (1 << 3) | mask; // 01 is level L
  let rest = info;
  for (let i = 0; i < 10; i++) rest = (rest << 1) ^ ((rest >> 9) * 0x537);
  const format = ((info << 10) | rest) ^ 0x5412;
  const bit = (i: number) => ((format >> i) & 1) === 1;
  for (let i = 0; i <= 5; i++) set(8, i, bit(i));
  set(8, 7, bit(6));
  set(8, 8, bit(7));
  set(7, 8, bit(8));
  for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
  for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
  for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
  set(8, size - 8, true);

  const order: [number, number][] = [];
  for (let right = size - 1, up = true; right > 0; right -= 2, up = !up) {
    if (right === 6) right = 5;
    for (let i = 0; i < size; i++) {
      const y = up ? size - 1 - i : i;
      for (const x of [right, right - 1])
        if (fixed[y][x] === null) order.push([x, y]);
    }
  }
  return { fixed, order };
}

/** Lays data out as a code. `wrong` replaces whole chunks after the repairs are worked out. */
function build(
  version: Version,
  mask: 0 | 1,
  data: number[],
  wrong: ReadonlyMap<number, number> = new Map(),
): QrCode {
  const { size, ec } = VERSIONS[version];
  const chunks = [...data, ...repairs(data, ec)];
  wrong.forEach((value, chunk) => {
    chunks[chunk] = value;
  });
  const { fixed, order } = layout(size, mask);
  const modules = fixed.map((row) => row.map((dark) => dark === true));
  const bits = fixed.map((row) => row.map(() => -1));
  order.forEach(([x, y], i) => {
    const inUse = i < chunks.length * 8;
    const on = inUse && ((chunks[i >> 3] >> (7 - (i & 7))) & 1) === 1;
    modules[y][x] = on !== MASKS[mask](x, y);
    if (inUse) bits[y][x] = i;
  });
  return { size, modules, bits };
}

/** What every ordinary generator puts after the link. */
const fill = (data: number[], length: number) => {
  const filler = Array.from({ length: length - data.length }, (_, i) =>
    i % 2 ? 0x11 : 0xec,
  );
  return [...data, ...filler];
};

// ---- The small code of steps 1 to 4 ---------------------------------------

/** The chunks that carry the link and its end marker. The free ones follow, then the repairs. */
export const LINK_CHUNKS = 22;
export const DATA_CHUNKS = VERSIONS[2].data;
export const ALL_CHUNKS = DATA_CHUNKS + VERSIONS[2].ec;

export function linkData() {
  const bytes = [...new TextEncoder().encode(QR_LINK)];
  // 4 bits for "bytes follow", 8 for how many, the link, and 4 zeros to end it.
  const hex = `4${[bytes.length, ...bytes].map((b) => b.toString(16).padStart(2, "0")).join("")}0`;
  const data = (hex.match(/../g) ?? []).map((pair) => parseInt(pair, 16));
  return fill(data, DATA_CHUNKS);
}

export const buildSmall = (data = linkData()) => build(2, 0, data);

// ---- The code under the doodle --------------------------------------------

// What the app's solver chose for doodle-qr-still-scans.svg, read back from the drawing.
const SOLVED =
  "20a31aa65463dd4aded9354ecf82a50030f98cd4ff65f579333b3884d4154df4a005464e67185e884700b986778cd747d7cd6baa6b919a459ba8c7d3279d1e6e59e6d66095b89a821f672bd1505524e2";
/** The chunks it got wrong on purpose, and what it put there. */
const SPENT = new Map([
  [0, 198],
  [1, 73],
  [6, 247],
  [9, 244],
  [13, 254],
]);
const SOLVED_DATA = (SOLVED.match(/../g) ?? []).map((pair) =>
  parseInt(pair, 16),
);
/** The link and its end marker take this many bits. */
const PAGE_LINK_BITS = 127;
export const PAGE_FREE_BITS = VERSIONS[4].data * 8 - PAGE_LINK_BITS;

const PLAIN_DATA = fill(
  SOLVED_DATA.slice(0, 16).map((byte, i) => (i === 15 ? byte & 0xfe : byte)),
  VERSIONS[4].data,
);

/** The free bits in a scattered order, so the change is spread over the whole code. 7919 is prime. */
const PAGE_ORDER = Array.from(
  { length: PAGE_FREE_BITS },
  (_, i) => PAGE_LINK_BITS + ((i * 7919) % PAGE_FREE_BITS),
);

/**
 * The code under the doodle, with this many of its free bits set the way the app chose
 * and the rest as an ordinary generator leaves them. It opens the link at every count.
 */
export function buildPage(chosen: number) {
  const data = [...PLAIN_DATA];
  for (const i of PAGE_ORDER.slice(0, chosen)) {
    const bit = 1 << (7 - (i & 7));
    data[i >> 3] = (data[i >> 3] & ~bit) | (SOLVED_DATA[i >> 3] & bit);
  }
  return build(4, 1, data, chosen >= PAGE_FREE_BITS ? SPENT : undefined);
}
