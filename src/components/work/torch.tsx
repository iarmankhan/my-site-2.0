"use client";

import Link from "next/link";
import {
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
import { pieceAt, pieces, type Piece } from "@/data/work";
import { sound } from "@/lib/sound/sound";
import { useReducedMotion } from "@/lib/use-media";
import { Art } from "./art";
import { loadClip } from "./clips";
import { kindLabel } from "./gallery";
import { TorchMotion } from "./torch-motion";

const isModified = (event: MouseEvent) =>
  event.metaKey || event.ctrlKey || event.shiftKey;

/** Nobody hangs pictures straight. */
const leans = [-1.2, 0.7, 0.4, -0.8, 1.1, -0.4, 0.9, -1, 0.5, -0.6, 1.2, -0.7];
const drops = [0.2, -0.7, 0.5, -0.3, 0.6, -0.5, 0.4, -0.2, 0.7, -0.6, 0.1, 0.5];

/** Where a picture hangs, for the three shapes of the wall in torch.css. */
function hook(i: number): CSSProperties {
  // Two rows of five, and the rest on the right, where he is not in the way.
  const low = Math.max(0, i - 9);
  const place: Record<`--${string}`, number> = {
    "--i": i,
    "--wide-column": low ? 2 + low : i % 5,
    "--wide-row": low ? 2 : Math.floor(i / 5),
    "--tall-column": i % 3,
    "--tall-row": Math.floor(i / 3),
    "--lean": leans[i % leans.length],
    "--drop": drops[i % drops.length],
  };
  return place;
}

/** The pencil drawing of a picture, made from the same still. */
function Sketch({ piece }: { piece: Piece }) {
  return (
    <span className="art sketch" data-art={piece.slug}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/work/${piece.slug}-sketch.webp`}
        alt=""
        width={680}
        height={510}
        draggable={false}
      />
    </span>
  );
}

/**
 * All the work on the wall of a dark room, and his torch. By day the wall is a
 * blueprint. Away from the light the pictures are line drawings with their names, and those are the links. The
 * light is a round window on a second wall in front of it, in full color, that
 * only eyes can see. Without the script that one covers everything: lights on.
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
  // It starts on whatever he is carrying, or where you left it.
  const [start] = useState(() => {
    const carried = pieceAt(companion.carrying);
    return carried < 0 ? pieceAt(companion.lit) : carried;
  });
  const [wasBurning] = useState(burning);
  const [focus, setFocus] = useState(start);
  const [lit, setLit] = useState<number | null>(null);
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
      start,
      burning: wasBurning,
      still: () => stillNow.current,
      onFocus(i, byYou) {
        if (byYou) sound.play({ name: "lit", picture: i });
        setFocus(i);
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
          torch.step(-1);
          break;
        case "ArrowRight":
          torch.step(1);
          break;
        case "ArrowUp":
          if (!torch.climb(-1)) return;
          break;
        case "ArrowDown":
          if (!torch.climb(1)) return;
          break;
        default:
          return;
      }
      event.preventDefault();
      if (document.activeElement?.matches(".frame"))
        room.current
          .querySelectorAll<HTMLElement>("a.frame")
          [torch.at].focus({ preventScroll: true });
    };
    document.addEventListener("keydown", keys);
    return () => {
      document.removeEventListener("keydown", keys);
      torch.destroy();
      motion.current = null;
      companion.shine(null);
    };
  }, [start, wasBurning]);

  // After the motion above, so that it is there to be told.
  useEffect(() => {
    motion.current?.allowWander(play && !still);
  }, [play, still, start]);

  useEffect(() => {
    companion.lit = pieces[focus].slug;
  }, [focus]);

  // The next one is fetched early, so it already moves when the light gets there.
  useEffect(() => {
    if (!play || still || lit === null) return;
    const next = pieces[(lit + 1) % pieces.length];
    if (next.kind === "toy") void loadClip(next.slug);
  }, [lit, play, still]);

  function open(event: MouseEvent, i: number) {
    const torch = motion.current;
    if (isModified(event) || !torch) return;
    if (torch.justDragged) event.preventDefault();
    // The keyboard opens any picture.
    else if (event.detail && !torch.pointing && i !== torch.at) {
      event.preventDefault();
      torch.show(i);
    } else {
      torch.show(i);
      sound.play({ name: "open" });
    }
  }

  const shown = pieces[focus];
  const label = kindLabel(shown);
  return (
    <>
      <div className="intro">
        <h1 tabIndex={-1}>Work</h1>
        <p className="door-line phone-only">{roomLines.work}</p>
        <p className="sum hint">
          Point the torch at something. Click to look closer.
        </p>
        {children}
      </div>
      <div className="room" ref={room}>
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
        <div className="plan">
          <ul className="wall">
            {pieces.map((piece, i) => (
              <li
                key={piece.slug}
                style={hook(i)}
                data-lit={i === focus ? "" : undefined}
              >
                <Link
                  className="frame"
                  data-item={piece.slug}
                  href={`/projects/${piece.slug}`}
                  scroll={false}
                  draggable={false}
                  onClick={(event) => open(event, i)}
                  onFocus={(event) => {
                    if (event.currentTarget.matches(":focus-visible"))
                      motion.current?.show(i);
                  }}
                >
                  <Sketch piece={piece} />
                  <b>{piece.name}</b>
                  <span className="sr-only">. {piece.line}</span>
                </Link>
              </li>
            ))}
          </ul>
          <span className="beam" />
          <div className="lens" aria-hidden="true">
            <ul className="wall">
              {pieces.map((piece, i) => (
                <li
                  key={piece.slug}
                  style={hook(i)}
                  data-lit={i === focus ? "" : undefined}
                >
                  <span className="frame">
                    <Art piece={piece} play={play && i === lit} eager />
                    <b>{piece.name}</b>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="caption" aria-hidden="true">
          <b>
            {shown.name}{" "}
            <small>
              {label && `${label} · `}
              {focus + 1} of {pieces.length}
            </small>
          </b>
          <p>{shown.line}</p>
        </div>
      </div>
    </>
  );
}
