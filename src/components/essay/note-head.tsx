import { glasses, headwear } from "@/character/art/clothes";
import { face, portrait } from "@/character/art/face";
import { NOTE_HEAD } from "./note";

const head = {
  __html:
    portrait().replace(
      '<g class="face"></g>',
      `<g class="face">${face("smile")}</g>`,
    ) +
    headwear(0) +
    glasses(),
};

/** His head, once per page. Every note refers to it, so the drawing stays out of the script. */
export const NoteHead = () => (
  <svg width="0" height="0" className="absolute" aria-hidden="true">
    <symbol id={NOTE_HEAD} viewBox="118 24 204 192">
      <g
        className="ink"
        transform="rotate(3 220 173)"
        dangerouslySetInnerHTML={head}
      />
    </symbol>
  </svg>
);
