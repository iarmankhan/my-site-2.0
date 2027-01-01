import type { Metadata } from "next";
import { roomLines } from "@/data/copy";
import { pageMetadata } from "@/lib/seo";

/** The same pieces in another view, so search engines are sent there. */
export const metadata: Metadata = pageMetadata({
  title: "Work",
  description: roomLines.work,
  path: "/projects",
});

/** Drawn by the layout. */
export default function GalleryPage() {
  return null;
}
