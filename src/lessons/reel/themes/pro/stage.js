import { clamp01, lerp } from '../../engine/motion.js';
import { COLORS, PHOTOS, ink } from './look.js';

export const n = (x) => (Math.round(x * 100) / 100).toString();
const escape = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;');
/** 'text', or a list of 'text' and { t, hue, mono }. */
const rich = (parts) => [parts].flat().map((part) => (typeof part === 'object' ? `<span class="${part.mono ? 'mono' : ''}" style="color:${ink(part.hue ?? 'ink')}">${escape(part.t)}</span>` : escape(part))).join('');
const TICK = '<svg viewBox="0 0 28 28"><path d="M5 15L11.5 21.5L23.5 7.5" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/** Splits the markup of a stage whose subject is a real page; see subject(). */
export const SUBJECT = '<!--subject-->';

/** The outline of a rounded box as a convex polygon, for the collision check. */
function outline(x, y, w, h, r) {
  const steps = r < 1 ? [0] : Array.from({ length: 19 }, (_, i) => i * 5);
  const corners = [[x + w - r, y + r, -90], [x + w - r, y + h - r, 0], [x + r, y + h - r, 90], [x + r, y + r, 180]];
  return corners.flatMap(([cx, cy, from]) => steps.map((a) => {
    const t = ((from + a) * Math.PI) / 180;
    return [cx + r * Math.cos(t), cy + r * Math.sin(t)];
  }));
}

/** The part of a convex polygon inside a box, because a view shows no more than that. */
function clipTo(points, [x, y, w, h]) {
  const sides = [([a]) => a - x, ([a]) => x + w - a, ([, b]) => b - y, ([, b]) => y + h - b];
  return sides.reduce((kept, side) => kept.flatMap((p, i) => {
    const q = kept[(i + 1) % kept.length];
    const [d, e] = [side(p), side(q)];
    const cross = d * e < 0 ? [[p[0] + ((q[0] - p[0]) * d) / (d - e), p[1] + ((q[1] - p[1]) * d) / (d - e)]] : [];
    return d >= 0 ? [p, ...cross] : cross;
  }), points);
}

const roundRect = (x, y, w, h, r) => `M${n(x + r)} ${n(y)}H${n(x + w - r)}A${n(r)} ${n(r)} 0 0 1 ${n(x + w)} ${n(y + r)}V${n(y + h - r)}A${n(r)} ${n(r)} 0 0 1 ${n(x + w - r)} ${n(y + h)}H${n(x + r)}A${n(r)} ${n(r)} 0 0 1 ${n(x)} ${n(y + h - r)}V${n(y + r)}A${n(r)} ${n(r)} 0 0 1 ${n(x + r)} ${n(y)}Z`;

/**
 * The drawing vocabulary. Coordinates are those of the current view (canvas pixels until `view` says otherwise); line
 * widths and type are canvas pixels. A primitive given an `id` fades with show(id)/hide(id); `alpha` multiplies.
 * Boxes and lines are reported to the linter: boxes may not cross, and words may not sit on a line or across an edge.
 */
export class Stage {
  constructor({ zoom = 1, height, origin = [0, 0], on: levels, parting = new Map(), real = false }) {
    Object.assign(this, { real, zoom, height, origin, levels, parting, clip: null, clips: 0, shapes: [], html: [], said: new Map(), solids: [] });
  }

  /** How present an annotation is, 0..1. */
  p(id) {
    return id === undefined ? 1 : this.levels[id] ?? 0;
  }

  X(x) {
    return x * this.zoom + this.origin[0];
  }

  Y(y) {
    return y * this.zoom + this.origin[1];
  }

  put(markup, { id, alpha = 1 } = {}) {
    const a = clamp01(this.p(id) * alpha);
    if (a > 0.003) this.shapes.push(a < 1 ? `<g opacity="${n(a)}">${markup}</g>` : markup);
  }

  solid(kind, name, points, { id, alpha = 1, over = false }) {
    if (clamp01(this.p(id) * alpha) <= 0.98) return;
    const seen = this.clip ? clipTo(points, this.clip) : points;
    if (seen.length > 2) this.solids.push({ kind, name, points: seen, over });
  }

