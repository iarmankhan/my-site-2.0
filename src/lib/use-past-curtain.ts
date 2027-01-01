"use client";

import { useSyncExternalStore } from "react";

/** How far down the page the curtain he hangs from is gone, in pixels. */
const CURTAIN = 110;

function subscribe(listener: () => void) {
  window.addEventListener("scroll", listener, { passive: true });
  return () => window.removeEventListener("scroll", listener);
}

/** On a phone: whether the curtain has scrolled away, so that only the way back is left at the top. */
export const usePastCurtain = () =>
  useSyncExternalStore(
    subscribe,
    () => window.scrollY > CURTAIN,
    () => false,
  );
