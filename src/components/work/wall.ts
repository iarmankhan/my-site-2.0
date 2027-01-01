import { pieces } from "@/data/work";

/** A place on the wall. The wall has no end, so these go on in every direction, also below zero. */
export interface Cell {
  col: number;
  row: number;
}

/** From one picture to the next, in widths of a picture. */
const ACROSS = 1.19;
const DOWN = 1.09;
/** How far each row is moved along, in columns, so that nothing lines up. */
const SHIFTS = [0, 0.46, 0.14, 0.62];

const mod = (n: number, by: number) => ((n % by) + by) % by;

/**
 * Every row goes through all the pieces in order, and each row starts this many
 * pieces further than the one above it. Of all the ways to do that, this is the one where
 * the copies of a piece are furthest apart.
 */
function furthestApart(count: number) {
  let best = 0;
  let furthest = 0;
  const rows = Math.ceil(Math.sqrt(count)) + 2;
  for (let skip = 0; skip < count; skip++) {
    let nearest = count * ACROSS;
    for (let row = 1; row <= rows; row++) {
      const col = mod(skip * row, count);
      nearest = Math.min(
        nearest,
        Math.hypot(Math.min(col, count - col) * ACROSS, row * DOWN),
      );
    }
    if (nearest > furthest + 0.001) [best, furthest] = [skip, nearest];
  }
  return best;
}
const SKIP = furthestApart(pieces.length);

/** Which piece hangs there. */
export const pieceIn = ({ col, row }: Cell) =>
  mod(col + row * SKIP, pieces.length);

export const isSame = (a: Cell, b: Cell) => a.col === b.col && a.row === b.row;

/** From -1 to 1, and always the same for one place. */
function chance({ col, row }: Cell, salt: number) {
  let n =
    Math.imul(col, 374761393) + Math.imul(row, 668265263) + salt * 97_001_177;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 2 ** 31 - 1;
}

/** Where the middle of a picture is, in widths of a picture from the first one. Nobody hangs them straight. */
export function hook(cell: Cell) {
  return {
    x:
      (cell.col + SHIFTS[mod(cell.row, SHIFTS.length)]) * ACROSS +
      chance(cell, 1) * 0.025,
    y: cell.row * DOWN + chance(cell, 2) * 0.035,
    lean: chance(cell, 3) * 1.3,
  };
}

const rowAt = (y: number) => Math.round(y / DOWN);
const colAt = (x: number, row: number) =>
  Math.round(x / ACROSS - SHIFTS[mod(row, SHIFTS.length)]);

/** The picture nearest to a spot, in widths of a picture. A strip is only the first row. */
export function cellAt(x: number, y: number, strip: boolean): Cell {
  const middle = strip ? 0 : rowAt(y);
  let best = { col: colAt(x, middle), row: middle };
  if (strip) return best;
  let nearest = Infinity;
  for (const row of [middle - 1, middle, middle + 1]) {
    const cell = { col: colAt(x, row), row };
    const spot = hook(cell);
    // They are wider than they are high.
    const gap = Math.hypot(spot.x - x, (spot.y - y) * 1.2);
    if (gap < nearest) [best, nearest] = [cell, gap];
  }
  return best;
}

/** The copy of a piece that is nearest to a spot. */
export function copyNear(
  piece: number,
  x: number,
  y: number,
  strip: boolean,
): Cell {
  const count = pieces.length;
  const middle = strip ? 0 : rowAt(y);
  const reach = strip ? 0 : Math.ceil(Math.sqrt(count)) + 1;
  let best = { col: piece, row: 0 };
  let nearest = Infinity;
  for (let row = middle - reach; row <= middle + reach; row++) {
    const first = mod(piece - row * SKIP, count);
    const col = first + Math.round((colAt(x, row) - first) / count) * count;
    const spot = hook({ col, row });
    const gap = Math.hypot(spot.x - x, spot.y - y);
    if (gap < nearest) [best, nearest] = [{ col, row }, gap];
  }
  return best;
}

/** Everything that hangs between two corners. */
export function cellsIn(
  left: number,
  top: number,
  right: number,
  bottom: number,
  strip: boolean,
) {
  const cells: Cell[] = [];
  const [from, to] = strip ? [0, 0] : [rowAt(top), rowAt(bottom)];
  for (let row = from; row <= to; row++)
    for (let col = colAt(left, row); col <= colAt(right, row); col++)
      cells.push({ col, row });
  return cells;
}

/** What is there before the size of the room is known. */
export function cellsAround(cell: Cell) {
  const { x, y } = hook(cell);
  return cellsIn(x - 2 * ACROSS, y - DOWN, x + 3 * ACROSS, y + 2 * DOWN, false);
}
