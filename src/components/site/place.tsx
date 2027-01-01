"use client";

import { createContext, useContext } from "react";
import type { Collection, Library, Place } from "@/lib/places";

interface Whereabouts {
  place: Place;
  library: Library;
  /** Where "All work" leads. */
  collection: Collection;
  /** The URL is already ahead of the page. */
  morphing: boolean;
}

const Context = createContext<Whereabouts | null>(null);
export const PlaceProvider = Context.Provider;

/** The place that is on screen. Between two views of the work this follows the URL a moment later, so that they can morph. */
export function useWhereabouts() {
  const whereabouts = useContext(Context);
  if (!whereabouts) throw new Error("useWhereabouts needs a PlaceProvider");
  return whereabouts;
}
