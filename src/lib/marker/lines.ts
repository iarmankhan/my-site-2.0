import { flushSync } from "react-dom";

/** A line of text, measured from the top left corner of whatever it belongs to. */
export interface Line {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** `text` takes each line of the words by itself, `box` the element they are cut off in. */
export type Extent = "text" | "box";

function rectsOf(element: HTMLElement, extent: Extent) {
  if (extent === "box") return [element.getBoundingClientRect()];
  const range = document.createRange();
  range.selectNodeContents(element);
  return [...range.getClientRects()];
}

/** The lines an element's text is broken into. Words, code and icons on one line count as one. */
export function linesOf(
  element: HTMLElement,
  origin: HTMLElement,
  extent: Extent,
): Line[] {
  const { left: x, top: y } = origin.getBoundingClientRect();
  const lines: { left: number; top: number; right: number; bottom: number }[] =
    [];
  for (const { left, top, right, bottom } of rectsOf(element, extent)) {
    if (right - left < 1) continue;
    const line = lines.at(-1);
    const shared = line
      ? Math.min(line.bottom, bottom) - Math.max(line.top, top)
      : 0;
    if (line && shared > (bottom - top) / 2) {
      line.left = Math.min(line.left, left);
      line.right = Math.max(line.right, right);
      line.top = Math.min(line.top, top);
      line.bottom = Math.max(line.bottom, bottom);
    } else lines.push({ left, top, right, bottom });
  }
  const round = (value: number) => Math.round(value * 2) / 2;
  return lines.map(({ left, top, right, bottom }) => ({
    left: round(left - x),
    top: round(top - y),
    width: round(right - left),
    height: round(bottom - top),
  }));
}

const watched = new Map<Element, Set<() => void>>();
let sizes: ResizeObserver | undefined;

/** Before the browser paints, so that a stroke never trails behind its words. */
function remeasure(blocks: Iterable<Element>) {
  flushSync(() => {
    for (const block of blocks)
      for (const measure of watched.get(block) ?? []) measure();
  });
}

/** What breaks the text into lines: the closest element with a width of its own. */
function blockOf(element: HTMLElement) {
  let block = element;
  while (
    block.parentElement &&
    /^(inline|contents)$/.test(getComputedStyle(block).display)
  )
    block = block.parentElement;
  return block;
}

/** Measures again whenever the text may have been broken differently: a new width, or a font that arrived. */
export function watchLines(element: HTMLElement, measure: () => void) {
  if (!sizes) {
    sizes = new ResizeObserver((entries) =>
      remeasure(entries.map(({ target }) => target)),
    );
    document.fonts.addEventListener("loadingdone", () =>
      remeasure(watched.keys()),
    );
  }
  const block = blockOf(element);
  const here = watched.get(block) ?? new Set();
  watched.set(block, here.add(measure));
  sizes.observe(block);
  return () => {
    here.delete(measure);
    if (here.size > 0) return;
    watched.delete(block);
    sizes?.unobserve(block);
  };
}
