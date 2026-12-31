"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";
import { companion } from "@/character/companion";
import { NARROW } from "@/lib/breakpoints";
import {
  isRoomDoor,
  OPEN_PARAM,
  pathUp,
  roomOf,
  rooms,
  type Place,
} from "@/lib/places";
import { useGo } from "./door";
import { useWhereabouts } from "./place";

/** A page inside a list, and the list it goes back to. */
const isChildOf = (child: Place, parent: Place) =>
  (parent.page === "gallery" &&
    (child.page === "look" || child.page === "story")) ||
  (parent.page === "deck" && child.page === "look") ||
  (parent.page === "writing" && child.page === "essay") ||
  (parent.page === "lessons" && child.page === "lesson");

/** Puts the keyboard where the eyes are: on what you came back from, or else on the title. */
function focusAfter(before: Place, place: Place) {
  const back =
    before.page === "look" && isChildOf(before, place)
      ? document.querySelector<HTMLElement>(
          `.card[data-item="${before.piece}"], [data-item="${before.piece}"] .tile`,
        )
      : null;
  const target = back ?? document.querySelector<HTMLElement>("#view h1");
  target?.focus({ preventScroll: true });
}

const address = () => window.location.pathname + window.location.search;

/**
 * Everything that happens once a new place is on screen: he is told, a phone
 * opens or shuts the room, and scroll and focus go where you would expect.
 */
export function Arrival() {
  const { place, collection, morphing } = useWhereabouts();
  const go = useGo();
  const open = useSearchParams().has(OPEN_PARAM) || !isRoomDoor(place);
  const last = useRef<{ place: Place; key: string; url: string } | null>(null);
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
    if (before) {
      const way =
        rooms.indexOf(roomOf(place)) - rooms.indexOf(roomOf(before.place));
      root.style.setProperty("--dir", way < 0 ? "-1" : "1");
      const returns =
        travelling.current || isChildOf(before.place, place)
          ? scrolls.current.get(key)
          : undefined;
      if (!window.location.hash) window.scrollTo(0, returns ?? 0);
    }
    travelling.current = false;
    companion.arrive(place);
    if (before) focusAfter(before.place, place);
  }, [place, open, key, morphing]);

  useEffect(() => {
    const leave = (event: KeyboardEvent) => {
      const typing =
        event.target instanceof Element &&
        event.target.matches("input, textarea");
      if (event.key !== "Escape" || event.defaultPrevented || typing) return;
      const narrow = window.matchMedia(NARROW).matches;
      const up = pathUp(place, collection, { narrow, open });
      if (up) go(up);
    };
    document.addEventListener("keydown", leave);
    return () => document.removeEventListener("keydown", leave);
  }, [place, open, collection, go]);

  return null;
}
