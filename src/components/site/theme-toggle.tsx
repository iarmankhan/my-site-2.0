"use client";

import { useSyncExternalStore } from "react";
import { companion } from "@/character/companion";
import { theme } from "@/lib/theme";

export function ThemeToggle() {
  const dark = useSyncExternalStore(theme.subscribe, theme.isDark, () => null);
  const label =
    dark === null
      ? "Toggle dark mode"
      : `Switch to ${dark ? "light" : "dark"} mode`;

  return (
    <div id="settings">
      <button
        type="button"
        aria-label={label}
        title={label}
        onClick={() => {
          theme.set(!theme.isDark());
          companion.nightfall(theme.isDark());
        }}
      >
        <svg className="sun" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="5" />
          <path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4" />
        </svg>
        <svg className="moon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M21 15A10 10 0 0 1 9 3a9.5 9.5 0 1 0 12 12Z" />
        </svg>
      </button>
    </div>
  );
}
