import type { ContactId } from "@/data/contact";
import type { JobId } from "@/data/experience";
import type { PieceId } from "@/data/work";
import { roomOf, type Place, type Room } from "@/lib/places";
import type { Stance } from "./arms";
import type { Mood } from "./art/face";
import type { Setting } from "./art/scenery";
import { outfit, type Outfit } from "./wardrobe";

interface Scene {
  /** What he changes into for this room. */
  own: Outfit;
  stance: Stance;
  mood: Mood;
  /** Degrees his head leans. */
  tilt: number;
  setting: Setting;
  /** He nods along to music. */
  beat?: boolean;
}

const scenes: Record<Room | "torch" | "essay" | "missing", Scene> = {
  home: {
    own: outfit(0, 0, 0, 0),
    stance: "wave",
    mood: "smile",
    tilt: -4,
    setting: "stars",
  },
  work: {
    own: outfit(1, 3, 3, 1),
    stance: "typing",
    mood: "focused",
    tilt: -4,
    setting: "music",
    beat: true,
  },
  torch: {
    own: outfit(1, 3, 3, 1),
    stance: "torch",
    mood: "calm",
    tilt: -2,
    setting: "plain",
  },
  writing: {
    own: outfit(0, 1, 2, 2),
    stance: "sit",
    mood: "thinking",
    tilt: 4,
    setting: "garden",
  },
  essay: {
    own: outfit(0, 1, 2, 0),
    stance: "reading",
    mood: "calm",
    tilt: 3,
    setting: "garden",
  },
  experience: {
    own: outfit(0, 0, 0, 0),
    stance: "stand",
    mood: "smile",
    tilt: 0,
    setting: "plain",
  },
  contact: {
    own: outfit(0, 4, 0, 0),
    stance: "wave",
    mood: "smile",
    tilt: 2,
    setting: "sunny",
  },
  missing: {
    own: outfit(0, 0, 0, 0),
    stance: "stand",
    mood: "dizzy",
    tilt: -4,
    setting: "plain",
  },
};

export function sceneOf(place: Place): Scene {
  if (
    place.page === "torch" ||
    place.page === "essay" ||
    place.page === "missing"
  )
    return scenes[place.page];
  return scenes[roomOf(place)];
}
export const roomOutfit = (room: Room) => scenes[room].own;

/** How he feels on the home page while you point at a link to another room. */
export const peekMood: Record<Room, Mood> = {
  home: "smile",
  work: "smug",
  writing: "thinking",
  experience: "calm",
  contact: "laugh",
};

export type ThingId = PieceId | ContactId;
export const thingMood: Record<ThingId, Mood> = {
  "spit-it-out": "silly",
  wherry: "love",
  "doodle-qr": "wink",
  fonts: "surprised",
  "let-me-finish": "smug",
  tiny: "laugh",
  "by-hand": "focused",
  lessons: "thinking",
  "production-ai": "thinking",
  "backend-platform": "focused",
  "git-tidy": "calm",
  "agentic-debugger": "surprised",
  email: "love",
  github: "smile",
  linkedin: "smile",
  x: "silly",
};
export const isThing = (id: string): id is ThingId => id in thingMood;

/** What his hands say back when you point at a way to reach me. */
export const contactStance: Partial<Record<string, Stance>> = {
  github: "thumb",
  linkedin: "folded",
  x: "peace",
};

/** By slug. An essay without a mood gets the room's. */
export const essayMood: Partial<Record<string, Mood>> = {
  "why-a-doodled-qr-code-still-scans": "wink",
  "a-font-can-run-code": "silly",
  "why-your-index-isnt-used": "surprised",
  "reading-postgres-query-plans": "focused",
  "git-tidy": "calm",
  "hello-world": "smile",
};

/** Soles and the top of his hair, in drawing units. */
const FEET = 368;
const HEAD_TOP = 27;
const FIRST_YEAR = 2018.6;
const THIS_YEAR = 2027;

interface JobLook {
  /** When it ended, in years. It places the mark on the wall. */
  end: number;
  mark: string;
  wear: Outfit;
  stance: Stance;
  mood: Mood;
}

export const jobLooks: Record<JobId, JobLook> = {
  somethings: {
    end: THIS_YEAR,
    mark: "now",
    wear: outfit(0, 0, 0, 0),
    stance: "folded",
    mood: "smile",
  },
  toplegal: {
    end: 2024.4,
    mark: "2024",
    wear: outfit(2, 4, 0, 3),
    stance: "pockets",
    mood: "calm",
  },
  propelius: {
    end: 2023.3,
    mark: "2023",
    wear: outfit(0, 3, 3, 1),
    stance: "thumb",
    mood: "wink",
  },
  zypac: {
    end: 2020.9,
    mark: "2020",
    wear: outfit(1, 1, 1, 0),
    stance: "stand",
    mood: "silly",
  },
  unofox: {
    end: 2019.05,
    mark: "2019",
    wear: outfit(3, 2, 2, 0),
    stance: "stand",
    mood: "surprised",
  },
};
export const isJob = (id: string): id is JobId => id in jobLooks;

/** He is this much of his full size when a job ends. */
export const jobSize = (id: JobId) =>
  0.4 + (0.6 * (jobLooks[id].end - FIRST_YEAR)) / (THIS_YEAR - FIRST_YEAR);
/** How high that is on the wall. */
export const jobHeight = (id: JobId) => FEET - (FEET - HEAD_TOP) * jobSize(id);