  place(className, x, y, markup, { id, alpha = 1, style = '' } = {}) {
    const a = clamp01(this.p(id) * alpha);
    if (id !== undefined) {
      // A note on its way out keeps the words it had; the code it described may already be gone.
      const nth = `${id}#${[...this.said.keys()].filter((key) => key.startsWith(`${id}#`)).length}`;
      this.said.set(nth, markup);
      markup = this.parting.get(nth) ?? markup;
    }
    if (a > 0.003) this.html.push(`<div class="${className}" data-a="${n(a)}" style="left:${n(this.X(x))}px;top:${n(this.Y(y))}px;opacity:${n(a)};${style}">${markup}</div>`);
  }

  /** Draw at another scale: `origin` is where 0,0 falls and `clip` the canvas box [x, y, w, h] that shows it. */
  view({ zoom, origin, clip = null, radius = 0 }, draw) {
    const outer = { zoom: this.zoom, origin: this.origin, clip: this.clip, shapes: this.shapes };
    Object.assign(this, { zoom, origin, clip, shapes: [] });
    draw();
    const id = `view${this.clips++}`;
    const inside = this.shapes.join('');
    Object.assign(this, outer);
    this.shapes.push(clip ? `<clipPath id="${id}"><rect x="${clip[0]}" y="${clip[1]}" width="${clip[2]}" height="${clip[3]}" rx="${radius}"/></clipPath><g clip-path="url(#${id})">${inside}</g>` : inside);
  }

  box(x, y, w, h, radius) {
    const [W, H] = [Math.max(0, w * this.zoom), Math.max(0, h * this.zoom)];
    return [this.X(x), this.Y(y), W, H, Math.min(radius * this.zoom, W / 2, H / 2)];
  }

  /**
   * The thing the CSS is about, as opposed to what is said of it. In a film it is drawn. On the site, once the visitor
   * edits the code, the real page takes its place: `real` leaves the drawing out and marks where the page goes, above
   * everything drawn before this call and below everything after it. Not inside a view that has a `clip`.
   */
  subject(draw) {
    if (this.real) this.shapes.push(SUBJECT);
    else draw();
  }

  /** A surface, rounded like a CSS box, with an optional hairline inside its edge. */
  surface(x, y, w, h, { radius = 0, fill = COLORS.surface, edge, name = 'surface', ...rest } = {}) {
    const box = this.box(x, y, w, h, radius);
    if (box[2] < 0.5 || box[3] < 0.5) return;
    this.put(`<path d="${roundRect(...box)}" fill="${fill}"/>`, rest);
    if (edge) this.put(`<path d="${roundRect(box[0] + 1, box[1] + 1, box[2] - 2, box[3] - 2, Math.max(0, box[4] - 1))}" fill="none" stroke="${edge}" stroke-width="2"/>`, rest);
    this.solid('slab', name, outline(...box), rest);
  }

  /** A photograph (`scene` is a name in PHOTOS), cropped by its box like object-fit: cover. */
  photo(x, y, w, h, { radius = 0, scene = 'ridge', name = 'picture', ...rest } = {}) {
    const box = this.box(x, y, w, h, radius);
    if (box[2] < 0.5 || box[3] < 0.5) return;
    const id = `photo${this.clips++}`;
    this.put(`<clipPath id="${id}"><path d="${roundRect(...box)}"/></clipPath><image href="${PHOTOS[scene]}" x="${n(box[0])}" y="${n(box[1])}" width="${n(box[2])}" height="${n(box[3])}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})" decoding="sync"/>`, rest);
    this.solid('slab', name, outline(...box), rest);
  }

  /** The area between two rounded boxes [x, y, w, h, radius], tinted the way a browser inspector shows a box model. */
  between(outer, inner, { hue, amount = COLORS.tint, ...rest } = {}) {
    this.put(`<path fill-rule="evenodd" d="${roundRect(...this.box(...outer))}${roundRect(...this.box(...inner))}" fill="${ink(hue)}" fill-opacity="${amount}"/>`, rest);
  }

