"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import {
  Suspense,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  isWorkView,
  parsePlace,
  roomOf,
  type Collection,
  type Library,
  type Place,
} from "@/lib/places";
import { morph } from "@/lib/morph";
import { Arrival } from "./arrival";
import { Floor } from "./floor";
import { PlaceProvider } from "./place";
import { PhoneDoors } from "./phone-doors";
import { Settings } from "./settings";
import { Sounds } from "./sounds";

// The drawing is a big part of the script. The server's picture of him stays up until it has loaded.
const Stage = dynamic(() => import("./stage"));

/** Layouts that stylesheets and only stylesheets care about. */
function layoutOf(place: Place) {
  switch (place.page) {
    case "gallery":
    case "lessons":
      return { view: "work", mode: "grid" };
    case "torch":
      return { view: "work", mode: "torch" };
    case "look":
      return { view: "work", mode: "look" };
    case "lesson":
      return { view: "work", mode: "lesson" };
    case "story":
      return { view: "story" };
    case "essay":
      return { view: "essay" };
    case "home":
    case "writing":
    case "experience":
    case "contact":
    case "missing":
      return { view: place.page };
    default: {
      const _exhaustive: never = place;
      throw new Error(`Unhandled place: ${JSON.stringify(_exhaustive)}`);
    }
  }
}

/**
 * The frame around every page: the text on one side, him on the other and the
 * floor they share. It stays mounted, so he can walk from page to page.
 */
export function Shell({
  library,
  children,
}: {
  library: Library;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const next = useMemo(
    () => parsePlace(pathname, library),
    [pathname, library],
  );
  const [shown, setShown] = useState(next);
  const [entrance, setEntrance] = useState<"none" | "page">("none");
  const [collection, setCollection] = useState<Collection>("torch");

  // Everything but the three views of the work changes together with the page.
  const morphs = shown !== next && isWorkView(shown) && isWorkView(next);
  if (shown !== next && !morphs) {
    setEntrance("page");
    setShown(next);
  }
  const place = morphs ? shown : next;
  if (
    (place.page === "gallery" || place.page === "torch") &&
    place.page !== collection
  )
    setCollection(place.page);

  useLayoutEffect(() => {
    if (!morphs) return;
    return morph(shown, next, () => {
      setEntrance("none");
      setShown(next);
    });
  }, [shown, next, morphs]);

  const whereabouts = useMemo(
    () => ({ place, library, collection, morphing: morphs }),
    [place, library, collection, morphs],
  );
  const { view: name, mode } = layoutOf(place);

  return (
    <PlaceProvider value={whereabouts}>
      <a href="#view" className="skip-link">
        Skip to content
      </a>
      <Settings />
      <main
        id="view"
        tabIndex={-1}
        data-view={name}
        data-mode={mode}
        className={entrance === "page" ? "enter" : undefined}
      >
        {children}
      </main>
      <Stage />
      <Floor room={place.page === "missing" ? null : roomOf(place)} />
      <Sounds />
      <PhoneDoors />
      <Suspense>
        <Arrival />
      </Suspense>
    </PlaceProvider>
  );
}
