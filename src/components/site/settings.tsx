"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { companion } from "@/character/companion";
import { ZenSwitch } from "@/components/essay/zen-switch";
import { nightfall } from "@/lib/nightfall";
import { PullCord } from "@/lib/pull-cord";
import { sound } from "@/lib/sound/sound";
import { theme } from "@/lib/theme";
import { useWhereabouts } from "./place";

/** Once he has settled in, the cord moves a little. */
const NUDGE_MS = 2200;

/** The corner of every page: two knobs on cords, one for the sound and one to pull for the light. An essay has a third, for zen mode. */
export function Settings() {
  const { place } = useWhereabouts();
  return (
    <div id="settings">
      <SoundSwitch />
      {place.page === "essay" && <ZenSwitch />}
      <LightSwitch />
    </div>
  );
}

function SoundSwitch() {
  const muted = useSyncExternalStore(
    sound.subscribe,
    sound.isMuted,
    () => null,
  );
  const label =
    muted === null
      ? "Toggle sounds"
      : muted
        ? "Turn sounds on"
        : "Mute all sounds";
  return (
    <button
      type="button"
      className="hung speaker"
      aria-label={label}
      title={label}
      onClick={() => sound.mute(!sound.isMuted())}
    >
      <span className="cord">
        <span className="knob">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3.5 9.4Q3.4 12 3.5 14.7L7.4 14.8 12.3 19Q12.8 12 12.3 5L7.4 9.3Z" />
            <path
              className="waves"
              d="M15.8 9q2 3 0 6.1M18.7 6.4q3.9 5.5 0 11.3"
            />
            <path className="hush" d="M16.2 9.4l5.3 5.4m.1-5.5-5.4 5.4" />
          </svg>
        </span>
      </span>
    </button>
  );
}

function LightSwitch() {
  const dark = useSyncExternalStore(theme.subscribe, theme.isDark, () => null);
  const button = useRef<HTMLButtonElement>(null);
  const knob = useRef<HTMLSpanElement>(null);
  /** What it is switching to. The page follows a moment later, and you can be quicker. */
  const wanted = useRef<boolean | null>(null);
  const label =
    dark === null
      ? "Toggle dark mode"
      : `Switch to ${dark ? "light" : "dark"} mode`;

  useEffect(() => {
    wanted.current = dark;
  }, [dark]);

  useEffect(() => {
    const listening = new AbortController();
    const cord = new PullCord(button.current!, {
      onClick: () => sound.play({ name: "cord" }),
      onPulled() {
        const next = !(wanted.current ?? theme.isDark());
        wanted.current = next;
        sound.play({ name: next ? "night" : "day" });
        const box = knob.current!.getBoundingClientRect();
        nightfall({
          x: box.x + box.width / 2,
          y: box.y + box.height / 2,
          change() {
            // The last pull counts.
            const now = wanted.current ?? next;
            if (now === theme.isDark()) return;
            theme.set(now);
            companion.nightfall(now);
          },
        });
      },
    });
    cord.listen(listening.signal);
    const hello = window.setTimeout(() => cord.nudge(), NUDGE_MS);
    return () => {
      listening.abort();
      window.clearTimeout(hello);
    };
  }, []);

  return (
    <button
      ref={button}
      type="button"
      className="hung light"
      aria-label={label}
      title={label}
    >
      <span className="cord">
        <span className="knob" ref={knob}>
          <svg className="sun" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="5" />
            <path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4" />
          </svg>
          <svg className="moon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M21 15A10 10 0 0 1 9 3a9.5 9.5 0 1 0 12 12Z" />
          </svg>
        </span>
      </span>
    </button>
  );
}
