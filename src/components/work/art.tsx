"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
} from "react";
import { covers } from "@/character/art/covers";
import type { Piece } from "@/data/work";
import { useReducedMotion, useTabVisible } from "@/lib/use-media";
import { loadClip, poster } from "./clips";

interface Props {
  piece: Piece;
  /** Move while it is on screen. */
  play: boolean;
  eager?: boolean;
}

/** An image, or the first letter of its name if there is none. */
export function Still({
  name,
  ...image
}: { name: string } & ComponentProps<"img">) {
  const [missing, setMissing] = useState(false);
  if (missing) return <Blank name={name} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      // It may have failed before React was there to hear of it.
      ref={(element) => {
        if (element?.complete && !element.naturalWidth) setMissing(true);
      }}
      alt=""
      draggable={false}
      // The wall keeps moving while it is unpacked.
      decoding="async"
      {...image}
      onError={() => setMissing(true)}
    />
  );
}

function Blank({ name }: { name: string }) {
  return (
    <span className="blank" aria-hidden="true">
      {name[0]}
    </span>
  );
}

/** The picture of a piece: a silent clip of the real thing, or a drawing where there is nothing public to film. */
export function Art({ piece, play, eager }: Props) {
  const frame = useRef<HTMLSpanElement>(null);
  const [seen, setSeen] = useState(false);
  // Kept, because a new object would draw the cover again and restart it.
  const cover = useMemo(() => {
    const draw = piece.kind === "toy" ? undefined : covers[piece.slug];
    return draw && { __html: draw() };
  }, [piece]);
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
      {/* The clip covers it as soon as it moves, so it has to be the same file in every view. */}
      <Still
        key={`still ${piece.slug}`}
        name={piece.name}
        {...poster(piece.slug)}
        width={1280}
        height={960}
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
      {cover ? (
        <svg
          className="cover ink"
          viewBox="0 0 400 300"
          aria-hidden="true"
          dangerouslySetInnerHTML={cover}
        />
      ) : (
        <Blank name={piece.name} />
      )}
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
      data-clip={slug}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden="true"
      onPlaying={() => setStarted(true)}
    />
  );
}
