"use client";

import { icons } from "@/character/art/icons";
import { companion, useCompanion } from "@/character/companion";
import {
  parts,
  wardrobeButtons,
  type Outfit,
  type WardrobeButton,
} from "@/character/wardrobe";

const names = Object.keys(wardrobeButtons) as WardrobeButton[];

// Kept, so that a render does not draw them again.
const drawings = Object.fromEntries(
  names.map((name) => [name, { __html: icons[name] }]),
) as Record<WardrobeButton, { __html: string }>;

/** Says what he has on and what the button changes it to. */
function hints(button: WardrobeButton, worn: Outfit | null) {
  if (button === "shuffle") return { title: "Shuffle his clothes" };
  if (!worn) return {};
  const styles = parts[button];
  const now = styles[worn[button]];
  const next = styles[(worn[button] + 1) % styles.length].toLowerCase();
  return {
    title: `Try ${next}`,
    "aria-label": `${wardrobeButtons[button]}: ${now}. Try ${next}`,
  };
}

export function Wardrobe() {
  const { worn, announcement } = useCompanion();
  return (
    <>
      <div
        id="wardrobe"
        role="group"
        aria-label="Dress him: each button moves to the next style"
      >
        {names.map((name) => (
          <button
            key={name}
            type="button"
            {...hints(name, worn)}
            onClick={() => companion.dress(name)}
          >
            <svg
              viewBox="0 0 64 64"
              aria-hidden="true"
              className="ink"
              dangerouslySetInnerHTML={drawings[name]}
            />
            {wardrobeButtons[name]}
          </button>
        ))}
      </div>
      <div className="sr-only" role="status">
        {announcement}
      </div>
    </>
  );
}
