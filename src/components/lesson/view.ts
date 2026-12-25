import type { Box, Chip, Concept, Frame, Measured, Mouse } from "@/lessons/types";
import { highlight } from "@/lessons/reel/engine/highlight.js";
import { lerp } from "@/lessons/reel/engine/motion.js";
import { CHIP, CURSORS, ink, LAYOUT, SCRUBBER, SYNTAX } from "@/lessons/reel/themes/pro/look.js";
import { Stage, SUBJECT } from "@/lessons/reel/themes/pro/stage.js";

/** The code is laid out at 16px, which keeps iOS from zooming in on the field, and scaled to fit. */
const CHAR = 9.6;
const LINE = 24;
const GUTTER = 38;
/** A little more than the longest line a film may have. */
const COLUMNS = 43.6;
/** Pixels of the film's own editor to pixels of this one. */
const FILM = CHAR / LAYOUT.editor.char;
/** Below this many px the words under the picture leave the canvas and are set as text. */
const NARROW = 560;

type Said = Map<string, string>;
type Opacity = Record<string, number>;

/** The film's stage; on a narrow screen it hands over the readout and the caption instead of placing them. */
class SiteStage extends Stage {
  declare html: string[];
  declare said: Said;
  rows: string[] = [];
  captions: string[] = [];
  narrow: boolean;

  constructor(options: { height: number; on: Opacity; parting?: Said; real?: boolean }, narrow: boolean) {
    super(options as ConstructorParameters<typeof Stage>[0]);
    this.narrow = narrow;
  }

  override place(className: string, x: number, y: number, markup: string, options: object) {
    const before = this.html.length;
    super.place(className, x, y, markup, options);
    const list = className === "row" ? this.rows : className.startsWith("say") ? this.captions : null;
    if (!list || this.html.length === before) return;
    list.push(this.html[this.html.length - 1]);
    if (this.narrow) this.html.pop();
  }
}

/** Makes `node` look like `markup` while keeping the elements that are already there, so that pictures do not reload. */
function morph(node: Element, markup: string) {
  const template = document.createElement("template");
  const svg = node instanceof SVGElement;
  template.innerHTML = svg ? `<svg>${markup}</svg>` : markup;
  sync(node, svg ? template.content.firstElementChild! : template.content);
}

function sync(into: Node, from: Node) {
  let old = into.firstChild;
  let next = from.firstChild;
  while (next) {
    const following = next.nextSibling;
    if (!old) into.appendChild(next);
    else {
      const after: ChildNode | null = old.nextSibling;
      if (old.nodeName !== next.nodeName) into.replaceChild(next, old);
      else if (old instanceof Element && next instanceof Element) {
        for (const { name } of [...old.attributes]) if (!next.hasAttribute(name)) old.removeAttribute(name);
        for (const { name, value } of [...next.attributes]) if (old.getAttribute(name) !== value) old.setAttribute(name, value);
        sync(old, next);
      } else if (old.nodeValue !== next.nodeValue) old.nodeValue = next.nodeValue;
      old = after;
    }
    next = following;
  }
  while (old) {
    const after: ChildNode | null = old.nextSibling;
    old.remove();
    old = after;
  }
}

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, parent: Element) {
  const node = document.createElement(tag);
  node.className = className;
  parent.append(node);
  return node;
}

function drawing(className: string, parent: Element) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  node.setAttribute("class", className);
  parent.append(node);
  return node;
}

interface Crop {
  box: Box;
  scale: number;
  frame: HTMLElement;
  canvas: HTMLElement;
  under: SVGElement;
  over: SVGElement;
  notes: HTMLElement;
}

export interface Hosts {
  root: HTMLElement;
  /** Stays in sight on a phone while the code is edited. */
  stage: HTMLElement;
  /** The parts of the picture that come after it on a phone. */
  rest: HTMLElement;
  code: HTMLElement;
}

export interface Picture {
  sprung: Measured;
  raw: Measured;
  on: Opacity;
  parting?: Said;
  /** The subject is a real page; see Stage.subject(). */
  real?: boolean;
}

const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");

function positionOf(text: string, index: number) {
  const before = text.slice(0, Math.floor(index));
  return { line: before.split("\n").length - 1, column: before.length - (before.lastIndexOf("\n") + 1) + (index % 1) };
}

/** Everything a lesson draws, for the film and for "Try it" alike. It keeps no state about either. */
export class View {
  /** Holds the visitor's page in "Try it", in canvas px. */
  readonly page: HTMLElement;
  readonly grip: HTMLElement;
  /** What the readout and the caption say, as text. */
  words = "";
  narrow = false;
  private crops: Crop[] = [];
  private readonly rows: HTMLElement;
  private readonly caption: HTMLElement;
  private readonly readout: HTMLElement;
  private readonly lines: HTMLElement;
  private readonly numbers: HTMLElement;
  private readonly mouse: SVGElement;
  private codeScale = 1;
  private last: Picture | null = null;
  private readonly watcher: ResizeObserver;

