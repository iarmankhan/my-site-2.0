"use client";

import {
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ComponentProps,
} from "react";
import { Mark } from "@/components/site/mark";
import {
  fontDemos,
  type FontDemoName,
  type FontDemoTry,
} from "@/data/font-demos";
import "./font-demo.css";

// This component only types into the box. The hearts, sums, counts, yes or no
// and the pet are all drawn by the fonts, so they also work before hydration.

/**
 * Apple's text engine draws every space in the pet font far too wide, so there
 * its box types the font's other space, U+E000, instead.
 */
function webSpaces(text: string) {
  const apple =
    /apple/i.test(navigator.vendor) &&
    /Mac|iPhone|iPad/.test(navigator.userAgent);
  return apple ? text.replaceAll(" ", "\uE000") : text;
}

const L_SHAPE = [..."#..#..###"];
const PIXEL_NAMES = ["Top", "Middle", "Bottom"].flatMap((row) =>
  ["left", "centre", "right"].map((column) => `${row} ${column}`),
);

const ICON_PATHS = {
  download: "M8 2.5v7.75M4.75 7 8 10.25 11.25 7M3 13.25h10",
  rules:
    "M6 2.75H5.25a1.5 1.5 0 0 0-1.5 1.5v2A1.75 1.75 0 0 1 2.25 8a1.75 1.75 0 0 1 1.5 1.75v2a1.5 1.5 0 0 0 1.5 1.5H6M10 2.75h.75a1.5 1.5 0 0 1 1.5 1.5v2A1.75 1.75 0 0 0 13.75 8a1.75 1.75 0 0 0-1.5 1.75v2a1.5 1.5 0 0 1-1.5 1.5H10",
  edit: "m10.75 2.75 2.5 2.5L5.5 13l-3.25.75L3 10.5zM9 4.5 11.5 7",
  reset: "M2.75 2.75v3.5h3.5M3 6.25A5.25 5.25 0 1 1 2.75 8.5",
  result: "M3.25 2.75v4.5a2 2 0 0 0 2 2h7.5M9.75 6.25l3 3-3 3",
  wrong: "M8 2.5 14.25 13.25H1.75zM8 6.5v3M8 11.25v.01",
  chevron: "m6 3.5 4.5 4.5L6 12.5",
};

function Icon({ name }: { name: keyof typeof ICON_PATHS }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className={`font-demo-icon font-demo-icon-${name}`}
    >
      <path
        d={ICON_PATHS[name]}
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.35"
      />
    </svg>
  );
}

function startsWithAny(line: string, prefixes: string[]) {
  return prefixes.some((prefix) => line.trimStart().startsWith(prefix));
}

function foldLines(lines: string[], shown: string[]) {
  const folded: string[] = [];
  let skipped = 0;
  for (const line of lines) {
    if (!startsWithAny(line, shown)) {
      skipped += 1;
      continue;
    }
    if (skipped > 0) {
      folded.push(`  … ${skipped} more line${skipped > 1 ? "s" : ""}`);
      skipped = 0;
    }
    folded.push(line);
  }
  return folded;
}

