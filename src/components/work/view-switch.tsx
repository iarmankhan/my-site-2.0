"use client";

import Link from "next/link";
import { Mark } from "@/components/site/mark";
import { collectionPath, type Collection } from "@/lib/places";
import { useNarrow, useReducedMotion } from "@/lib/use-media";

interface Props {
  current: Collection;
  paused: boolean;
  onPause: (paused: boolean) => void;
}

const names: Record<Collection, string> = { gallery: "Gallery", deck: "Deck" };

export function ViewSwitch({ current, paused, onPause }: Props) {
  const narrow = useNarrow();
  const still = useReducedMotion();
  return (
    <p className="switch">
      {(["deck", "gallery"] as const).map((view) => (
        <Link
          key={view}
          href={collectionPath(view, narrow)}
          scroll={false}
          aria-current={view === current ? "true" : undefined}
        >
          <Mark when="current" seed={`switch ${view}`}>
            {names[view]}
          </Mark>
        </Link>
      ))}
      <button
        type="button"
        aria-label={
          current === "deck"
            ? "Pause the clips and the deck"
            : "Pause the clips"
        }
        aria-pressed={paused}
        hidden={still}
        onClick={() => onPause(!paused)}
      >
        {paused ? "Play" : "Pause"}
      </button>
    </p>
  );
}
