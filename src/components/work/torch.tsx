"use client";

import Link from "next/link";
import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react";
import { companion } from "@/character/companion";
import { roomLines } from "@/data/copy";
import { pieceAt, pieces } from "@/data/work";
import { sound } from "@/lib/sound/sound";
import { useReducedMotion } from "@/lib/use-media";
import { Art, Still } from "./art";
import { loadClip } from "./clips";
import { kindLabel } from "./gallery";
import { TorchMotion, type WallView } from "./torch-motion";
import {
  cellsAround,
  copyNear,
  hook,
  isSame,
  pieceIn,
  type Cell,
} from "./wall";

const isModified = (event: MouseEvent) =>
  event.metaKey || event.ctrlKey || event.shiftKey;

/** Where the wall was when you left it. */
let lastView: WallView | undefined;

/** It starts on whatever he is carrying, or where you left it. */
function firstView(): WallView {
  const carried = pieceAt(companion.carrying);
  const piece = carried < 0 ? pieceAt(companion.lit) : carried;
  if (!lastView) return { cell: { col: piece, row: 0 } };
  if (pieceIn(lastView.cell) === piece) return lastView;
  const { x, y } = hook(lastView.cell);
  return { ...lastView, cell: copyNear(piece, x, y, false) };
}

interface PictureProps {
  col: number;
  row: number;
  lit: boolean;
}

function place({ col, row }: Cell): CSSProperties {
  const { x, y, lean } = hook({ col, row });
  const style: Record<`--${string}`, string> = {
    "--x": x.toFixed(4),
    "--y": y.toFixed(4),
    "--lean": lean.toFixed(3),
  };
  return style;
}

/** A pencil drawing with a name. The list for the keyboard has the real links, so these are only for a pointer. */
const Drawing = memo(function Drawing({
  col,
  row,
  lit,
  onOpen,
}: PictureProps & { onOpen: (event: MouseEvent, cell: Cell) => void }) {
  const piece = pieces[pieceIn({ col, row })];
  return (
    <li
      style={place({ col, row })}
      data-row={row}
      data-lit={lit ? "" : undefined}
    >
      <Link
        className="frame"
        href={`/projects/${piece.slug}`}
        scroll={false}
        tabIndex={-1}
        draggable={false}
        onMouseDown={(event) => event.preventDefault()}
        onClick={(event) => onOpen(event, { col, row })}
      >
        {/* The pencil drawing of a picture, made from the same still. */}
        <span className="art sketch" data-art={piece.slug}>
          <Still
            name={piece.name}
            src={`/work/${piece.slug}-sketch.webp`}
            width={680}
            height={510}
          />
        </span>
        <b>{piece.name}</b>
      </Link>
    </li>
  );
});

/** The same picture in full color, for the light. */
const Painting = memo(function Painting({
  col,
  row,
  lit,
  play,
}: PictureProps & { play: boolean }) {
  const piece = pieces[pieceIn({ col, row })];
  return (
    <li
      style={place({ col, row })}
      data-row={row}
      data-lit={lit ? "" : undefined}
    >
      <span className="frame">
        <Art piece={piece} play={play} eager />
        <b>{piece.name}</b>
      </span>
    </li>
  );
});

/**
 * All the work on the wall of a dark room, and his torch. By day the wall is a
 * blueprint. It has no end: it drifts by, and only what is near the view hangs on it.
 * Away from the light the pictures are line drawings with their names. The
 * light is a round window on a second wall in front of it, in full color.
 * Without the script that one covers everything: lights on. Both are only for
 * eyes and pointers, because pieces return on them. A list has every piece once.
 */
