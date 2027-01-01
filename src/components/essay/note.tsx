import type { ReactNode } from "react";

/** The drawing of his head, which note-head.tsx puts on the page. */
export const NOTE_HEAD = "note-head";

/** A note in the margin. He says it. */
export const Note = ({ children }: { children: ReactNode }) => (
  <aside className="note">
    <svg aria-hidden="true">
      <use href={`#${NOTE_HEAD}`} />
    </svg>
    <div className="bubble">{children}</div>
  </aside>
);
