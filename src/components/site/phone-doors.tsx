"use client";

import { useEffect } from "react";
import { NARROW } from "@/lib/breakpoints";
import {
  openPath,
  pathUp,
  roomOf,
  roomPaths,
  rooms,
  type Place,
} from "@/lib/places";
import { sound } from "@/lib/sound/sound";
import { usePastCurtain } from "@/lib/use-past-curtain";
import { BackArrow } from "./arrow";
import { DoorLink, useGo } from "./door";
import { roomNames } from "./floor";
import { useWhereabouts } from "./place";

/** "All work" from something inside a room, "Back" from the room itself. Once its title has scrolled away, that says which room. */
function wayBack(place: Place, past: boolean) {
  switch (place.page) {
    case "look":
    case "story":
    case "lessons":
      return "All work";
    case "lesson":
      return "All lessons";
    case "essay":
      return "All writing";
    case "home":
    case "gallery":
    case "torch":
    case "writing":
    case "experience":
    case "contact":
    case "missing":
      return past ? roomNames[roomOf(place)] : "Back";
    default: {
      const _exhaustive: never = place;
      throw new Error(`Unhandled place: ${JSON.stringify(_exhaustive)}`);
    }
  }
}

/** On a phone: the way out of an open room, and swiping between the shut ones. */
export function PhoneDoors() {
  const { place, collection } = useWhereabouts();
  const go = useGo();
  const room = roomOf(place);
  const past = usePastCurtain();

  useEffect(() => {
    let start: { x: number; y: number } | null = null;
    let swiped = false;
    const listening = new AbortController();
    const { signal } = listening;
    const shut = () => document.documentElement.dataset.room === "shut";

    window.addEventListener(
      "pointerdown",
      ({ isPrimary, target, clientX: x, clientY: y }) => {
        swiped = false;
        const settings =
          target instanceof Element && target.closest("#settings");
        if (
          window.matchMedia(NARROW).matches &&
          shut() &&
          isPrimary &&
          !settings
        )
          start = { x, y };
      },
      { signal },
    );
    window.addEventListener(
      "pointerup",
      ({ clientX, clientY }) => {
        if (!start) return;
        const dx = clientX - start.x;
        const dy = clientY - start.y;
        start = null;
        if (Math.abs(dx) > 45 && Math.abs(dx) > 1.3 * Math.abs(dy)) {
          swiped = true;
          const next = rooms[rooms.indexOf(room) + (dx < 0 ? 1 : -1)];
          if (!next) return;
          sound.play({ name: "room", room: next });
          go(roomPaths[next]);
        } else if (dy < -60) {
          swiped = true;
          sound.play({ name: "open" });
          go(openPath(room));
        }
      },
      { signal },
    );
    window.addEventListener("pointercancel", () => (start = null), { signal });
    // The end of a swipe is not a click on whatever is under it.
    window.addEventListener(
      "click",
      (event) => {
        if (!swiped) return;
        swiped = false;
        event.preventDefault();
        event.stopPropagation();
      },
      { capture: true, signal },
    );
    return () => listening.abort();
  }, [room, go]);

  const out = pathUp(place, collection, { narrow: true, open: true });
  return (
    <>
      <div className="swipe phone-only" aria-hidden="true">
        swipe me
        <svg viewBox="0 0 52 20">
          <path d="M3 7q22 8 44 3m-10-7 11 7-9 8" />
        </svg>
      </div>
      <DoorLink id="shut" className="phone-only" href={out ?? "/"}>
        <BackArrow />
        <span>{wayBack(place, past)}</span>
      </DoorLink>
    </>
  );
}
