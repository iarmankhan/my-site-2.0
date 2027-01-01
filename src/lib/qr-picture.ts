// Draws the essay's QR codes on a canvas, and reads them back with a real decoder.

import { QR_LINK, type QrCode } from "@/lib/qr-code";

export const INK = "#1d2421";
export const PAPER = "#ffffff";

/** Blank modules around a code. */
export const QUIET = 4;
/** Canvas pixels to a module. The decoder gets a copy at half of that. */
const SCALE = 20;

export const pixels = (size: number, quiet = QUIET) =>
  (size + 2 * quiet) * SCALE;

function context(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("This browser has no 2D canvas");
  return ctx;
}

/** A context that measures in modules, with 0, 0 at the code's corner. */
export function inModules(canvas: HTMLCanvasElement, quiet = QUIET) {
  const ctx = context(canvas);
  ctx.setTransform(SCALE, 0, 0, SCALE, quiet * SCALE, quiet * SCALE);
  return ctx;
}

/** The three corners and the small square, which scanners use to find the code. */
export function isMarker(size: number, x: number, y: number) {
  const far = size - 7;
  const small = size - 9;
  return (
    (x < 7 && y < 7) ||
    (x >= far && y < 7) ||
    (x < 7 && y >= far) ||
    (x >= small && x < small + 5 && y >= small && y < small + 5)
  );
}

export interface Tint {
  dark: string;
  light: string;
}

/**
 * Draws a code. `dot` is how wide the ordinary dark modules are, 0 to 1, and `tint`
 * can give a module its own pair of colours.
 */
export function drawCode(
  canvas: HTMLCanvasElement,
  { size, modules }: QrCode,
  {
    dot = 1,
    quiet = QUIET,
    tint,
  }: {
    dot?: number;
    quiet?: number;
    tint?: (x: number, y: number) => Tint | null;
  } = {},
) {
  const ctx = inModules(canvas, quiet);
  ctx.fillStyle = PAPER;
  ctx.fillRect(-quiet, -quiet, size + 2 * quiet, size + 2 * quiet);
  modules.forEach((row, y) =>
    row.forEach((dark, x) => {
      const colours = tint?.(x, y);
      if (!dark && !colours) return;
      ctx.fillStyle = dark ? (colours?.dark ?? INK) : (colours?.light ?? PAPER);
      const width = isMarker(size, x, y) ? 1 : dot;
      const gap = (1 - width) / 2;
      ctx.beginPath();
      // Squares turn into round dots as they shrink.
      ctx.roundRect(
        x + gap,
        y + gap,
        width,
        width,
        Math.min(width / 2, 1 - width),
      );
      ctx.fill();
    }),
  );
}

/** Draws a dab of the eraser or the marker, joined to the last one. */
export function paint(
  canvas: HTMLCanvasElement,
  tool: "eraser" | "marker",
  width: number,
  from: [number, number],
  to: [number, number],
) {
  const ctx = inModules(canvas);
  const colour = tool === "eraser" ? PAPER : INK;
  ctx.fillStyle = colour;
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(...from);
  ctx.lineTo(...to);
  ctx.stroke();
  // A line of no length draws nothing, so a single dab needs its own dot.
  ctx.beginPath();
  ctx.arc(...to, width / 2, 0, 2 * Math.PI);
  ctx.fill();
}

function copy(source: HTMLCanvasElement, side: number) {
  const canvas = document.createElement("canvas");
  canvas.width = side;
  canvas.height = side;
  const ctx = context(canvas);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, side, side);
  return canvas;
}

/** Smears the picture, like a camera that hasn't focused. Averages copies because Safari lacks ctx.filter. */
export function blur(canvas: HTMLCanvasElement) {
  const sharp = copy(canvas, canvas.width);
  const ctx = context(canvas);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const step = SCALE / 8;
  let drawn = 0;
  for (let y = -2; y <= 2; y++)
    for (let x = -2; x <= 2; x++) {
      ctx.globalAlpha = 1 / ++drawn;
      ctx.drawImage(sharp, x * step, y * step);
    }
  ctx.globalAlpha = 1;
}

/** Whether a canvas reads as the link. */
export type QrReader = (canvas: HTMLCanvasElement) => boolean;

/** Gets the decoder. It is 250 KB of source, so it only loads once a widget is close to the screen. */
export async function loadReader(): Promise<QrReader> {
  const { default: jsQR } = await import("@/vendor/jsqr/jsQR.cjs");
  return (canvas) => {
    const side = canvas.width / 2;
    const { data } = context(copy(canvas, side)).getImageData(0, 0, side, side);
    const found = jsQR(data, side, side, { inversionAttempts: "dontInvert" });
    // The app writes the link in capitals, which take less room and open the same page.
    return found?.data.toLowerCase() === QR_LINK;
  };
}
