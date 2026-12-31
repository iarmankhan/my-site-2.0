"use client";

import { useEffect, useState } from "react";
import { useWhereabouts } from "@/components/site/place";
import { CloseUp } from "./close-up";
import { loadPosters } from "./clips";
import { Deck } from "./deck";
import { Gallery } from "./gallery";
import { ViewSwitch } from "./view-switch";

/** Kept while you visit other pages. */
let lastPaused = false;

/**
 * One list of pieces, seen three ways: the gallery, the deck, or one piece up
 * close. The routes under /projects share this, so the pieces can travel from
 * one view to the next.
 */
export function WorkRoom() {
  const { place } = useWhereabouts();
  const [paused, setPaused] = useState(() => lastPaused);

  useEffect(() => {
    const timer = setTimeout(loadPosters, 1200);
    return () => clearTimeout(timer);
  }, []);

  function pause(next: boolean) {
    lastPaused = next;
    setPaused(next);
  }

  switch (place.page) {
    case "gallery":
    case "deck": {
      const View = place.page === "deck" ? Deck : Gallery;
      return (
        <View play={!paused}>
          <ViewSwitch current={place.page} paused={paused} onPause={pause} />
        </View>
      );
    }
    case "look":
      return <CloseUp slug={place.piece} play={!paused} />;
    default:
      return null;
  }
}
