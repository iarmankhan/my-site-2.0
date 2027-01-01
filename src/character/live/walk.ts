/** His drawing, in its own units: see the viewBox in stage.tsx. */
const DRAWING = { width: 380, height: 456 };
/** From his middle to the far edge of his hair and the books, with some lean. */
const HALF = 150;
/** One step, and how long it takes. */
const STRIDE = 62;
const STEP_MS = 165;
/** He gets up before he goes. */
const RISE_MS = 300;

interface Spot {
  x: number;
  y?: number;
  scale?: number;
}
interface Moment extends Spot {
  /** When, in milliseconds. */
  at: number;
  lean?: number;
  easing?: string;
}
type Walk = [Keyframe[], KeyframeAnimationOptions];

const sizeOf = ({ width, height }: DOMRect) =>
  Math.min(width / DRAWING.width, height / DRAWING.height);

/** How far to the right he has to go to be out of sight. */
export const bodyOffstage = (stage: DOMRect) =>
  stage.width / 2 + HALF * sizeOf(stage);

function play(moments: Moment[]): Walk {
  const duration = moments[moments.length - 1].at;
  return [
    moments.map(({ at, x, y = 0, scale = 1, lean = 0, easing = "linear" }) => ({
      offset: at / duration,
      easing,
      transformOrigin: "50% 100%",
      transform: `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${scale.toFixed(3)}) rotate(${lean}deg)`,
    })),
    // Once he is off the page he stays there until the next walk.
    { duration, fill: "forwards" },
  ];
}

/** One foot and then the other, like a paper doll: up and to one side, down, and to the other. */
function steps(from: Spot, to: number, size: number, start: number) {
  const { x, y = 0, scale = 1 } = from;
  const count = Math.max(2, Math.round(Math.abs(to - x) / (STRIDE * size)));
  const between = (t: number) => ({
    x: x + (to - x) * t,
    y: y * (1 - t),
    scale: scale + (1 - scale) * t,
  });
  const moments: Moment[] = [];
  for (let i = 0; i < count; i++) {
    const middle = between((i + 0.5) / count);
    moments.push(
      {
        at: start + (i + 0.5) * STEP_MS,
        ...middle,
        y: middle.y - 9 * size,
        lean: i % 2 ? -3.2 : 3.2,
        easing: "ease-in",
      },
      {
        at: start + (i + 1) * STEP_MS,
        ...between((i + 1) / count),
        easing: "ease-out",
      },
    );
  }
  return moments;
}

export function stepsTo(to: number, stage: DOMRect, from: Spot): Walk {
  const wait = to ? RISE_MS : 1;
  return play([
    { at: 0, ...from },
    { at: wait, ...from, easing: "ease-out" },
    ...steps(from, to, sizeOf(stage), wait),
  ]);
}

/** Half his face around the edge of the page. Then he comes in. */
export function peekIn(stage: DOMRect): Walk {
  const size = sizeOf(stage);
  const off = bodyOffstage(stage);
  const peek = { x: stage.width / 2 + 62 * size, lean: -13 };
  return play([
    { at: 0, x: off },
    { at: 260, x: off, easing: "cubic-bezier(.3,1.3,.5,1)" },
    { at: 640, ...peek },
    { at: 1240, ...peek, easing: "ease-in-out" },
    { at: 1420, x: peek.x, easing: "ease-out" },
    ...steps(peek, 0, size, 1420),
  ]);
}
