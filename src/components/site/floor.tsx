"use client";

import Link from "next/link";
import {
  isRoomDoor,
  openPath,
  roomPaths,
  rooms,
  type Room,
} from "@/lib/places";
import { DoorLink } from "./door";
import { Mark } from "./mark";
import { useWhereabouts } from "./place";
import { Wardrobe } from "./wardrobe";

export const roomNames: Record<Room, string> = {
  home: "Arman Khan",
  work: "Work",
  writing: "Writing",
  experience: "Experience",
  contact: "Contact",
};
/** The button that opens each room on a phone. */
const invitations: Record<Room, string> = {
  home: "About me",
  work: "See the work",
  writing: "Read",
  experience: "All five jobs",
  contact: "Say hi",
};

/** The ground he stands on, with the menu and, at home, his wardrobe. */
export function Floor({ room }: { room: Room | null }) {
  const { place } = useWhereabouts();
  return (
    <div id="floor">
      <DoorLink
        id="open"
        className="phone-only"
        href={openPath(room ?? "home")}
      >
        {invitations[room ?? "home"]}
      </DoorLink>
      <nav aria-label="Main">
        {rooms.map((name) => (
          <Link
            key={name}
            href={roomPaths[name]}
            data-to={name}
            aria-current={
              name !== room ? undefined : isRoomDoor(place) ? "page" : "true"
            }
          >
            <Mark when="current" seed={`menu ${name}`}>
              {name === "home" ? (
                <>
                  <i className="full">{roomNames.home}</i>
                  <i className="short">Home</i>
                </>
              ) : (
                roomNames[name]
              )}
            </Mark>
          </Link>
        ))}
      </nav>
      {place.page === "home" && <Wardrobe />}
      <svg
        className="line"
        viewBox="0 0 1440 8"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          vectorEffect="non-scaling-stroke"
          d="M-4 4.4Q180 2.6 410 4.2T760 3.6T1090 4.6T1444 3.8"
        />
      </svg>
    </div>
  );
}