  constructor(
    private readonly concept: Concept,
    private readonly hosts: Hosts,
  ) {
    this.page = document.createElement("div");
    this.page.className = "lesson-page";
    this.grip = document.createElement("div");
    this.grip.className = "lesson-grip";
    for (const [index, box] of concept.lesson.crops.entries()) this.crops.push(this.addCrop(box, index ? hosts.rest : hosts.stage));
    this.crops[0].over.before(this.page);
    this.crops[0].canvas.append(this.grip);
    this.readout = element("div", "lesson-readout", hosts.stage);
    this.rows = element("div", "notes lesson-rows", this.readout);
    this.caption = element("div", "notes lesson-caption", this.readout);
    this.numbers = element("div", "lesson-numbers", hosts.code);
    this.lines = element("div", "lesson-lines", hosts.code);
    this.numbers.setAttribute("aria-hidden", "true");
    this.lines.setAttribute("aria-hidden", "true");
    this.mouse = drawing("lesson-mouse", hosts.root);
    this.mouse.setAttribute("viewBox", "0 0 72 72");
    this.watcher = new ResizeObserver(() => this.fit());
    this.watcher.observe(hosts.stage);
    this.fit();
  }

  remove() {
    this.watcher.disconnect();
    for (const { frame } of this.crops) frame.remove();
    for (const node of [this.readout, this.numbers, this.lines, this.mouse]) node.remove();
  }

  /** Canvas px to px on this screen. */
  get scale() {
    return this.crops[0].scale;
  }

  private addCrop(box: Box, parent: HTMLElement): Crop {
    const frame = element("div", "lesson-crop", parent);
    const canvas = element("div", "lesson-canvas", frame);
    const under = drawing("lesson-shapes", canvas);
    const over = drawing("lesson-shapes", canvas);
    const notes = element("div", "notes", canvas);
    return { box, scale: 1, frame, canvas, under, over, notes };
  }

  private fit() {
    const width = this.hosts.stage.clientWidth;
    if (!width) return;
    this.narrow = width < NARROW;
    this.hosts.root.classList.toggle("is-narrow", this.narrow);
    this.crops.forEach((crop, index) => {
      const box: Box = this.narrow ? this.concept.lesson.crops[index] : [0, 0, LAYOUT.width, this.concept.stage.height];
      crop.box = box;
      crop.frame.hidden = !this.narrow && index > 0;
      crop.scale = width / box[2];
      crop.frame.style.height = `${box[3] * crop.scale}px`;
      crop.canvas.style.transform = `scale(${crop.scale}) translate(${-box[0]}px, ${-box[1]}px)`;
      crop.canvas.style.setProperty("--scale", String(crop.scale));
    });
    this.codeScale = Math.min(0.94, this.hosts.code.parentElement!.clientWidth / (GUTTER + COLUMNS * CHAR));
    this.hosts.root.style.setProperty("--code-scale", String(this.codeScale));
    if (this.last) this.paint(this.last);
  }

  /** The words a note had in some earlier frame, for one that is on its way out. */
  saidIn({ sprung, raw, on }: Picture): Said {
    const stage = new SiteStage({ height: this.concept.stage.height, on }, this.narrow);
    this.concept.draw(stage, sprung, raw);
    return stage.said;
  }

  paint(picture: Picture) {
    this.last = picture;
    const { sprung, raw, on, parting, real } = picture;
    const stage = new SiteStage({ height: this.concept.stage.height, on, parting, real }, this.narrow);
    this.concept.draw(stage, sprung, raw);
    const { svg, html } = stage.markup();
    const [under, over = ""] = svg.split(SUBJECT);
    for (const crop of this.crops) {
      if (crop.frame.hidden) continue;
      morph(crop.under, under);
      morph(crop.over, over);
      morph(crop.notes, html);
    }
    const [rows, caption] = [stage.rows.join(""), stage.captions.join("")];
    if (this.narrow) {
      morph(this.rows, rows);
      morph(this.caption, caption);
    }
    const plain = (markup: string) => markup.replace(/<svg.*?<\/svg>/g, "").replace(/<\/(div|span)>/g, " ").replace(/<[^>]*>/g, "");
    this.words = `${plain(caption)}. ${stage.rows.map(plain).join(", ")}`.replace(/\s+/g, " ").trim();
  }

