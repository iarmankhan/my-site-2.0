"use client";

import { useEffect, useRef, type ComponentProps } from "react";
import { PullCord } from "@/lib/pull-cord";
import { sound } from "@/lib/sound/sound";

/** Once he has settled in, the cords move a little. */
const BREEZE_MS = 2200;
/** The breeze comes from the left, and this is how long it takes to the next cord. */
const NEXT_CORD_MS = 90;

interface Props extends Omit<ComponentProps<"button">, "onClick"> {
  label: string;
  /** How many cords hang to the left of it. */
  place: number;
  /** You pulled it, or tapped it, or pressed its key. `knob` is where its knob is. */
  onPull: (knob: DOMRect) => void;
}

/** A knob on a cord from the top edge, and the only kind of switch up there. How it pulls is in lib/pull-cord.ts. */
export function Cord({
  label,
  place,
  onPull,
  className,
  children,
  ...props
}: Props) {
  const button = useRef<HTMLButtonElement>(null);
  const knob = useRef<HTMLSpanElement>(null);
  const pulled = useRef(onPull);

  useEffect(() => {
    pulled.current = onPull;
  }, [onPull]);

  useEffect(() => {
    const listening = new AbortController();
    const cord = new PullCord(button.current!, {
      onClick: () => sound.play({ name: "cord" }),
      onPulled: () => pulled.current(knob.current!.getBoundingClientRect()),
    });
    cord.listen(listening.signal);
    const breeze = window.setTimeout(
      () => cord.nudge(),
      BREEZE_MS + place * NEXT_CORD_MS,
    );
    return () => {
      listening.abort();
      window.clearTimeout(breeze);
    };
  }, [place]);

  return (
    <button
      ref={button}
      type="button"
      className={`hung ${className}`}
      aria-label={label}
      title={label}
      {...props}
    >
      <span className="cord">
        <span className="knob" ref={knob}>
          {children}
        </span>
      </span>
    </button>
  );
}
