import type { PieceId } from "@/data/work";
import type { Arm } from "./arms";
import { TORCH_GLASS } from "./art/hands";
import type { Point } from "./live/eyes";

/** The light on the wall, for him: what it is on, where that is on the screen, and his arm. */
export interface TorchLight {
  piece: PieceId;
  at: Point;
  arm: Arm;
}

/** About where his hand is. He turns the torch around it. */
const HAND: Point = { x: 322, y: 200 };
const ELBOW: Point = { x: 291, y: 238 };
const FOREARM = 46;
/** Radians from straight up. Further left and he would hit his own head. */
const LEFT = -0.75;
const RIGHT = 1.8;

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));

/** His left arm with the torch on a spot, and where the glass ends up. All in the coordinates of his drawing. */
export function aimTorch(spot: Point): { arm: Arm; glass: Point } {
  const angle = clamp(
    Math.atan2(spot.x - HAND.x, HAND.y - spot.y),
    LEFT,
    RIGHT,
  );
  const lift = clamp(0.65 + angle * 0.45, 0.5, 1.5);
  const wx = ELBOW.x + Math.sin(lift) * FOREARM;
  const wy = ELBOW.y - Math.cos(lift) * FOREARM;
  return {
    arm: {
      ex: ELBOW.x,
      ey: ELBOW.y,
      wx,
      wy,
      turn: (angle * 180) / Math.PI,
      hand: "torch",
      front: false,
      still: false,
    },
    glass: {
      x: wx + Math.sin(angle) * TORCH_GLASS,
      y: wy - Math.cos(angle) * TORCH_GLASS,
    },
  };
}
