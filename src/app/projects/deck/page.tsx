import type { Metadata } from "next";
import { roomLines } from "@/data/copy";
import { pageMetadata } from "@/lib/seo";

/** The gallery in another shape, so search engines are sent there. */
export const metadata: Metadata = pageMetadata({
  title: "Work",
  description: roomLines.work,
  path: "/projects",
});

/** Drawn by the layout. */
export default function DeckPage() {
  return null;
}
