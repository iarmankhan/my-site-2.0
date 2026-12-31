import { getCaseStudy, type CaseStudyId } from "@/data/case-studies";
import { getPiece, type PieceId } from "@/data/work";

/** Where a URL puts you, and him. */
export type Place =
  | { page: "home" | "gallery" | "deck" | "lessons" }
  | { page: "writing" | "experience" | "contact" | "missing" }
  | { page: "look"; piece: PieceId }
  | { page: "story"; study: CaseStudyId }
  | { page: "essay" | "lesson"; slug: string };

/** The five places in the menu. Every other page belongs to one of them. */
export const rooms = [
  "home",
  "work",
  "writing",
  "experience",
  "contact",
] as const;
export type Room = (typeof rooms)[number];

export const roomPaths: Record<Room, string> = {
  home: "/",
  work: "/projects",
  writing: "/writing",
  experience: "/experience",
  contact: "/contact",
};

/** The addresses that only the content decides. */
export interface Library {
  /** Newest first, as they are listed and piled on his head. */
  essays: string[];
  lessons: string[];
}

const missing: Place = { page: "missing" };

export function parsePlace(pathname: string, library: Library): Place {
  const [area = "", slug, ...rest] = pathname.split("/").filter(Boolean);
  if (rest.length > 0) return missing;
  switch (area) {
    case "":
      return { page: "home" };
    case "projects": {
      if (!slug) return { page: "gallery" };
      if (slug === "deck") return { page: "deck" };
      const piece = getPiece(slug);
      return piece ? { page: "look", piece: piece.slug } : missing;
    }
    case "work": {
      const study = slug ? getCaseStudy(slug) : undefined;
      return study ? { page: "story", study: study.slug } : missing;
    }
    case "writing":
      if (!slug) return { page: "writing" };
      return library.essays.includes(slug) ? { page: "essay", slug } : missing;
    case "lessons":
      if (!slug) return { page: "lessons" };
      return library.lessons.includes(slug)
        ? { page: "lesson", slug }
        : missing;
    case "experience":
      return slug ? missing : { page: "experience" };
    case "contact":
      return slug ? missing : { page: "contact" };
    default:
      return missing;
  }
}

export function roomOf(place: Place): Room {
  switch (place.page) {
    case "home":
    case "missing":
      return "home";
    case "gallery":
    case "deck":
    case "look":
    case "story":
    case "lessons":
    case "lesson":
      return "work";
    case "writing":
    case "essay":
      return "writing";
    case "experience":
      return "experience";
    case "contact":
      return "contact";
    default: {
      const _exhaustive: never = place;
      throw new Error(`Unhandled place: ${JSON.stringify(_exhaustive)}`);
    }
  }
}

/** The three views of the work, which morph into each other. */
export const isWorkView = (place: Place) =>
  place.page === "gallery" || place.page === "deck" || place.page === "look";

/** One of the five menu pages itself, not something inside it. */
export const isRoomDoor = (place: Place) =>
  place.page === "gallery" || (rooms as readonly string[]).includes(place.page);

/** Phones show a menu page as one word and him until it is opened with ?open. */
export const OPEN_PARAM = "open";
export const openPath = (room: Room) => `${roomPaths[room]}?${OPEN_PARAM}`;

/** The view of all the work you last used, for the way back from one piece. */
export type Collection = "gallery" | "deck";
/** Whether this is a phone, and whether its room is open. */
interface Doors {
  narrow: boolean;
  open: boolean;
}

export function collectionPath(collection: Collection, narrow: boolean) {
  if (collection === "deck") return "/projects/deck";
  return narrow ? openPath("work") : roomPaths.work;
}

/** One level up from a place, for Escape and the way back on a phone. Undefined at the top. */
export function pathUp(
  place: Place,
  collection: Collection,
  { narrow, open }: Doors,
): string | undefined {
  const list = (room: Room) => (narrow ? openPath(room) : roomPaths[room]);
  switch (place.page) {
    case "look":
      return collectionPath(collection, narrow);
    case "deck":
      // A view of the room itself, so on a phone the way out shuts the door.
      return roomPaths.work;
    case "story":
    case "lessons":
      return list("work");
    case "lesson":
      return "/lessons";
    case "essay":
      return list("writing");
    case "gallery":
    case "writing":
    case "experience":
    case "contact":
      return narrow && open ? roomPaths[roomOf(place)] : "/";
    case "home":
      return narrow && open ? "/" : undefined;
    case "missing":
      return "/";
    default: {
      const _exhaustive: never = place;
      throw new Error(`Unhandled place: ${JSON.stringify(_exhaustive)}`);
    }
  }
}
