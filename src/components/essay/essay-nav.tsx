"use client";

import Link from "next/link";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { BackArrow } from "@/components/site/arrow";
import { Mark } from "@/components/site/mark";
import { openPath, roomPaths } from "@/lib/places";
import { useNarrow } from "@/lib/use-media";
import { usePastCurtain } from "@/lib/use-past-curtain";
import { useZen } from "./zen-switch";

interface Section {
  /** Where it is on the page, like `#check-the-plan`. */
  url: string;
  title: string;
}

/** A heading above this line is the one you are reading under. */
const READING_LINE = 140;

/** Where you are in an essay: the section, and how much you have read. */
function useReading(sections: Section[], zen: boolean) {
  const nav = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);

  useLayoutEffect(() => {
    let waiting = 0;
    const track = () => {
      waiting = 0;
      const root = document.documentElement;
      const view = document.getElementById("view")!;
      const text = view.querySelector(".prose")!.getBoundingClientRect();
      const end = text.height - window.innerHeight / 2;
      const read = Math.min(Math.max((READING_LINE - text.top) / end, 0), 1);
      const bottom =
        window.scrollY > 0 &&
        window.innerHeight + window.scrollY >= root.scrollHeight - 4;
      nav.current!.style.setProperty(
        "--read",
        `${(end > 0 && !bottom ? read : 1) * 100}%`,
      );
      setAt(
        bottom
          ? sections.length
          : sections.filter(({ url }) => {
              const heading = document.getElementById(url.slice(1));
              return (
                heading && heading.getBoundingClientRect().top < READING_LINE
              );
            }).length,
      );
    };
    const soon = () => {
      waiting ||= requestAnimationFrame(track);
    };
    track();
    window.addEventListener("scroll", soon, { passive: true });
    window.addEventListener("resize", soon);
    return () => {
      cancelAnimationFrame(waiting);
      window.removeEventListener("scroll", soon);
      window.removeEventListener("resize", soon);
    };
    // The other layout puts every heading somewhere else.
  }, [sections, zen]);

  return { nav, at };
}

/** The way back and the sections: a bar along the top, or a list beside the text where there is room. */
export function EssayNav({ sections }: { sections: Section[] }) {
  const narrow = useNarrow();
  const zen = useZen();
  const { nav, at } = useReading(sections, zen);
  const past = usePastCurtain();
  const contents = useRef<HTMLDetailsElement>(null);
  const stops = [{ url: "#view", title: "Start" }, ...sections];

  const close = () => {
    if (contents.current) contents.current.open = false;
  };
  // Zen mode hides the list, so it should not be open when you come back.
  useEffect(close, [zen]);
  useEffect(() => {
    const away = ({ target }: PointerEvent) => {
      if (!contents.current?.contains(target as Node)) close();
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, []);

  function escape(event: KeyboardEvent) {
    if (event.key !== "Escape" || !contents.current?.open) return;
    // Otherwise Escape leaves the page.
    event.preventDefault();
    close();
    contents.current.querySelector("summary")?.focus();
  }

  const list = (
    <ol className="more-below">
      {stops.map(({ url, title }, i) => (
        <li key={url}>
          <a href={url} aria-current={i === at ? "true" : undefined}>
            <Mark when="current">{title}</Mark>
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <div className="side" ref={nav}>
      <div className="where" data-past={past || undefined}>
        <Link
          className="back"
          href={narrow ? openPath("writing") : roomPaths.writing}
        >
          <BackArrow />
          <span>All writing</span>
        </Link>
        {sections.length > 0 && (
          <details
            className="sections"
            ref={contents}
            onKeyDown={escape}
            // Tabbing away shuts it. Safari gives no target for a tapped link.
            onBlur={({ currentTarget, relatedTarget }) => {
              if (relatedTarget && !currentTarget.contains(relatedTarget))
                close();
            }}
            onClick={({ target }) => {
              if (target instanceof Element && target.closest("a")) close();
            }}
          >
            <summary>
              {at > 0 && <span className="sr-only">On this page: </span>}
              <Mark key={at} when="read">
                {at ? stops[at].title : "On this page"}
              </Mark>
            </summary>
            {list}
          </details>
        )}
      </div>
      {sections.length > 0 && (
        <nav className="rail" aria-label="Sections">
          {list}
        </nav>
      )}
    </div>
  );
}
