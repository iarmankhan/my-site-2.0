import { experience, type JobId } from "@/data/experience";
import { roomOf, type Library, type Place } from "@/lib/places";
import {
  armLayers,
  drawArmLayer,
  isSitting,
  overHands,
  stances,
  type Arm,
  type Stance,
} from "./arms";
import {
  bottom,
  extras,
  glasses,
  headphones,
  headwear,
  shirt,
} from "./art/clothes";
import {
  body,
  group,
  ink,
  line,
  paper,
  path,
  place as at,
  red,
  repeat,
  yellow,
} from "./art/draw";
import { face, lean, portrait, type Mood } from "./art/face";
import { drawProp } from "./art/props";
import {
  bookLean,
  environment,
  laptop,
  mug,
  openBook,
  shutBook,
} from "./art/scenery";
import {
  essayMood,
  jobHeight,
  jobLooks,
  jobSize,
  sceneOf,
  thingMood,
  type ThingId,
} from "./scenes";
import { CAMERA, HEADPHONES, listOutfit, type Outfit } from "./wardrobe";

/** What is on his head: one thing, the pile of essays, or nothing. */
export type Load = ThingId | "books" | "";

/** Everything that decides how he is drawn at rest. */
export interface Look {
  place: Place;
  library: Library;
  job: JobId;
  worn: Outfit;
  stance: Stance;
  mood: Mood;
  load: Load;
  /** The thing on his head shows its other side after a toss. */
  flipped: boolean;
}

/** The parts of the drawing that are swapped as a whole. */
export type Layer =
  | "env"
  | "trousers"
  | "jacket"
  | "accessory"
  | "hat"
  | "phones"
  | "lap"
  | "laptop"
  | "over"
  | "measure"
  | "hint";

export const latestJob = experience[0].id;

/** What he carries into a place. `from` is the piece you were just looking at. */
export function loadFor(place: Place, from?: ThingId): Load {
  switch (place.page) {
    case "look":
      return place.piece;
    case "story":
      return place.study;
    case "gallery":
      return from ?? "spit-it-out";
    case "lessons":
    case "lesson":
      return "lessons";
    case "writing":
    case "essay":
      return "books";
    case "home":
    // His hands are full, and the light is the thing to look at.
    case "torch":
    case "experience":
    case "contact":
    case "missing":
      return "";
    default: {
      const _exhaustive: never = place;
      throw new Error(`Unhandled place: ${JSON.stringify(_exhaustive)}`);
    }
  }
}

/** His face when nothing in particular is going on. `active` is the item you are pointing at. */
export function moodFor(place: Place, job: JobId, active: string): Mood {
  const { mood } = sceneOf(place);
  switch (roomOf(place)) {
    case "experience":
      return jobLooks[job].mood;
    case "writing":
      return (place.page === "writing" && essayMood[active]) || mood;
    case "work":
    case "contact":
      return active in thingMood ? thingMood[active as ThingId] : mood;
    case "home":
      return mood;
  }
}

export function stanceFor(place: Place, job: JobId): Stance {
  if (place.page === "experience") return jobLooks[job].stance;
  return sceneOf(place).stance;
}

/** How he looks on arrival, before he has done anything. The server draws this. */
export function firstLook(place: Place, library: Library): Look {
  const load = loadFor(place);
  return {
    place,
    library,
    job: latestJob,
    worn:
      place.page === "experience"
        ? jobLooks[latestJob].wear
        : sceneOf(place).own,
    stance: stanceFor(place, latestJob),
    mood: moodFor(place, latestJob, load),
    load,
    flipped: false,
  };
}

export const openEssay = ({
  place,
  library,
}: Pick<Look, "place" | "library">) =>
  place.page === "essay" ? library.essays.indexOf(place.slug) : -1;

const button = (action: string, label: string, art: string) =>
  `<g data-act="${action}" role="button" tabindex="0" aria-label="${label}">${art}</g>`;

