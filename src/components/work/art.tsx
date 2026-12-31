"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { covers } from "@/character/art/covers";
import type { Piece } from "@/data/work";
import { useReducedMotion, useTabVisible } from "@/lib/use-media";
import { clipPath, loadClip, posterPath } from "./clips";

interface Props {
  piece: Piece;
  /** Move while it is on screen. */
  play: boolean;
  eager?: boolean;
}

/** The picture of a piece: a silent clip of the real thing, or a drawing where there is nothing public to film. */
export function Art({ piece, play, eager }: Props) {
  const frame = useRef<HTMLSpanElement>(null);
  const [seen, setSeen] = useState(false);
  // Kept, because a new object would draw the cover again and restart it.
  const cover = useMemo(
    () => (piece.kind === "toy" ? undefined : { __html: covers[piece.slug]() }),
    [piece],
  );
  const still = useReducedMotion();
  const visible = useTabVisible();
  const moving = play && seen && visible && !still;

  useEffect(() => {
    const watcher = new IntersectionObserver(
      ([entry]) => setSeen(entry.isIntersecting),
      { threshold: 0.3 },
    );
    watcher.observe(frame.current!);
    return () => watcher.disconnect();
  }, []);

  return piece.kind === "toy" ? (
    <span className="art" data-art={piece.slug} ref={frame}>
      {/* The clip covers it as soon as it moves, so it has to be this exact file in every view. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={posterPath(piece.slug)}
        alt=""
        width={960}
        height={720}
        draggable={false}
        loading={eager ? undefined : "lazy"}
      />
      {/* A player keeps its film, so the next piece needs a new one. */}
      <Clip key={piece.slug} slug={piece.slug} moving={moving} hidden={still} />
    </span>
  ) : (
    <span
      className={moving ? "art live" : "art"}
      data-art={piece.slug}
      ref={frame}
    >
      <svg
        className="cover ink"
        viewBox="0 0 400 300"
        aria-hidden="true"
        dangerouslySetInnerHTML={cover}
      />
    </span>
  );
}

function Clip({
  slug,
  moving,
  hidden,
}: {
  slug: string;
  moving: boolean;
  hidden: boolean;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const player = video.current!;
    if (!moving) return player.pause();
    let wanted = true;
    void (async () => {
      if (!player.src) {
        const source = await loadClip(slug);
        if (!wanted) return;
        player.src = source;
      }
      // React leaves `muted` out of the markup, and browsers only start silent videos by themselves.
      player.muted = true;
      // Refused when the tab goes away meanwhile. It is asked again when it comes back.
      await player.play().catch(() => {});
    })();
    return () => {
      wanted = false;
    };
  }, [moving, slug]);

  return (
    <video
      ref={video}
      className={started && !hidden ? "started" : undefined}
      data-clip={clipPath(slug)}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden="true"
      onPlaying={() => setStarted(true)}
    />
  );
}
