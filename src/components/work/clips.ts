import { pieces } from "@/data/work";

export const clipPath = (slug: string) => `/work/${slug}.mp4`;
export const posterPath = (slug: string) => `/work/${slug}.webp`;

const loaded = new Map<string, Promise<string>>();

/** Clips are fetched whole and kept, so that changing views never loads one twice. */
export function loadClip(slug: string) {
  const path = clipPath(slug);
  const known = loaded.get(slug);
  if (known) return known;
  const clip = fetch(path)
    .then((response) => {
      if (!response.ok) throw new Error(`${path}: ${response.status}`);
      return response.blob();
    })
    .then((blob) => URL.createObjectURL(blob))
    // The browser can still try to stream it.
    .catch(() => path);
  loaded.set(slug, clip);
  return clip;
}

let postersLoaded = false;
/** The deck shows them all at once. */
export function loadPosters() {
  if (postersLoaded) return;
  postersLoaded = true;
  for (const { kind, slug } of pieces)
    if (kind === "toy") new Image().src = posterPath(slug);
}
