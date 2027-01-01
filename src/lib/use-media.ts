"use client";

import { useCallback, useSyncExternalStore } from "react";
import { NARROW } from "./breakpoints";

/** Follows a media query. The server and the first render say no. */
function useMedia(query: string) {
  const subscribe = useCallback(
    (listener: () => void) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", listener);
      return () => media.removeEventListener("change", listener);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export const useNarrow = () => useMedia(NARROW);
export const useReducedMotion = () =>
  useMedia("(prefers-reduced-motion: reduce)");

function subscribeToVisibility(listener: () => void) {
  document.addEventListener("visibilitychange", listener);
  return () => document.removeEventListener("visibilitychange", listener);
}
/** False while the tab is in the background. */
export const useTabVisible = () =>
  useSyncExternalStore(
    subscribeToVisibility,
    () => !document.hidden,
    () => true,
  );