/** The pile of essays, oldest at the bottom, without the one he is reading. */
function pile(look: Look) {
  const open = openEssay(look);
  return look.library.essays
    .map((slug, i) => ({ slug, i }))
    .reverse()
    .filter(({ i }) => i !== open)
    .map(({ slug, i }, height) =>
      group(
        at(shutBook(i, -height * 17), `translate(${bookLean(i)} 0)`),
        `class="tome" data-tome="${slug}"`,
      ),
    )
    .join("");
}

export function drawCargo(look: Look) {
  if (!look.load) return "";
  return look.load === "books" ? pile(look) : drawProp(look.load, look.flipped);
}

export function drawLoad(look: Look) {
  if (!look.load) return "";
  return button(
    "toss",
    look.load === "books"
      ? "Wobble the books on his head"
      : "Toss the thing on his head",
    `<g data-rig="cargo">${drawCargo(look)}</g><rect class="ring" x="-54" y="-100" width="108" height="100" rx="12"/>`,
  );
}

/** Marks on the door frame, one for each time a job ended. */
function heightMarks(job: JobId) {
  return (
    line("M338 368Q336 140 339-60M352 368Q350 160 353-60", ink, 2.2) +
    line("M345 340v-60m1-40v-90m-1-50v-70", "#c9b89d", 1.3) +
    experience
      .map(({ id }) => {
        const y = jobHeight(id);
        const on = id === job;
        return `<g data-job="${id}" class="${on ? "on" : ""}"><rect x="318" y="${y - 14}" width="96" height="28" fill="transparent" stroke="none"/>${line(`M330 ${y}q14-2 31 0`, on ? red : ink, on ? 4 : 2.6)}<text class="year" x="365" y="${y + 6}">${jobLooks[id].mark}</text></g>`;
      })
      .join("")
  );
}

/** The ruler he is measured with. */
const ruler =
  path("M172-9Q262-12 356-9V0Q262 2 172 0Z", yellow, 'stroke-width="2.2"') +
  repeat(14, (i) => line(`M${184 + i * 12}-9v${i % 2 ? 3.5 : 5.5}`, ink, 1.3));

export const drawRoom = ({ place, job }: Look) => ({
  env:
    environment(sceneOf(place).setting) +
    (roomOf(place) === "work" && place.page !== "torch" ? mug : "") +
    (place.page === "experience" ? heightMarks(job) : ""),
  measure: place.page === "experience" ? ruler : "",
});

/** Says hi on the contact page, and that the thing on his head can be tapped. */
export function drawHint(place: Place, active: string, tapped: boolean) {
  if (place.page === "contact" && !active)
    return group(
      path(
        "M-34-27Q-4-35 31-26Q42-22 40-4Q39 14 22 17L36 31Q14 28 4 19Q-24 21-33 14Q-41 4-40-10Q-40-24-34-27Z",
        paper,
      ) + `<text class="hello" x="0" y="5" text-anchor="middle">hi!</text>`,
      'transform="translate(86 66) rotate(-5)" class="pop"',
    );
  if (place.page === "story" && !tapped)
    return at(
      '<text class="say">tap it!</text><path stroke="var(--blue)" fill="none" stroke-width="2" d="M20 10q4 22 48 20m-12-8 13 8-11 9"/>',
      "translate(66 -36) rotate(-8)",
    );
  return "";
}

export function drawClothes(look: Look) {
  const { worn, stance } = look;
  const sitting = isSitting(stance);
  const typing = stance === "typing";
  const open = openEssay(look);
  const book = open < 0 ? "" : openBook(open);
  const camera = worn.extra === CAMERA;
  const handsBusy = typing || Boolean(book);
  return {
    trousers: sitting ? "" : bottom(worn.bottom, false),
    jacket: shirt(worn.top),
    accessory:
      camera && handsBusy
        ? ""
        : camera && sitting
          ? at(extras(worn.extra), "translate(34 42) scale(.8)")
          : extras(worn.extra),
    lap:
      (sitting
        ? body(group(bottom(worn.bottom, true), 'data-part="bottom"'))
        : "") + book,
    laptop: typing ? laptop : "",
    over: overHands(stance, worn.bottom),
    hat: headwear(worn.head),
    phones: worn.extra === HEADPHONES ? headphones() : "",
  };
}