function RuleLines({
  lines,
  highlight,
  file,
}: {
  lines: string[];
  highlight: string[];
  file: string;
}) {
  return (
    <div className="font-demo-code" data-rehype-pretty-code-figure="">
      <pre
        className="more-right"
        tabIndex={0}
        role="region"
        aria-label={`Rules in ${file}`}
      >
        <code>
          {lines.map((line, index) => (
            <span
              key={index}
              data-highlighted-line={
                startsWithAny(line, highlight) ? "" : undefined
              }
            >
              {line}
              {"\n"}
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}

function Rules({ name }: { name: FontDemoName }) {
  const { rules, highlight = [], excerpt, file } = fontDemos[name];
  if (!rules) return null;

  const lines = rules.split("\n");
  const all = <RuleLines lines={lines} highlight={highlight} file={file} />;

  if (!excerpt) return all;

  return (
    <>
      <details>
        <summary>
          <Icon name="chevron" />
          <span className="font-demo-more">Show all {lines.length} lines</span>
          <span className="font-demo-less">Show fewer lines</span>
        </summary>
        {all}
      </details>
      <RuleLines
        lines={foldLines(lines, excerpt)}
        highlight={highlight}
        file={file}
      />
    </>
  );
}

function PixelGrid({
  text,
  onChange,
}: {
  text: string;
  onChange: (text: string) => void;
}) {
  function toggle(index: number) {
    const pixels = [...text.replace(/[^#.]/g, "").slice(0, 9).padEnd(9, ".")];
    pixels[index] = pixels[index] === "#" ? "." : "#";
    onChange(`${pixels.join("")}=`);
  }

  return (
    <div className="font-demo-pixels" role="group" aria-label="Pixels, 3 by 3">
      {L_SHAPE.map((pixel, index) => (
        <button
          key={index}
          type="button"
          aria-pressed={text[index] === "#"}
          aria-label={`${PIXEL_NAMES[index]}, worth ${pixel === "#" ? "plus" : "minus"} 2`}
          onClick={() => toggle(index)}
        >
          {pixel === "#" ? "+2" : "−2"}
        </button>
      ))}
    </div>
  );
}

/** What |||||= looks like after each rule group. `found` is the bar that group matched. */
const COUNTING_STEPS: { group: string; found?: number; count: string }[] = [
  { group: "typed", count: "" },
  { group: "begin", count: "0" },
  ...[0, 1, 2, 3, 4].map((back) => ({
    group: `look${back}`,
    found: 4 - back,
    count: String(back + 1),
  })),
  { group: "look5 to look8", count: "5" },
];

function CountingSteps() {
  return (
    <table className="font-demo-steps">
      <caption>
        The same five bars, one rule group at a time. The bold bar is the one
        that group found.
      </caption>
      <tbody>
        {COUNTING_STEPS.map(({ group, found, count }) => (
          <tr key={group}>
            <th scope="row">{group}</th>
            <td>
              {[0, 1, 2, 3, 4].map((bar) =>
                bar === found ? <b key={bar}>|</b> : "|",
              )}
              =<span className="font-demo-computed">{count}</span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** The hidden total after each pixel of the L. */
const NEURON_TOTALS = L_SHAPE.map(
  (_, index) =>
    -7 + 2 * L_SHAPE.slice(0, index + 1).filter((p) => p === "#").length,
);

function NeuronSteps() {
  return (
    <figure className="font-demo-total">
      <div>
        <span>−7</span>
        <div className="font-demo-pixels">
          {NEURON_TOTALS.map((total, index) => (
            <span key={index} data-on={L_SHAPE[index] === "#" || undefined}>
              {String(total).replace("-", "−")}
            </span>
          ))}
        </div>
        <span className="font-demo-computed">yes</span>
      </div>
      <figcaption>
        The hidden total for an L, left to right and top to bottom. It starts at
        −7, and each # adds its weight. It ends above zero, so the answer is
        yes.
      </figcaption>
    </figure>
  );
}

/**
 * The pet's box. Every wrapped line would end in its own pet, so this one
 * scrolls sideways instead, and a button's text scrolls to where the pet is.
 */
function LineInput(props: ComponentProps<"input">) {
  const input = useRef<HTMLInputElement>(null);

  useLayoutEffect(() => {
    const line = input.current;
    if (line && line !== document.activeElement) {
      line.scrollLeft = line.scrollWidth;
    }
  }, [props.value]);

  return <input ref={input} type="text" {...props} />;
}

export function FontDemo({ name }: { name: FontDemoName }) {
  const demo = fontDemos[name];
  const [text, setText] = useState(demo.sample);
  const [result, setResult] = useState<Pick<FontDemoTry, "note" | "wrong">>({
    note: demo.note,
  });

  function type(nextText: string, nextResult = { note: "" }) {
    setText(name === "pet" ? webSpaces(nextText) : nextText);
    setResult(nextResult);
  }

  const field = {
    value: text,
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const box = event.target;
      // Swapped in the box itself first, so that React leaves the caret alone.
      if (name === "pet" && webSpaces(box.value) !== box.value) {
        const { selectionStart, selectionEnd } = box;
        box.value = webSpaces(box.value);
        box.setSelectionRange(selectionStart, selectionEnd);
      }
      type(box.value);
    },
    "aria-label": demo.label,
    spellCheck: false,
    autoComplete: "off",
    autoCapitalize: "none",
    autoCorrect: "off",
    "data-gramm": "false",
  };

  return (
    <div className="font-demo">
      <div className="font-demo-head">
        <span>
          <a href={`/fonts/font-demos/${demo.file}`} download>
            <Mark>
              {demo.file}
              <Icon name="download" />
            </Mark>
          </a>{" "}
          {demo.size}
        </span>
        <label>
          <span>
            <Icon name="rules" />
            Rules
          </span>
          <input
            type="checkbox"
            role="switch"
            aria-label="Font rules"
            defaultChecked
            autoComplete="off"
          />
        </label>
      </div>
      <div className="font-demo-stage">
        {name === "neuron" && <PixelGrid text={text} onChange={type} />}
        <div
          className="font-demo-box"
          data-text={text}
          data-one-line={name === "pet" || undefined}
          style={{ fontFamily: `"Font demo ${name}", var(--font-sans)` }}
        >
          {name === "pet" ? (
            <LineInput {...field} />
          ) : (
            <textarea rows={1} {...field} />
          )}
          <Icon name="edit" />
        </div>
      </div>
      <div className="font-demo-tries" role="group" aria-label="Things to try">
        {demo.tries.map((attempt) => (
          <button
            key={attempt.label}
            type="button"
            className="small-button"
            onClick={() => type(attempt.text, attempt)}
          >
            {attempt.label}
          </button>
        ))}
        {/* The neuron's first button already types its sample. */}
        {name !== "neuron" && (
          <button
            type="button"
            className="small-button"
            onClick={() => type(demo.sample, demo)}
          >
            <Icon name="reset" />
            Start over
          </button>
        )}
      </div>
      <p className="font-demo-note" role="status">
        {result.note && <Icon name={result.wrong ? "wrong" : "result"} />}
        <span>{result.note}</span>
      </p>
      {name === "counting" && <CountingSteps />}
      {name === "neuron" && <NeuronSteps />}
      <Rules name={name} />
    </div>
  );
}
