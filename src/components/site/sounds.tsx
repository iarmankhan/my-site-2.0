"use client";

import { useEffect } from "react";
import { NARROW } from "@/lib/breakpoints";
import { sound } from "@/lib/sound/sound";
import {
  isRoomDoor,
  OPEN_PARAM,
  parsePlace,
  roomOf,
  rooms,
  type Library,
  type Place,
} from "@/lib/places";
import { useWhereabouts } from "./place";

/** 0 for a room behind its door on a phone, 1 for the room itself, 2 for something in it. */
function depth(place: Place, open: boolean) {
  if (isRoomDoor(place)) return open ? 1 : 0;
  return place.page === "gallery" ? 1 : 2;
}

/** The sound of going from here to an address on this site. */
export function playWay(
  from: Place,
  href: string,
  library: Library,
  open = isOpen(),
) {
  const { pathname, searchParams } = new URL(href, window.location.href);
  const to = parsePlace(pathname, library);
  const room = roomOf(to);
  const before = depth(from, open);
  const after = depth(to, searchParams.has(OPEN_PARAM));
  if (from.page === "look" && to.page === "look") sound.play({ name: "card" });
  else if (after === 2 && to.page !== "missing") sound.play({ name: "open" });
  else if (room !== roomOf(from)) sound.play({ name: "room", room });
  else if (before === 2 || (before === 1 && after === 0 && narrowDoor()))
    sound.play({ name: "back" });
  else if (after > before && narrowDoor()) sound.play({ name: "open" });
  else sound.play({ name: "room", room });
}

const isOpen = () => document.documentElement.dataset.room === "open";
/** Only phones show the doors, though every page knows whether its door is open. */
const narrowDoor = () => window.matchMedia(NARROW).matches;

/** Starts the sound, and plays what links do. Everything else plays where it happens. */
export function Sounds() {
  const { place, library } = useWhereabouts();

  useEffect(() => {
    const listening = new AbortController();
    sound.listen(listening.signal);
    return () => listening.abort();
  }, []);

  useEffect(() => {
    const listening = new AbortController();
    const { signal } = listening;
    const linkAt = (target: EventTarget | null) =>
      target instanceof Element
        ? target.closest<HTMLAnchorElement>("a[href]")
        : null;
    document.addEventListener(
      "pointerover",
      ({ target, relatedTarget, pointerType }) => {
        const link = linkAt(target);
        const room = rooms.find((name) => name === link?.dataset.to);
        if (!room || pointerType === "touch" || linkAt(relatedTarget) === link)
          return;
        sound.play({ name: "hover", room });
      },
      { signal, passive: true },
    );
    document.addEventListener(
      "click",
      (event) => {
        const link = linkAt(event.target);
        // The torch knows whether a click on a picture opens it or only lights it.
        if (!link || link.matches(".frame") || link.target) return;
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        const { origin, hash } = new URL(link.href);
        if (origin !== window.location.origin || hash) return;
        playWay(place, link.href, library);
      },
      // React has changed nothing yet. The end of a swipe never gets here.
      { signal, capture: true },
    );
    return () => listening.abort();
  }, [place, library]);

  return null;
}