  /** A dimension line with end ticks. `over` when it is meant to pass over an edge. */
  dimension([x1, y1], [x2, y2], { hue = 'ink', ticks = [1, 1], stroke = 3, name = 'dimension', ...rest } = {}) {
    const [a, b, c, d] = [this.X(x1), this.Y(y1), this.X(x2), this.Y(y2)];
    const length = Math.hypot(c - a, d - b);
    if (length < 1) return;
    const [nx, ny] = [(b - d) / length, (c - a) / length];
    const tick = ([x, y], size) => (size ? `M${n(x - nx * 9 * size)} ${n(y - ny * 9 * size)}L${n(x + nx * 9 * size)} ${n(y + ny * 9 * size)}` : '');
    this.put(`<path d="M${n(a)} ${n(b)}L${n(c)} ${n(d)}${tick([a, b], ticks[0])}${tick([c, d], ticks[1])}" stroke="${ink(hue)}" stroke-width="${stroke}" fill="none"/>`, rest);
    const half = stroke / 2;
    this.solid('rod', name, [[a - nx * half, b - ny * half], [c - nx * half, d - ny * half], [c + nx * half, d + ny * half], [a + nx * half, b + ny * half]].reverse(), { over: true, ...rest });
  }

  /** An arc about a centre, in degrees clockwise from the right: what a pair of compasses would draw. */
  arc(x, y, radius, from, to, { hue = 'ink', stroke = 4, ...rest } = {}) {
    if (radius * this.zoom < 1) return;
    const at = (degrees) => [this.X(x + radius * Math.cos((degrees * Math.PI) / 180)), this.Y(y + radius * Math.sin((degrees * Math.PI) / 180))].map(n).join(' ');
    this.put(`<path d="M${at(from)}A${n(radius * this.zoom)} ${n(radius * this.zoom)} 0 0 1 ${at(to)}" stroke="${ink(hue)}" stroke-width="${stroke}" fill="none"/>`, rest);
  }

  /** The centre of an arc: a ring with a dot, as a drawing tool marks one. */
  centre(x, y, { hue = 'ink', ...rest } = {}) {
    this.put(`<circle cx="${n(this.X(x))}" cy="${n(this.Y(y))}" r="9" fill="${COLORS.pane}" stroke="${ink(hue)}" stroke-width="3"/>`, rest);
  }

  /** What part of the subject the detail shows: a hairline frame with corner handles, joined to the detail. */
  finder([x, y, w, h], [X, Y, , H]) {
    const handle = ([a, b]) => `<rect x="${a - 5}" y="${b - 5}" width="10" height="10" fill="${COLORS.page}" stroke="${COLORS.quiet}" stroke-width="2"/>`;
    this.put(`<g stroke="${COLORS.quiet}" stroke-width="2" fill="none"><rect x="${x}" y="${y}" width="${w}" height="${h}"/><path stroke-opacity=".45" d="M${x + w} ${y}L${X} ${Y}M${x + w} ${y + h}L${X} ${Y + H}"/></g>${[[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(handle).join('')}`);
  }

  /** A hairline that divides, not measures. */
  rule([x1, y1], [x2, y2], { color = COLORS.rule, stroke = 2, ...rest } = {}) {
    this.put(`<path d="M${n(this.X(x1))} ${n(this.Y(y1))}L${n(this.X(x2))} ${n(this.Y(y2))}" stroke="${ink(color)}" stroke-width="${stroke}"/>`, rest);
  }

  /** A line through canvas points as they are, for a graph. */
  path(points, { hue = 'ink', stroke = 5, ...rest } = {}) {
    if (points.length > 1) this.put(`<path d="M${points.map(([x, y]) => `${n(this.X(x))} ${n(this.Y(y))}`).join('L')}" stroke="${ink(hue)}" stroke-width="${stroke}" stroke-linejoin="round" stroke-linecap="round" fill="none"/>`, rest);
  }

  /** A browser window around a page of exactly w by h, its width in the title bar and a grip on its right edge. */
  page(x, y, w, h, { bar = 48, label, hue = 'ink', fill = COLORS.page, grip = 0, name = 'window', ...rest } = {}) {
    const [X, Y, W, H] = [this.X(x), this.Y(y), w * this.zoom, h * this.zoom];
    this.put(`<path d="${roundRect(X - 2, Y - bar, W + 4, H + bar + 2, 12)}" fill="${fill}" stroke="${COLORS.edge}" stroke-width="2"/><path d="M${n(X - 2)} ${n(Y)}H${n(X + W + 2)}" stroke="${COLORS.edge}" stroke-width="2"/>`, rest);
    if (grip > 0.003) this.put(`<path d="M${n(X + W + 14)} ${n(Y + H / 2 - 34)}V${n(Y + H / 2 + 34)}" stroke="${ink(hue)}" stroke-width="6" stroke-linecap="round" opacity="${n(grip)}"/>`, rest);
    this.solid('slab', name, outline(X - 2, Y - bar, W + 4, H + bar + 2, 12), rest);
    if (label) this.place('value center', x + w / 2, y - (bar / 2 - 1) / this.zoom, escape(label), { style: `color:${ink(hue)}`, ...rest });
  }

