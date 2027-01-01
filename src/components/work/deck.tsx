"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { companion } from "@/character/companion";
import { roomLines } from "@/data/copy";
import { pieceAt, pieces } from "@/data/work";
import { sound } from "@/lib/sound/sound";
import { useReducedMotion } from "@/lib/use-media";
import { Art } from "./art";
import { loadClip } from "./clips";
import { cardPose, DeckMotion } from "./deck-motion";
import { kindLabel } from "./gallery";

const isModified = (event: MouseEvent) =>
  event.metaKey || event.ctrlKey || event.shiftKey;

export function Deck({
  play,
  children,
}: {
  play: boolean;
  children: ReactNode;
}) {
  const deck = useRef<HTMLDivElement>(null);
  const motion = useRef<DeckMotion | null>(null);
  // It opens at whatever he is carrying: the piece you were just looking at or pointing to.
  const [start] = useState(() => {
    const carried = pieceAt(companion.carrying);
    return carried < 0 ? pieceAt(companion.topCard) : carried;
  });
  const [front, setFront] = useState(start);
  /** Only this one moves, and only once the deck lies still. */
  const [resting, setResting] = useState(start);
  const still = useReducedMotion();
  const stillNow = useRef(still);
  useEffect(() => {
    stillNow.current = still;
  }, [still]);

  useEffect(() => {
    const turning = new DeckMotion({
      deck: deck.current!,
      area: document.getElementById("view")!,
      start,
      still: () => stillNow.current,
      onFront(i, byYou) {
        if (byYou) sound.play({ name: "card" });
        setFront(i);
      },
      onRest: setResting,
    });
    motion.current = turning;
    const keys = (event: KeyboardEvent) => {
      if (!/^Arrow(Left|Right)$/.test(event.key)) return;
      if (event.altKey || event.metaKey || event.ctrlKey) return;
      event.preventDefault();
      const goal = turning.step(event.key === "ArrowRight" ? 1 : -1);
      if (document.activeElement?.matches(".card"))
        deck.current
          ?.querySelectorAll<HTMLElement>(".card")
          [goal].focus({ preventScroll: true });
    };
    document.addEventListener("keydown", keys);
    return () => {
      document.removeEventListener("keydown", keys);
      turning.destroy();
      motion.current = null;
    };
  }, [start]);

  // After the motion above, so that it is there to be told.
  useEffect(() => {
    motion.current?.allowDrift(play && !still);
  }, [play, still, start]);

  // He picks up the front card once the deck slows down.
  useEffect(() => {
    const { slug } = pieces[front];
    companion.topCard = slug;
    const timer = setTimeout(() => companion.point(slug), 90);
    return () => clearTimeout(timer);
  }, [front]);

  // The next card either way is fetched early, so it is already moving when it arrives.
  useEffect(() => {
    if (!play || still) return;
    for (const side of [-1, 1]) {
      const next = pieces[(resting + side + pieces.length) % pieces.length];
      if (next.kind === "toy") void loadClip(next.slug);
    }
  }, [resting, play, still]);

  function open(event: MouseEvent, i: number) {
    if (isModified(event) || !motion.current) return;
    if (motion.current.justDragged) event.preventDefault();
    // Clicking a card further back brings it to the front. The keyboard opens any card.
    else if (event.detail && i !== motion.current.goal) {
      event.preventDefault();
      motion.current.bring(i);
    } else sound.play({ name: "open" });
  }

  return (
    <>
      <div className="intro">
        <h1 tabIndex={-1}>Work</h1>
        <p className="door-line phone-only">{roomLines.work}</p>
        <p className="sum hint">
          Drag or scroll through the cards. Click the top one to look closer.
        </p>
        {children}
      </div>
      <div
        className="deck"
        ref={deck}
        role="group"
        aria-label={`Deck of ${pieces.length} pieces. Use the arrow keys to move through it.`}
      >
        {pieces.map((piece, i) => {
          const label = kindLabel(piece);
          const { card, fog } = cardPose(i, start, pieces.length);
          return (
            <Link
              key={piece.slug}
              className="card"
              data-item={piece.slug}
              href={`/projects/${piece.slug}`}
              scroll={false}
              draggable={false}
              style={card}
              onClick={(event) => open(event, i)}
              onFocus={(event) => {
                if (event.currentTarget.matches(":focus-visible"))
                  motion.current?.bring(i);
              }}
            >
              <Art piece={piece} play={play && i === resting} eager />
              <b>
                <span>{piece.name}</span>
                {label && <i>{label}</i>}
              </b>
              <span className="fog" style={{ opacity: fog }} />
            </Link>
          );
        })}
        {(["left", "right", "floor"] as const).map((edge) => (
          <span key={edge} className={`haze ${edge}`} />
        ))}
      </div>
      <p className="sum deckline">{pieces[front].line}</p>
    </>
  );
}
