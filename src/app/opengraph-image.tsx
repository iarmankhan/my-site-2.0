import { roomLines } from "@/data/copy";
import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og";
import { siteConfig } from "@/lib/seo";

export const alt = `${siteConfig.name} and a small drawing of him, waving`;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return renderOgImage({
    title: siteConfig.name,
    subtitle: roomLines.home,
    place: { page: "home" },
  });
}
