"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { BackArrow } from "@/components/site/arrow";
import { pieceAt, pieces, type Piece, type PieceId } from "@/data/work";
import { sound } from "@/lib/sound/sound";
import { AllWork } from "./all-work";
import { Art } from "./art";
import { loadPoster } from "./clips";

function Visit({ piece }: { piece: Piece }) {
  switch (piece.kind) {
    case "study":
      return (
        <Link className="step" href={`/work/${piece.slug}`}>
          Read the story
        </Link>
      );
    case "toy":
    case "tool":
      return (
        <a
          className="step away"
          href={piece.url}
          target="_blank"
          rel="noopener"
        >
          {piece.kind === "tool" ? `See it on ${piece.host}` : "Open it"}
        </a>
      );
    default: {
      const _exhaustive: never = piece;
      throw new Error(`Unhandled piece: ${JSON.stringify(_exhaustive)}`);
    }
  }
}

/** One piece, as big as the page allows. */
export function CloseUp({ slug, play }: { slug: PieceId; play: boolean }) {
  const router = useRouter();
  const at = pieceAt(slug);
  const piece = pieces[at];
  const previous = pieces[(at - 1 + pieces.length) % pieces.length];
  const next = pieces[(at + 1) % pieces.length];

  useEffect(() => {
    const timer = setTimeout(() => [previous, next].forEach(loadPoster), 1200);
    return () => clearTimeout(timer);
  }, [previous, next]);

  useEffect(() => {
    const step = (event: KeyboardEvent) => {
      if (event.altKey || event.metaKey || event.ctrlKey) return;
      const to =
        event.key === "ArrowRight"
          ? next
          : event.key === "ArrowLeft"
            ? previous
            : undefined;
      if (!to) return;
      event.preventDefault();
      sound.play({ name: "card" });
      router.replace(`/projects/${to.slug}`, { scroll: false });
    };
    document.addEventListener("keydown", step);
    return () => document.removeEventListener("keydown", step);
  }, [next, previous, router]);

  return (
    <>
      <div className="intro">
        <AllWork />
        <div className="said">
          <h1 tabIndex={-1} className="long">
            {piece.name}
          </h1>
          <p className="sum">{piece.line}</p>
          <Visit piece={piece} />
        </div>
      </div>
      <div className="close-up">
        <Art piece={piece} play={play} eager />
        <div className="under">
          <dl className="facts">
            {piece.facts.map(({ label, value, code }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{code ? <code>{value}</code> : value}</dd>
              </div>
            ))}
          </dl>
          <p className="turn">
            {[
              { way: "Previous", to: previous },
              { way: "Next", to: next },
            ].map(({ way, to }) => (
              <Link
                key={way}
                href={`/projects/${to.slug}`}
                scroll={false}
                aria-label={`${way}: ${to.name}`}
                title={to.name}
              >
                <BackArrow />
              </Link>
            ))}
          </p>
        </div>
      </div>
    </>
  );
}