/** The top of his head, where things land, for each kind of headwear. */
const crowns = [25, 23, 26, 30];

/** Where the moving groups are for a look. The animations set the same transforms. */
export function placements({ place, worn, mood, stance, job }: Look) {
  const crown = crowns[worn.head];
  const experience = place.page === "experience";
  return {
    doll: `translateY(${isSitting(stance) ? 11 : 0}px)`,
    tilt: `rotate(${sceneOf(place).tilt + (lean[mood] ?? 0)}deg)`,
    perch: `translate(220px,${worn.extra === HEADPHONES ? Math.min(crown, 23) : crown}px)`,
    grow: experience ? `scale(${jobSize(job)})` : "none",
    measure: experience ? `translateY(${jobHeight(job) - 1}px)` : "none",
  };
}

/** His left hand waves back when you press it, in the rooms where it is free. */
export const canWave = (place: Place, a: Arm) =>
  (roomOf(place) === "home" || place.page === "contact") &&
  /^(rest|open|peace|thumb)$/.test(a.hand);

const adjective: Partial<Record<Mood, string>> = {
  smile: "happy",
  laugh: "delighted",
  wink: "cheeky",
  love: "smitten",
};
export const describe = ({ mood, worn }: Pick<Look, "mood" | "worn">) =>
  `Tiny Arman in black square glasses, looking ${adjective[mood] ?? mood}. ${listOutfit(worn)}.`;

/** The whole drawing. Moving groups carry data-rig, so the engine can find them. */
export function drawFigure(look: Look, hint = drawHint(look.place, "", false)) {
  const { place, worn, stance, mood } = look;
  const clothes = drawClothes(look);
  const room = drawRoom(look);
  const spot = placements(look);
  const layer = (name: Layer, art: string, attr = "") =>
    `<g data-rig="${name}" ${attr}>${art && group(art, 'class="piece"')}</g>`;
  const arms = armLayers.map((name) =>
    stances[stance]
      .map((a, side) => {
        const art = drawArmLayer(a, name, {
          top: worn.top,
          button: side === 1 && canWave(place, a),
        });
        return side === 0
          ? at(art, "translate(440 0) scale(-1 1)")
          : group(art);
      })
      .join(""),
  );
  const [behind, front, resting] = arms;
  const head = portrait().replace(
    '<g class="face"></g>',
    `<g class="face">${face(mood)}</g>`,
  );
  return `<g class="ink">${layer("env", room.env)}<g data-rig="grow" style="transform:${spot.grow}"><g data-rig="hop"><g data-rig="sway"><g data-rig="doll" style="transform:${spot.doll}">
${body(layer("trousers", clothes.trousers, 'data-part="bottom"'))}
<g class="breathe"><g data-rig="behind">${behind}</g>
${body(layer("jacket", clothes.jacket, 'data-part="top"') + layer("accessory", clothes.accessory, 'data-part="extra"'))}
<g data-rig="nod"><g data-rig="dip"><g data-rig="rhythm"${sceneOf(place).beat ? ' class="beat"' : ""}><g transform="translate(22 0) scale(.9 .95)"><g data-rig="tilt" style="transform:${spot.tilt}">
<g data-act="poke">${head}</g>
${layer("hat", clothes.hat, 'data-part="head"')}
<g data-part="extra"><g data-rig="frames">${glasses()}</g>${layer("phones", clothes.phones)}<rect x="149" y="120" width="142" height="48" fill="transparent" stroke="none"/></g>
<g data-rig="perch" style="transform:${spot.perch}"><g data-rig="load">${drawLoad(look)}</g></g>
</g></g></g></g><g transform="translate(74 88)" data-rig="mark"></g></g></g>
${layer("lap", clothes.lap)}${layer("laptop", clothes.laptop)}<g data-rig="front" class="breathe">${front}</g><g data-rig="resting">${resting}</g>${layer("over", clothes.over)}
</g></g></g></g><g data-rig="measure" style="transform:${spot.measure}">${room.measure && group(room.measure, 'class="piece"')}</g><g data-rig="falling"></g></g>
${layer("hint", hint, 'class="ink"')}`;
}
