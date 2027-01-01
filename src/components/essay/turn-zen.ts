import { companion } from "@/character/companion";
import { sound } from "@/lib/sound/sound";
import { zen } from "@/lib/zen";

const REDUCED = "(prefers-reduced-motion: reduce)";
/** How far down the window your eyes probably are. */
const EYES = 0.35;
/** This close to the top you have not started reading. */
const TOP = 4;

/**
 * What you are reading: a paragraph, and how far into it. Its lines break
 * elsewhere in the other layout, but the same share of it is above your eyes.
 */
function findPlace(text: HTMLElement) {
  const blocks = [
    ...text.querySelectorAll<HTMLElement>(
      ":scope > :not(.prose), .prose > :not(.note)",
    ),
  ].filter((block) => block.offsetHeight > 0);
  const eyes = window.innerHeight * EYES;
  const block =
    window.scrollY > TOP
      ? blocks.findLast((one) => one.getBoundingClientRect().top <= eyes)
      : undefined;
  const reading = block ?? blocks[0];
  const { top, height } = reading.getBoundingClientRect();
  const share = block ? Math.min((eyes - top) / height, 1) : 0;
  return () => {
    const box = reading.getBoundingClientRect();
    return {
      x: text.getBoundingClientRect().left,
      y: box.top + share * box.height,
    };
  };
}

/** Turns zen mode on or off. The line you are on stays where it is, and the text glides to its new column. */
export function turnZen(on: boolean) {
  const text = document.querySelector<HTMLElement>("#view .text");
  if (on === zen.isOn() || !text) return;
  sound.play({ name: "cord" });
  for (const glide of text.getAnimations()) glide.cancel();
  const reading = window.scrollY > TOP;
  const whereIs = findPlace(text);
  const before = whereIs();
  zen.set(on);
  if (reading)
    window.scrollTo({
      top: window.scrollY + whereIs().y - before.y,
      behavior: "instant",
    });
  companion.stepAside();
  if (window.matchMedia(REDUCED).matches) return;
  const after = whereIs();
  text.animate(
    [
      {
        opacity: 0.1,
        transform: `translate(${before.x - after.x}px,${before.y - after.y}px)`,
      },
      { opacity: 1, offset: 0.6 },
      { opacity: 1, transform: "none" },
    ],
    { duration: 520, easing: "cubic-bezier(.22,.75,.22,1)" },
  );
}
