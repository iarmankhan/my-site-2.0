import { pieces } from "@/data/work";
import { NARROW } from "@/lib/breakpoints";

/** Every clip and its still are filmed 4 by 3, in two widths. */
const SMALL = 1280;
const BIG = 1920;
/**
 * About how wide a picture gets up close, where it is largest. Every view uses
 * it, so that a picture keeps its file when it travels from one to the next.
 */
const LARGEST = 1000;

const small = (slug: string, type: "mp4" | "webp") => `/work/${slug}.${type}`;
const big = (slug: string, type: "mp4" | "webp") =>
  `/work/${slug}-${BIG}.${type}`;

/** The still of a clip, in the size this screen can show. */
export const poster = (slug: string) => ({
  sizes: `${NARROW} 100vw, ${LARGEST}px`,
  srcSet: `${small(slug, "webp")} ${SMALL}w, ${big(slug, "webp")} ${BIG}w`,
  src: small(slug, "webp"),
});

function clipPath(slug: string) {
  const shown = window.matchMedia(NARROW).matches ? window.innerWidth : LARGEST;
  const size = shown * window.devicePixelRatio > SMALL ? big : small;
  return size(slug, "mp4");
}

const loaded = new Map<string, Promise<string>>();

/** Clips are fetched whole and kept, so that changing views never loads one twice. */
export function loadClip(slug: string) {
  const known = loaded.get(slug);
  if (known) return known;
  const path = clipPath(slug);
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
/** The torch can light any of them. */
export function loadPosters() {
  if (postersLoaded) return;
  postersLoaded = true;
  for (const { kind, slug } of pieces) {
    if (kind !== "toy") continue;
    const { sizes, srcSet, src } = poster(slug);
    // `src` last: it starts the download.
    Object.assign(new Image(), { sizes, srcset: srcSet, src });
  }
}