  /** How far a list of booleans still has to settle, 0..1. */
  change(sprung, exact) {
    return Math.max(...exact.map((value, i) => Math.abs(Number(value) - sprung[i])));
  }

  /**
   * Boxes that wrap. Chrome moves a card to another row at once, and springing each one there makes them slide over
   * each other, so while the arrangement is `change`-ing every card is drawn where Chrome has already put it and swells
   * into that place. The rest of the time they follow the spring.
   */
  cells(sprung, exact, change, draw) {
    const settle = clamp01(change);
    exact.forEach((cell, i) => {
      const at = settle > 0.004 ? cell : sprung[i];
      const inset = Math.min(at.w, at.h) * 0.06 * settle;
      draw({ x: at.x + inset, y: at.y + inset, w: at.w - 2 * inset, h: at.h - 2 * inset }, i, lerp(1, 0.25, settle));
    });
  }

  /** Lines of text exactly where probe.lines() found them; `size` in CSS px. */
  lines(list, { size, hue = 'ink', weight = 500, ...rest }) {
    for (const { t, x, y, h } of list) this.place('words', x, y, escape(t), { style: `color:${ink(hue)};font-weight:${weight};font-size:${n(size * this.zoom)}px;line-height:${n(h * this.zoom)}px`, ...rest });
  }

  /** Real HTML laid out at its true size, then scaled with the view. */
  live(x, y, w, h, markup, { css = '', ...rest } = {}) {
    this.place('live', x, y, `<div style="width:${n(w)}px;height:${n(h)}px;transform:scale(${this.zoom});transform-origin:0 0;${css}">${markup}</div>`, rest);
  }

  /** A figure beside a dimension line, or `broken` into it, where it may lie across an edge of the subject. */
  value(x, y, text, { hue = 'ink', align = 'center', dx = 0, dy = 0, broken = false, ...rest } = {}) {
    this.place(`value ${align}${broken ? ' broken' : ''}`, x, y, escape(text), { style: `color:${ink(hue)};margin:${dy}px 0 0 ${dx}px`, ...rest });
  }

  /** One or two lines of explanation, from the top left. */
  say(x, y, lines, { hue = 'ink', ...rest } = {}) {
    this.place('say top', x, y, lines.map((line) => `<div>${rich(line)}</div>`).join(''), { style: `color:${ink(hue)}`, ...rest });
  }

  /** A line of the readout: a name, a value, and a tick when it is as it should be. */
  row(x, y, name, value, { hue = 'ink', tick = 0, width = 405 } = {}) {
    this.place('row', x, y, `<span>${escape(name)}</span><span class="mono" style="color:${ink(hue)}">${tick > 0.003 ? `<span style="display:flex;opacity:${n(clamp01(tick))}">${TICK}</span>` : ''}${escape(value)}</span>`, { style: `width:${width}px` });
  }

  /** Text that belongs to the subject; `width` ends it in an ellipsis and `height` cuts it, as the CSS on screen would. */
  words(x, y, text, { hue = 'ink', weight = 500, align = '', width, height, mono = false, ...rest } = {}) {
    this.place(`${mono ? 'words code' : 'words'} ${align}${width === undefined ? '' : ' cut'}`, x, y, escape(text), { style: `color:${ink(hue)};font-weight:${weight}${width === undefined ? '' : `;width:${n(Math.max(0, width * this.zoom))}px`}${height === undefined ? '' : `;height:${n(height * this.zoom)}px;overflow:hidden`}`, ...rest });
  }

  markup() {
    return { svg: this.shapes.join(''), html: this.html.join('') };
  }
}

/** This look has no bars in the code. */
export const rodMarkup = () => '';
