"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";
import { companion } from "@/character/companion";
import { turnZen } from "@/components/essay/turn-zen";
import { NARROW } from "@/lib/breakpoints";
import { isTyping } from "@/lib/is-typing";
import {
  isRoomDoor,
  OPEN_PARAM,
  pathUp,
  roomOf,
  rooms,
  type Place,
} from "@/lib/places";
import { sound } from "@/lib/sound/sound";
import { zen } from "@/lib/zen";
import { useGo } from "./door";
import { useWhereabouts } from "./place";
import { playWay } from "./sounds";

/** A page inside a list, and the list it goes back to. */
const isChildOf = (child: Place, parent: Place) =>
  ((parent.page === "torch" || parent.page === "gallery") &&
    (child.page === "look" || child.page === "story")) ||
  (parent.page === "writing" && child.page === "essay") ||
  (parent.page === "lessons" && child.page === "lesson");

const onScreen = (element: HTMLElement) => {
  const { top, bottom } = element.getBoundingClientRect();
  return bottom > 0 && top < window.innerHeight;
};

/**
 * Puts the keyboard where the eyes are: on what you came back from, if the list
 * is where you left it and still shows it, or else on the title.
 */
function focusAfter(before: Place, place: Place, restored: boolean) {
  const back =
    restored && before.page === "look" && isChildOf(before, place)
      ? document.querySelector<HTMLElement>(
          `.room [data-item="${before.piece}"], [data-item="${before.piece}"] .tile`,
        )
      : null;
  const target =
    back && onScreen(back)
      ? back
      : document.querySelector<HTMLElement>("#view h1");
  target?.focus({ preventScroll: true });
}

const address = () => window.location.pathname + window.location.search;

/**
 * Everything that happens once a new place is on screen: he is told, a phone
 * opens or shuts the room, and scroll and focus go where you would expect.
 */
export function Arrival() {
  const { place, library, collection, morphing } = useWhereabouts();
  const go = useGo();
  const open = useSearchParams().has(OPEN_PARAM) || !isRoomDoor(place);
  const last = useRef<{ place: Place; key: string; url: string } | null>(null);
  /** How far down you were in every place you have been. */
  const scrolls = useRef(new Map<string, number>());
  /** Going back or forward, until the page has caught up. */
  const travelling = useRef(false);
  const key = JSON.stringify([place, open]);

  useEffect(() => {
    const listening = new AbortController();
    const { signal } = listening;
    window.addEventListener(
      "popstate",
      () => {
        // A link to a heading on the same page goes nowhere.
        travelling.current = last.current?.url !== address();
      },
      { signal },
    );
    window.addEventListener(
      "scroll",
      () => {
        if (last.current && !travelling.current)
          scrolls.current.set(last.current.key, window.scrollY);
      },
      { signal, passive: true },
    );
    return () => listening.abort();
  }, []);

  useLayoutEffect(() => {
    if (morphing) return;
    const root = document.documentElement;
    const before = last.current;
    last.current = { place, key, url: address() };
    root.dataset.room = open ? "open" : "shut";
    let restored = false;
    if (before) {
      const way =
        rooms.indexOf(roomOf(place)) - rooms.indexOf(roomOf(before.place));
      root.style.setProperty("--dir", way < 0 ? "-1" : "1");
      const returns =
        travelling.current || isChildOf(before.place, place)
          ? scrolls.current.get(key)
          : undefined;
      restored = returns !== undefined;
      if (!window.location.hash) window.scrollTo(0, returns ?? 0);
    }
    scrolls.current.set(key, window.scrollY);
    travelling.current = false;
    companion.arrive(place);
    if (before) focusAfter(before.place, place, restored);
  }, [place, open, key, morphing]);

  useEffect(() => {
    const leave = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      // Out of zen mode first. Only the next one leaves the essay.
      if (place.page === "essay" && zen.isOn()) {
        if (event.isComposing || isTyping(event.target)) return;
        sound.play({ name: "cord" });
        turnZen(false);
        return;
      }
      if (
        event.target instanceof Element &&
        event.target.matches("input, textarea")
      )
        return;
      const narrow = window.matchMedia(NARROW).matches;
      const up = pathUp(place, collection, { narrow, open });
      if (!up) return;
      playWay(place, up, library, open);
      go(up);
    };
    document.addEventListener("keydown", leave);
    return () => document.removeEventListener("keydown", leave);
  }, [place, library, open, collection, go]);

  return null;
}
