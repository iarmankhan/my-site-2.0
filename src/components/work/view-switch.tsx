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

const names: Record<Collection, string> = {
  gallery: "Gallery",
  torch: "Torch",
};

export function ViewSwitch({ current, paused, onPause }: Props) {
  const narrow = useNarrow();
  const still = useReducedMotion();
  return (
    <p className="switch">
      {(["torch", "gallery"] as const).map((view) => (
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
        className="knob-button"
        aria-label={
          current === "torch"
            ? "Pause the clips and the torch"
            : "Pause the clips"
        }
        aria-pressed={paused}
        hidden={still}
        onClick={() => onPause(!paused)}
      >
        <span className="knob">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d={
                paused
                  ? "M8 5.4Q13 8.2 18.6 12 13 15.9 8.1 18.6 7.8 12 8 5.4Z"
                  : "M8.6 5.6q.3 6.4 0 12.8M15.5 5.6q-.2 6.4.1 12.8"
              }
            />
          </svg>
        </span>
      </button>
    </p>
  );
}
