import { group } from "../art/draw";
import type { Layer } from "../figure";

type Joint =
  | "grow"
  | "hop"
  | "sway"
  | "doll"
  | "nod"
  | "dip"
  | "rhythm"
  | "tilt"
  | "frames"
  | "perch"
  | "load"
  | "mark"
  | "falling"
  | "behind"
  | "front"
  | "resting";

/** Finds the moving groups of the drawing and swaps its layers. */
export class Rig {
  private readonly parts = new Map<string, SVGGElement>();
  private readonly drawn = new Map<Layer, string>();

  constructor(
    readonly picture: SVGSVGElement,
    /** False while he first appears and when the visitor prefers less motion. */
    private readonly animated: () => boolean,
  ) {
    for (const part of picture.querySelectorAll<SVGGElement>("[data-rig]"))
      this.parts.set(part.dataset.rig!, part);
  }

  part(name: Joint | Layer) {
    const part = this.parts.get(name);
    if (!part) throw new Error(`The drawing has no part called ${name}`);
    return part;
  }

  /** Things that come and go: what he carries and the page he turns. */
  find(name: "cargo" | "leaf") {
    return this.picture.querySelector<SVGGElement>(`[data-rig="${name}"]`);
  }

  move(name: Joint | Layer, transform: string) {
    this.part(name).style.transform = transform;
  }

  /** Remembers what a layer already shows, so that the first swap leaves it alone. */
  assume(name: Layer, art: string) {
    this.drawn.set(name, art);
  }

  /** Replaces a layer. The old piece leaves while the new one arrives, unless it is a clean cut. */
  swap(name: Layer, art: string, cut = false) {
    if (this.drawn.get(name) === art) return;
    this.drawn.set(name, art);
    const host = this.part(name);
    const old = host.lastElementChild;
    if (cut || !this.animated()) host.replaceChildren();
    else if (old && !old.classList.contains("leaving")) {
      old.classList.add("leaving");
      old.setAttribute("aria-hidden", "true");
      for (const part of old.querySelectorAll("[tabindex]"))
        part.removeAttribute("tabindex");
      for (const part of old.querySelectorAll("[data-rig]"))
        part.removeAttribute("data-rig");
      window.setTimeout(() => old.remove(), 340);
    }
    if (art)
      host.insertAdjacentHTML(
        "beforeend",
        group(art, cut ? 'class="piece cut"' : 'class="piece"'),
      );
  }
}
