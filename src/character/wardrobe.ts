export const parts = {
  head: ["Textured fringe", "Ball cap", "Beanie", "Bucket hat"],
  top: [
    "Black button-up",
    "Breton stripes",
    "Terminal tee",
    "Hoodie",
    "Knit sweater",
  ],
  bottom: ["Jeans", "Cargo pants", "Shorts", "Track pants"],
  extra: ["Just glasses", "Headphones", "Camera", "Scarf"],
} as const;

export type Part = keyof typeof parts;
export const partNames = Object.keys(parts) as Part[];

export const wardrobeButtons = {
  head: "Head",
  top: "Top",
  bottom: "Bottoms",
  extra: "Extras",
  shuffle: "Shuffle",
} as const;
export type WardrobeButton = keyof typeof wardrobeButtons;

/** Which piece of each part he has on, by its position in `parts`. */
export type Outfit = Readonly<Record<Part, number>>;

export const outfit = (
  head: number,
  top: number,
  bottom: number,
  extra: number,
): Outfit => ({ head, top, bottom, extra });

export const HEADPHONES = 1;
export const CAMERA = 2;

/** The next piece of one part, or something else in every part. */
export function change(worn: Outfit, button: WardrobeButton): Outfit {
  const next = { ...worn };
  for (const part of button === "shuffle" ? partNames : [button]) {
    const count = parts[part].length;
    const skip =
      button === "shuffle" ? Math.floor(Math.random() * (count - 1)) : 0;
    next[part] = (next[part] + 1 + skip) % count;
  }
  return next;
}

export const listOutfit = (worn: Outfit) =>
  partNames.map((part) => parts[part][worn[part]]).join(", ");
