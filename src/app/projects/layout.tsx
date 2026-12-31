import type { ReactNode } from "react";
import { WorkRoom } from "@/components/work/work-room";

/** The three views live here, so that they can morph. The routes below only say which one, and carry its metadata. */
export default function WorkLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <WorkRoom />
      {children}
    </>
  );
}
