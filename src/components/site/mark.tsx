"use client";

import { usePathname } from "next/navigation";
import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { linesOf, watchLines, type Line } from "@/lib/marker/lines";
import { drawStroke, EDGE } from "@/lib/marker/stroke";

/**
 * When the ink shows: on every link, only on the item you are at, or as far as
 * you have read. See marker.css.
 */
type When = "always" | "current" | "read";

interface Props {
  children: ReactNode;
  when?: When;
  /** For what stays the same from page to page, like the menu. Otherwise the page and the words decide. */
  seed?: string;
}

interface Inked {
  seed: string;
  lines: Line[];
}

/** How many links before this one in the text say the same. They should not look the same too. */
function twinsBefore(words: HTMLElement) {
  const text = words.closest(".prose")?.querySelectorAll(".mark-text") ?? [];
  return [...text]
    .filter(({ textContent }) => textContent === words.textContent)
    .indexOf(words);
}

const same = (a: Inked, b: Inked) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Words with highlighter behind them, one stroke for each line they take up.
 * The strokes need the real lines, so they are drawn in the browser before its
 * first paint. Until then, and without the script, the stylesheet marks the
 * words with a flat swipe.
 */
export function Mark({ children, when = "always", seed }: Props) {
  const pathname = usePathname();
  const text = useRef<HTMLSpanElement>(null);
  const origin = useRef<HTMLSpanElement>(null);
  const [inked, setInked] = useState<Inked>({ seed: "", lines: [] });

  useLayoutEffect(() => {
    const words = text.current!;
    const measure = () => {
      const next = {
        seed: seed ?? `${pathname} ${words.textContent} ${twinsBefore(words)}`,
        lines: linesOf(
          words,
          origin.current!,
          when === "read" ? "box" : "text",
        ),
      };
      setInked((last) => (same(last, next) ? last : next));
    };
    measure();
    return watchLines(words, measure);
  }, [pathname, seed, when]);

  const strokes = useMemo(
    () =>
      inked.lines.map((line, i) => {
        const stroke = drawStroke(
          `${inked.seed} ${i}`,
          line.width,
          line.height,
          when === "always",
        );
        const { width, height } = stroke;
        return (
          <svg
            key={i}
            className="stroke"
            width={width}
            height={height}
            viewBox={`${stroke.left} ${stroke.top} ${width} ${height}`}
            style={
              {
                left: line.left + stroke.left,
                top: line.top + stroke.top,
                "--line": i,
              } as CSSProperties
            }
          >
            {stroke.marks.map(({ ink, d, opacity }, j) => (
              <path
                key={j}
                className={ink}
                d={d}
                opacity={opacity}
                fillRule="evenodd"
                strokeWidth={EDGE}
              />
            ))}
          </svg>
        );
      }),
    [inked, when],
  );

  return (
    <span
      className="mark"
      data-when={when}
      data-inked={strokes.length > 0 || undefined}
    >
      <span className="mark-ink" ref={origin} aria-hidden="true">
        {when === "read" && <span className="mark-unread">{strokes}</span>}
        {strokes}
      </span>
      <span className="mark-text" ref={text}>
        {children}
      </span>
    </span>
  );
}
