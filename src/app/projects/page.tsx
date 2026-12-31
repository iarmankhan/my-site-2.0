import { roomLines } from "@/data/copy";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Work",
  description: roomLines.work,
  path: "/projects",
});

/** Drawn by the layout. */
export default function GalleryPage() {
  return null;
}
