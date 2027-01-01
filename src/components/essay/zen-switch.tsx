"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Cord } from "@/components/site/cord";
import { isTyping } from "@/lib/is-typing";
import { sound } from "@/lib/sound/sound";
import { zen } from "@/lib/zen";
import { turnZen } from "./turn-zen";

export const useZen = () =>
  useSyncExternalStore(zen.subscribe, zen.isOn, () => false);

/** His glasses on a cord: zen mode, for reading. Z does the same. Escape leaves it: see arrival.tsx. */
export function ZenSwitch() {
  const on = useZen();

  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "z" || event.repeat) return;
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey)
        return;
      if (event.defaultPrevented || event.isComposing) return;
      if (isTyping(event.target)) return;
      sound.play({ name: "cord" });
      turnZen(!zen.isOn());
    };
    document.addEventListener("keydown", press);
    return () => document.removeEventListener("keydown", press);
  }, []);

  return (
    <Cord
      className="zen"
      label={on ? "Leave zen mode" : "Read in zen mode"}
      aria-keyshortcuts={on ? "Escape" : "Z"}
      title={on ? "Leave zen mode (Esc)" : "Zen mode (Z)"}
      place={1}
      onPull={() => turnZen(!zen.isOn())}
      // Only the note on how to leave ends after the cord does.
      onAnimationEnd={({ animationName }) => {
        if (animationName === "way-out") zen.settle();
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M2.2 9.3Q6 8.3 10 9.3Q10.5 15.9 6.2 16Q2 16 2.2 9.3ZM14 9.3Q18 8.3 21.8 9.3Q22 16 17.8 16Q13.5 15.9 14 9.3ZM10 10.6Q12 9.3 14 10.6" />
      </svg>
    </Cord>
  );
}