  /** Lines of code as the film's editor shows them. */
  code(text: string, hues: Record<string, string>, more: Partial<Frame> = {}) {
    const { ghost, sel, more: also = [], chip, caretOn, caret = 0, focus, mouse } = more;
    const visible = ghost ? text.slice(0, ghost.at) + ghost.text + text.slice(ghost.at) : text;
    const styles = highlight(visible, hues) as { color: string; weight: number }[];
    const lines = visible.split("\n");
    const here = chip || focus ? positionOf(visible, chip ? chip.from : sel ? sel[1] : caret).line : -1;
    const box = (className: string, row: number, column: number, width: number, style = "") =>
      `<div class="${className}" style="top:${row * LINE}px;left:${column * CHAR}px;width:${width * CHAR}px;${style}"></div>`;
    let marks = "";
    let out = "";
    let offset = 0;
    lines.forEach((line, row) => {
      const end = offset + line.length;
      for (const [from, to] of sel ? [sel, ...also] : []) {
        const [a, b] = [Math.max(from, offset) - offset, Math.min(to, end) - offset];
        if (b > a) marks += box("lesson-selection", row, a, b - a);
      }
      let html = "";
      let run = "";
      let style: { color: string; weight: number } | null = null;
      const flush = () => {
        if (run && style) html += `<span style="color:${style.color};font-weight:${style.weight}">${escape(run)}</span>`;
        run = "";
      };
      for (let i = offset; i < end; i++) {
        let next = styles[i];
        if (ghost && i >= ghost.at && i < ghost.at + ghost.text.length) next = SYNTAX.ghost;
        if (chip?.held && i >= chip.from && i < chip.to) next = { color: CHIP.text(chip.hue ?? "ink"), weight: 600 };
        if (next.color !== style?.color || next.weight !== style?.weight) flush();
        style = next;
        run += line[i - offset];
      }
      flush();
      out += `<div class="lesson-line">${html || "\u200b"}</div>`;
      offset = end + 1;
    });
    if (chip) marks += this.chip(text, chip);
    if (caretOn) {
      const at = positionOf(text, caret);
      marks += `<div class="lesson-caret" style="top:${at.line * LINE + 2}px;left:${at.column * CHAR - 1}px"></div>`;
    }
    if (ghost) {
      const row = ghost.text.startsWith("\n") ? positionOf(text, ghost.at + 1).line : positionOf(text, ghost.at).line;
      const column = lines[row].length + 1.3;
      const full = column > COLUMNS - 4;
      marks += `<div class="lesson-key" style="top:${(full ? row + 1 : row) * LINE + 2}px;left:${Math.min(column, COLUMNS - 4) * CHAR}px">tab</div>`;
    }
    if (mouse?.anchor.kind === "code") {
      const { line } = positionOf(text, mouse.anchor.at);
      marks += `<svg class="lesson-scrubber" opacity="${mouse.near * (1 - mouse.away)}"><g transform="translate(${SCRUBBER.column * CHAR} ${(line + 0.5) * LINE}) scale(${FILM})">${SCRUBBER.markup({ ...mouse, hue: mouse.hue })}</g></svg>`;
    }
    morph(this.lines, out + marks);
    morph(this.numbers, lines.map((_, row) => `<div class="${row === here ? "here" : ""}">${row + 1}</div>`).join(""));
    return lines.length;
  }

  private chip(text: string, { from, to, held, hue = "ink" }: Chip) {
    const { line, column } = positionOf(text, from);
    return `<div class="lesson-chip" style="top:${line * LINE + 1}px;left:${column * CHAR - 2}px;width:${(to - from) * CHAR + 4}px;box-shadow:0 0 0 ${held ? 1.5 : 1}px ${held ? ink(hue) : "var(--edge)"}"></div>`;
  }

  /** The film's pointer, over the stage or over the slider in the code. */
  pointer(mouse: Mouse | null, sprung: Measured, raw: Measured, text: string) {
    this.mouse.style.opacity = String(mouse?.alpha ?? 0);
    if (!mouse) return;
    const root = this.hosts.root.getBoundingClientRect();
    let x: number;
    let y: number;
    if (mouse.anchor.kind === "code") {
      const at = this.lines.getBoundingClientRect();
      const { line } = positionOf(text, mouse.anchor.at);
      x = at.left + (SCRUBBER.column * CHAR + SCRUBBER.at(mouse) * FILM) * this.codeScale;
      y = at.top + (line + 0.5) * LINE * this.codeScale;
    } else {
      const { key, from, travel = 1 } = mouse.anchor;
      const at = (name: string) => this.concept.handle!(sprung, raw, name);
      const to = at(key);
      const [hx, hy] = from ? at(from).map((value, axis) => lerp(value, to[axis], travel)) : [to[0] + 26, to[1]];
      const { frame, box, scale } = this.crops[0];
      const rect = frame.getBoundingClientRect();
      x = rect.left + (hx - box[0]) * scale;
      y = rect.top + (hy - box[1]) * scale;
    }
    const size = this.narrow ? 0.56 : 0.66;
    const away = 1 - mouse.near + mouse.away * 0.45;
    x += away * 90 - root.left;
    y += away * 60 - root.top;
    const arrow = mouse.kind === "arrow";
    morph(this.mouse, arrow ? CURSORS.arrow : CURSORS.resize);
    const [ox, oy] = arrow ? [20, 14] : [36, 36];
    this.mouse.style.transform = `translate(${x - ox * size}px, ${y - oy * size}px) scale(${size * (1 - 0.14 * (mouse.pressed ?? 0))})`;
  }
}
