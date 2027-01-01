"use client";

import { useEffect, useState } from "react";
import { useWhereabouts } from "@/components/site/place";
import { CloseUp } from "./close-up";
import { loadPosters } from "./clips";
import { Gallery } from "./gallery";
import { Torch } from "./torch";
import { ViewSwitch } from "./view-switch";

/** Kept while you visit other pages. */
let lastPaused = false;

/**
 * One list of pieces, seen three ways: on a dark wall with a torch, in a gallery, or one piece up
 * close. The routes under /projects share this, so the pieces can travel from
 * one view to the next.
 */
export function WorkRoom() {
  const { place } = useWhereabouts();
  const [entry] = useState(place);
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
      return (
        <Gallery play={!paused}>
          <ViewSwitch current="gallery" paused={paused} onPause={pause} />
        </Gallery>
      );
    case "torch":
      return (
        <Torch play={!paused} burning={place !== entry}>
          <ViewSwitch current="torch" paused={paused} onPause={pause} />
        </Torch>
      );
    case "look":
      return <CloseUp slug={place.piece} play={!paused} />;
    default:
      return null;
  }
}
