import { Fragment } from "react";

/**
 * The code in the text of the lessons. That text comes from css-reel as plain
 * strings, so what to set as code is listed here. A longer piece goes before
 * the ones inside it.
 */
const CODE = [
  "repeat(3, 1fr)",
  "minmax(200px, 1fr)",
  "min(100%, 200px)",
  "auto-fit",
  "border-radius",
  "calc()",
  "1rem + 8vw",
  "clamp()",
  ".extra:has(:checked)",
  ".trip:has(:checked) .next",
  ".extra :checked",
  ":has()",
  "interpolate-size: allow-keywords",
  "interpolate-size",
  ":root",
  "fallback.css",
  "0fr",
  "1fr",
  "grid-row: span 4",
  "grid-template-rows: subgrid",
];

const escaped = CODE.map((code) => code.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
const pattern = new RegExp(`(${escaped.join("|")})`);

/** A paragraph of a lesson with its code set as code. */
export const withCode = (text: string) =>
  text
    .split(pattern)
    .map((part, i) =>
      i % 2 ? <code key={i}>{part}</code> : <Fragment key={i}>{part}</Fragment>,
    );