export function Torch({
  play,
  burning,
  children,
}: {
  play: boolean;
  /** You were looking at the work already, so the torch is on. */
  burning: boolean;
  children: ReactNode;
}) {
  const room = useRef<HTMLDivElement>(null);
  const motion = useRef<TorchMotion | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const [start] = useState(firstView);
  const [wasBurning] = useState(burning);
  const [cells, setCells] = useState(() => cellsAround(start.cell));
  const [focus, setFocus] = useState(start.cell);
  const [lit, setLit] = useState(false);
  const still = useReducedMotion();
  const stillNow = useRef(still);
  useLayoutEffect(() => {
    stillNow.current = still;
  }, [still]);

  // Before the first paint, because the way here may be a view transition.
  useLayoutEffect(() => {
    const torch = new TorchMotion({
      room: room.current!,
      stage: document.getElementById("stage")!,
      view: start,
      burning: wasBurning,
      still: () => stillNow.current,
      onCells: setCells,
      onFocus(cell, byYou) {
        if (byYou) sound.play({ name: "lit", picture: pieceIn(cell) });
        setFocus(cell);
      },
      onLit: setLit,
      onSwitch: () => sound.play({ name: "torch" }),
      onAim: (i, at, arm) =>
        companion.shine({ piece: pieces[i].slug, at, arm }),
    });
    motion.current = torch;
    const keys = (event: KeyboardEvent) => {
      if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey)
        return;
      if (!room.current?.clientWidth) return;
      switch (event.key) {
        case "ArrowLeft":
          torch.step(-1, 0);
          break;
        case "ArrowRight":
          torch.step(1, 0);
          break;
        case "ArrowUp":
          if (!torch.step(0, -1)) return;
          break;
        case "ArrowDown":
          if (!torch.step(0, 1)) return;
          break;
        default:
          return;
      }
      event.preventDefault();
      // The keyboard goes along.
      if (list.current?.contains(document.activeElement))
        list.current
          .querySelectorAll("a")
          [pieceIn(torch.at)].focus({ preventScroll: true });
    };
    document.addEventListener("keydown", keys);
    return () => {
      document.removeEventListener("keydown", keys);
      lastView = torch.view;
      torch.destroy();
      motion.current = null;
      companion.shine(null);
    };
  }, [start, wasBurning]);

  // After the motion above, so that it is there to be told.
  useEffect(() => {
    motion.current?.allowDrift(play && !still);
  }, [play, still, start]);

  const at = pieceIn(focus);
  useEffect(() => {
    companion.lit = pieces[at].slug;
  }, [at]);

  // The next one is fetched early, so it already moves when the light gets there.
  useEffect(() => {
    if (!play || still || !lit) return;
    const next = pieces[(at + 1) % pieces.length];
    if (next.kind === "toy") void loadClip(next.slug);
  }, [lit, at, play, still]);

  const open = useCallback((event: MouseEvent, cell: Cell) => {
    const torch = motion.current;
    if (isModified(event) || !torch) return;
    if (torch.justDragged) event.preventDefault();
    else if (!torch.pointing && !isSame(cell, torch.at)) {
      event.preventDefault();
      torch.show(cell);
    } else {
      torch.show(cell);
      sound.play({ name: "open" });
    }
  }, []);

  const shown = pieces[at];
  const label = kindLabel(shown);
  return (
    <>
      <div className="intro">
        <h1 tabIndex={-1}>Work</h1>
        <p className="door-line phone-only">{roomLines.work}</p>
        <p className="sum hint">
          Point the torch or drag the wall. Click to look closer.
        </p>
        {children}
      </div>
      <div className="room" ref={room}>
        <ul className="sr-only" ref={list}>
          {pieces.map((piece, i) => (
            <li key={piece.slug}>
              <Link
                data-item={piece.slug}
                href={`/projects/${piece.slug}`}
                scroll={false}
                prefetch={false}
                onClick={(event) => {
                  if (isModified(event)) return;
                  motion.current?.showPiece(i);
                  sound.play({ name: "open" });
                }}
                onFocus={(event) => {
                  if (event.currentTarget.matches(":focus-visible"))
                    motion.current?.showPiece(i);
                }}
              >
                {piece.name}. {piece.line}
              </Link>
            </li>
          ))}
        </ul>
        <span className="paper" aria-hidden="true">
          <i />
          <i />
          <svg viewBox="0 0 35 35">
            <path
              d="M35 1L1 35Q4 16 7 9Q16 6 35 1Z"
              fill="#dfeafa"
              stroke="#292739"
              strokeWidth="1.8"
            />
          </svg>
        </span>
        <div className="sheet" aria-hidden="true">
          <span className="squares" />
          <div className="expanse">
            <ul className="wall">
              {cells.map((cell) => (
                <Drawing
                  key={`${cell.col} ${cell.row}`}
                  {...cell}
                  lit={isSame(cell, focus)}
                  onOpen={open}
                />
              ))}
            </ul>
          </div>
          <span className="beam" />
          <div className="lens">
            <ul className="wall">
              {cells.map((cell) => (
                <Painting
                  key={`${cell.col} ${cell.row}`}
                  {...cell}
                  lit={isSame(cell, focus)}
                  play={play && lit && isSame(cell, focus)}
                />
              ))}
            </ul>
          </div>
        </div>
        <div className="caption" aria-hidden="true">
          <b>
            {shown.name}{" "}
            <small>
              {label && `${label} · `}
              {at + 1} of {pieces.length}
            </small>
          </b>
          <p>{shown.line}</p>
        </div>
      </div>
    </>
  );
}
