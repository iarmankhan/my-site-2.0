// Takes the doodle at the top of the essay apart, so that a slider can draw it bit by bit.

import { buildPage, PAGE_FREE_BITS, type QrCode } from "@/lib/qr-code";
import { drawCode, INK, inModules, isMarker, PAPER } from "@/lib/qr-picture";

export const DOODLE = "/assets/doodle-qr-still-scans.svg";
/** The app leaves this margin around a doodle, and draws dots this wide. */
export const DOODLE_QUIET = 3;
export const DOODLE_SIZE = 33;
const DOT = 0.52;

export interface Doodle {
  /** The pen lines in drawing order. */
  strokes: { d: string; path: Path2D; width: number }[];
  /** White holes that keep the lines off light modules. */
  bites: Path2D;
  /** Dark modules that no line covers. */
  dots: Path2D;
  ring: Path2D;
  ringWidth: number;
  ringDots: Path2D;
}

export async function loadDoodle(): Promise<Doodle> {
  const response = await fetch(DOODLE);
  if (!response.ok) throw new Error(`The doodle answered ${response.status}`);
  const svg = new DOMParser().parseFromString(
    await response.text(),
    "image/svg+xml",
  );
  const d = (path: Element) => path.getAttribute("d") ?? "";
  const width = (path: Element) => Number(path.getAttribute("stroke-width"));
  const [, bites, dots, ring, ringDots] = svg.querySelectorAll("svg > path");
  if (!ringDots) throw new Error("The doodle has changed shape");
  return {
    strokes: [...svg.querySelectorAll("g > path")].flatMap((path) =>
      d(path)
        .split(/(?=M)/)
        .map((line) => ({
          d: line,
          path: new Path2D(line),
          width: width(path),
        })),
    ),
    bites: new Path2D(d(bites)),
    dots: new Path2D(d(dots)),
    ring: new Path2D(d(ring)),
    ringWidth: width(ring),
    ringDots: new Path2D(d(ringDots)),
  };
}

/** Where the slider changes from one stage to the next, 0 to 100. */
const CHOSEN = 40;
const SHRUNK = 60;

export type Stage =
  | { name: "plain" }
  | { name: "choosing"; chosen: number }
  | { name: "chosen" }
  | { name: "shrinking"; dot: number }
  | { name: "drawing"; share: number }
  | { name: "done" };

export function stageAt(position: number): Stage {
  if (position <= 0) return { name: "plain" };
  if (position < CHOSEN)
    return {
      name: "choosing",
      chosen: Math.round((position / CHOSEN) * PAGE_FREE_BITS),
    };
  if (position === CHOSEN) return { name: "chosen" };
  if (position <= SHRUNK)
    return {
      name: "shrinking",
      dot: 1 - ((1 - DOT) * (position - CHOSEN)) / (SHRUNK - CHOSEN),
    };
  if (position < 100)
    return { name: "drawing", share: (position - SHRUNK) / (100 - SHRUNK) };
  return { name: "done" };
}

function drawCorner(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  round: number,
) {
  const square = (inset: number, radius: number, colour: string) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.roundRect(
      x + inset,
      y + inset,
      7 - 2 * inset,
      7 - 2 * inset,
      radius * round,
    );
    ctx.fill();
  };
  square(0, 0.85, INK);
  square(1, 0.55, PAPER);
  square(2, 0.4, INK);
}

/** Part of the drawing on top of the code's dots. All of it is the doodle exactly as the app saved it. */
function drawLines(
  canvas: HTMLCanvasElement,
  { size, modules }: QrCode,
  doodle: Doodle,
  share: number,
) {
  const ctx = inModules(canvas, DOODLE_QUIET);
  ctx.fillStyle = PAPER;
  ctx.fillRect(
    -DOODLE_QUIET,
    -DOODLE_QUIET,
    size + 2 * DOODLE_QUIET,
    size + 2 * DOODLE_QUIET,
  );
  ctx.strokeStyle = INK;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const drawn = Math.round(share * doodle.strokes.length);
  for (const { path, width } of doodle.strokes.slice(0, drawn)) {
    ctx.lineWidth = width;
    ctx.stroke(path);
  }
  ctx.fillStyle = PAPER;
  ctx.fill(doodle.bites);
  ctx.fillStyle = INK;
  if (share === 1) ctx.fill(doodle.dots);
  else
    modules.forEach((row, y) =>
      row.forEach((dark, x) => {
        if (!dark || isMarker(size, x, y)) return;
        ctx.beginPath();
        ctx.arc(x + 0.5, y + 0.5, DOT / 2, 0, 2 * Math.PI);
        ctx.fill();
      }),
    );
  drawCorner(ctx, 0, 0, share);
  drawCorner(ctx, size - 7, 0, share);
  drawCorner(ctx, 0, size - 7, share);
  ctx.lineWidth = doodle.ringWidth;
  ctx.stroke(doodle.ring);
  ctx.fillStyle = INK;
  ctx.fill(doodle.ringDots);
}

/** Draws a stage. The pen lines have to wait until the doodle has loaded. */
export function drawStage(
  canvas: HTMLCanvasElement,
  stage: Stage,
  doodle: Doodle | null,
) {
  const quiet = DOODLE_QUIET;
  switch (stage.name) {
    case "plain":
      return drawCode(canvas, buildPage(0), { quiet });
    case "choosing":
      return drawCode(canvas, buildPage(stage.chosen), { quiet });
    case "chosen":
      return drawCode(canvas, buildPage(PAGE_FREE_BITS), { quiet });
    case "shrinking":
      return drawCode(canvas, buildPage(PAGE_FREE_BITS), {
        quiet,
        dot: stage.dot,
      });
    case "drawing":
    case "done": {
      const code = buildPage(PAGE_FREE_BITS);
      if (!doodle) return drawCode(canvas, code, { quiet, dot: DOT });
      return drawLines(
        canvas,
        code,
        doodle,
        stage.name === "done" ? 1 : stage.share,
      );
    }
    default: {
      const _exhaustive: never = stage;
      throw new Error(`Unhandled stage: ${_exhaustive}`);
    }
  }
}
