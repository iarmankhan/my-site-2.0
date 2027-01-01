import type { Room } from "@/lib/places";

/** The line under each room's title on a phone, before you open it. Experience shows the current job instead. */
export const roomLines: Record<Exclude<Room, "experience">, string> = {
  home: "Founding Principal Engineer at Somethings",
  work: "Things to play with, two stories from my job, and two small tools.",
  writing:
    "Six essays on doodled QR codes, fonts that run code, Postgres and small tools.",
  contact: "Email, GitHub, LinkedIn or X. Pick whichever is easiest.",
};
