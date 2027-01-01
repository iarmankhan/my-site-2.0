import { readFile } from "node:fs/promises";
import path from "node:path";
import { drawFigure, firstLook } from "@/character/figure";
import { library } from "./library";
import type { Place } from "./places";

/** The day colors from base.css. A picture of him has no stylesheet to ask. */
const colors: Record<string, string> = {
  scarlet: "#ed5b39",
  denim: "#748da9",
  sweater: "#518467",
  cobalt: "#4368ad",
  gold: "#ffc04a",
  ground: "#ebd9c2",
};

const pattern = (id: string, color: string) =>
  `<pattern id="tiny-${id}" width="100" height="100" patternUnits="userSpaceOnUse"><rect width="100" height="100" fill="${color}"/><use href="#grain"/></pattern>`;

/** Him as a data URL, for places that take a picture but no page. */
export async function figureImage(place: Place) {
  const grain = await readFile(
    path.join(process.cwd(), "public/tiny-grain.png"),
    "base64",
  );
  const art = drawFigure(firstLook(place, library), "")
    .replace(/var\(--(\w+)\)/g, (_, name: string) => colors[name] ?? "#000")
    // Style transforms have an origin from the stylesheet. Attributes carry their own.
    .replace(
      /data-rig="tilt" style="transform:rotate\(([-\d.]+)deg\)"/,
      'transform="rotate($1 220 173)"',
    )
    .replace(
      /style="transform:translate\((\d+)px,(\d+)px\)"/,
      'transform="translate($1 $2)"',
    )
    .replace(
      /style="transform:translateY\((\d+)px\)"/,
      'transform="translate(0 $1)"',
    );
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="30 -84 380 456" width="760" height="912">
<style>
.ink{fill:none;stroke:#292739;stroke-width:2.7;stroke-linejoin:round;stroke-linecap:round}
.ring{fill:none;stroke:none}
.edge{stroke:#292739;stroke-width:22.8}
.cuff .edge{stroke-width:10.4}
</style>
<defs><image id="grain" width="100" height="100" href="data:image/png;base64,${grain}"/>
${pattern("locks", "#322e38")}${pattern("cotton", "#373744")}${pattern("jeans", colors.denim)}
<pattern id="tiny-hatch" width="4" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><path d="M1 0v5" stroke="#262137" stroke-width=".95" opacity=".45"/></pattern>
<pattern id="tiny-stitches" width="13" height="12" patternUnits="userSpaceOnUse"><path d="m3 3 3 4 3-4" fill="none" stroke="#fffae4" stroke-width="1.25" opacity=".46"/></pattern></defs>
${art}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}
