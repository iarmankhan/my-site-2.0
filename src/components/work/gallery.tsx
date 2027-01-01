"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Mark } from "@/components/site/mark";
import { pieces, type Piece } from "@/data/work";
import { roomLines } from "@/data/copy";
import { Art } from "./art";

export const kindLabel = ({ kind }: Piece) => {
  switch (kind) {
    case "toy":
      return undefined;
    case "study":
      return "At work";
    case "tool":
      return "Tool";
    default: {
      const _exhaustive: never = kind;
      throw new Error(`Unhandled kind: ${_exhaustive}`);
    }
  }
};

export function Gallery({
  play,
  children,
}: {
  play: boolean;
  children: ReactNode;
}) {
  return (
    <>
      <div className="intro">
        <h1 tabIndex={-1}>Work</h1>
        <p className="door-line phone-only">{roomLines.work}</p>
        <p className="sum hint">{roomLines.work}</p>
        {children}
      </div>
      <ul className="tiles">
        {pieces.map((piece, i) => {
          const label = kindLabel(piece);
          return (
            <li key={piece.slug} data-item={piece.slug}>
              <Link
                className="tile"
                href={`/projects/${piece.slug}`}
                scroll={false}
              >
                <Art piece={piece} play={play} eager={i < 2} />
                <b>
                  {label && <i>{label}</i>}
                  <Mark when="current">{piece.name}</Mark>
                </b>
                <small>{piece.line}</small>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
