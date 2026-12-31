/**
 * The pen. Every drawing is a string of SVG, so the same function draws him on
 * the server, in the browser and on the share images.
 *
 * The full figure is 440 units wide and stands on y = 368. The clothes and the
 * hair are filled with the patterns in patterns.tsx.
 */
export const skin = "#f4b783",
  shade = "#dd8765",
  ink = "#292739",
  hair = "url(#tiny-locks)",
  paper = "#fffcf2",
  red = "var(--scarlet)",
  yellow = "var(--gold)",
  blue = "var(--cobalt)",
  green = "var(--sweater)";
export const path = (d: string, fill = "none", attr = "") =>
  `<path d="${d}" fill="${fill}" ${attr}/>`;
export const dot = (x: number, y: number, r: number, fill = ink) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="none"/>`;
export const wash = (d: string, color: string) =>
  path(d, color, 'stroke="none"');
export const line = (d: string, color = ink, width = 1.6) =>
  path(d, "none", `stroke="${color}" stroke-width="${width}"`);
export const group = (children: string, attr = "") =>
  `<g ${attr}>${children}</g>`;
/** A drawing moved, turned or scaled by an SVG transform. */
export const place = (children: string, t: string) =>
  group(children, `transform="${t}"`);
/** The drawing and its reflection about his middle, x = 220. */
export const mirror = (art: string) =>
  art + place(art, "translate(440 0) scale(-1 1)");
export const repeat = (n: number, fn: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => fn(i)).join("");
export const white = "#fff";
/** His body is a little narrower than it was first drawn. */
export const body = (art: string) =>
  place(art, "translate(35.2 0) scale(.84 1)");
