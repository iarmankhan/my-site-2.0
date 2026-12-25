import { PROBE, PROBE_FONT } from './theme.js';

/**
 * A same-origin iframe that runs the CSS on screen against the concept's real HTML. The stage draws what Chrome
 * computes here, so a number in the film cannot disagree with the browser.
 */
export class Probe {
  constructor(html, parent = document.body) {
    this.frame = document.createElement('iframe');
    this.frame.className = 'probe';
    parent.append(this.frame);
    this.doc = this.frame.contentDocument;
    this.doc.open();
    this.doc.write(`<!doctype html><meta name="viewport" content="width=device-width"><style>${PROBE}</style><style id="base"></style><style id="css"></style><body>${html}`);
    this.doc.close();
  }

  ready() {
    return this.doc.fonts.load(PROBE_FONT);
  }

  /** Apply the code, the concept's fixed scaffolding and a viewport size, then hand back a way to look things up. */
  apply(css, { base = '', width = 1600, height = 1200 } = {}) {
    this.frame.style.width = `${width}px`;
    this.frame.style.height = `${height}px`;
    this.doc.getElementById('base').textContent = base;
    this.doc.getElementById('css').textContent = css;
    return this;
  }

  all(selector) {
    return [...this.doc.querySelectorAll(selector)].map((element) => this.read(element));
  }

  one(selector) {
    const element = this.doc.querySelector(selector);
    if (!element) throw new Error(`Nothing matches ${selector} in the probe`);
    return this.read(element);
  }

  /** The lines Chrome broke an element's text into: [{ t, x, y }], from the top left of each line box. */
  lines(element) {
    const text = element.firstChild;
    const range = this.doc.createRange();
    const lines = [];
    for (const { 0: word, index } of text.data.matchAll(/\S+/g)) {
      range.setStart(text, index);
      range.setEnd(text, index + word.length);
      const { x, y, height } = range.getBoundingClientRect();
      const line = lines.at(-1);
      if (line && Math.abs(line.y - y) < 1) line.t += ` ${word}`;
      else lines.push({ t: word, x, y, h: height });
    }
    return lines;
  }

  /** What a CSS length comes to here, in px. */
  length(value) {
    const ruler = this.doc.body.appendChild(this.doc.createElement('div'));
    ruler.style.cssText = `position:absolute;width:${value}`;
    const { width } = ruler.getBoundingClientRect();
    ruler.remove();
    return width;
  }

  read(element) {
    const { x, y, width, height } = element.getBoundingClientRect();
    const style = this.frame.contentWindow.getComputedStyle(element);
    return { x, y, width, height, style, element, px: (property) => parseFloat(style.getPropertyValue(property)) || 0 };
  }

  remove() {
    this.frame.remove();
  }
}
