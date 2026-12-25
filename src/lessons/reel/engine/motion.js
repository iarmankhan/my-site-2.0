import { hueRgb, isHue } from './theme.js';

export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const lerp = (a, b, p) => a + (b - a) * p;
export const easeOut = (p) => 1 - (1 - clamp01(p)) ** 3;
export const easeInOut = (p) => {
  const x = clamp01(p);
  return x * x * x * (x * (x * 6 - 15) + 10);
};
/** Deterministic noise in 0..1. */
export const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

function flatten(value, path, out) {
  if (typeof value === 'number') out.set(path, value);
  else if (typeof value === 'boolean') out.set(`${path}?`, value ? 1 : 0);
  else if (isHue(value)) hueRgb(value).forEach((c, i) => out.set(`${path}#${i}`, c));
  else if (value && typeof value === 'object') for (const key of Object.keys(value)) flatten(value[key], `${path}/${key}`, out);
  return out;
}

function rebuild(value, path, read) {
  if (typeof value === 'number') return read(path);
  if (typeof value === 'boolean') return read(`${path}?`);
  if (isHue(value)) return `rgb(${[0, 1, 2].map((i) => read(`${path}#${i}`).toFixed(1)).join(' ')})`;
  if (Array.isArray(value)) return value.map((item, i) => rebuild(item, `${path}/${i}`, read));
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).map((key) => [key, rebuild(value[key], `${path}/${key}`, read)]));
  return value;
}

/**
 * Turns one target object per frame into one displayed object per frame.
 *
 * displayed = target + offset. A discontinuity in the target (a declaration landed, a card wrapped to the next row)
 * goes into the offset, which a critically damped spring returns to zero. A continuous change (a scrub or a drag)
 * passes straight through, so the diagram never lags behind the hand that moves it. A boolean comes out as 0..1 and
 * is always eased.
 */
export function bake(targets, live, options) {
  const step = spring(options);
  return targets.map((target, frame) => step(target, live[frame]));
}

/** The same one frame at a time, for a page that does not know its targets in advance. */
export function spring({ fps, omega = 11, slack = 6 }) {
  const dt = 1 / fps;
  const fall = Math.exp(-omega * dt);
  const tracks = new Map();
  return (target, live) => {
    const flat = flatten(target, '', new Map());
    for (const [path, value] of flat) {
      const track = tracks.get(path);
      if (!track) {
        tracks.set(path, { value, slope: 0, offset: 0, velocity: 0 });
        continue;
      }
      const delta = value - track.value;
      if (live && !path.endsWith('?') && Math.abs(delta) <= slack + 2.5 * Math.abs(track.slope)) track.slope = delta;
      else {
        track.offset -= delta;
        if (!live) track.slope = 0;
      }
      track.value = value;
      const c = track.velocity + omega * track.offset;
      track.offset = (track.offset + c * dt) * fall;
      track.velocity = (track.velocity - omega * c * dt) * fall;
    }
    return rebuild(target, '', (path) => {
      const { value, offset } = tracks.get(path);
      return Math.abs(offset) < 1e-3 ? value : value + offset;
    });
  };
}
