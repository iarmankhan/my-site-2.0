import { ImageResponse } from "next/og";
import { figureImage } from "@/lib/figure-image";
import type { Place } from "@/lib/places";

/** Open Graph / Twitter recommended size. */
export const OG_SIZE = { width: 1200, height: 630 } as const;
export const OG_CONTENT_TYPE = "image/png";

const PAPER = "#fff9ed";
const INK = "#30251f";
const SOFT = "#6e584a";
/** Keeps the shape of the drawing's own frame, 380 by 456. */
const FIGURE = { width: 440, height: 528 } as const;

/**
 * Fetch a single Google Font, subset to the glyphs actually rendered.
 *
 * Subsetting via the `text` param keeps the payload tiny and avoids shipping a
 * font file in the repo. Returns null on any failure so image generation can
 * fall back to the system font rather than crash the build.
 */
async function loadGoogleFont(
  family: string,
  weight: number,
  text: string,
): Promise<ArrayBuffer | null> {
  try {
    const url = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(
      family,
    )}:wght@${weight}&text=${encodeURIComponent(text)}`;
    const css = await (
      await fetch(url, {
        headers: {
          // Ask for a ttf src so the regex below matches reliably.
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        },
      })
    ).text();
    const src = css.match(
      /src: url\((.+?)\) format\('(?:opentype|truetype)'\)/,
    );
    if (!src) return null;
    const res = await fetch(src[1]);
    if (!res.ok) return null;
    return await res.arrayBuffer();
  } catch {
    return null;
  }
}

interface OgImageOptions {
  title: string;
  subtitle?: string;
  /** Where he is, which decides his clothes, his pose and what he carries. */
  place: Place;
}

/** The share image of every page: its title on the site's paper, and him on the floor next to it. */
export async function renderOgImage({
  title,
  subtitle,
  place,
}: OgImageOptions): Promise<ImageResponse> {
  const site = "arman.wtf";
  const [serif, sans] = await Promise.all([
    loadGoogleFont("Young Serif", 400, title),
    loadGoogleFont("Onest", 500, `${subtitle ?? ""}${site}`),
  ]);
  const fonts = [
    serif && { name: "Serif", data: serif, weight: 400 as const },
    sans && { name: "Sans", data: sans, weight: 500 as const },
  ].filter((font) => font !== null);
  const figure = await figureImage(place);
  const size = title.length < 14 ? 128 : title.length < 34 ? 76 : 62;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: PAPER,
        color: INK,
        fontFamily: "Sans",
      }}
    >
      <div
        style={{
          width: 660,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 30,
          padding: "0 0 84px 72px",
        }}
      >
        <div
          style={{
            display: "flex",
            fontFamily: "Serif",
            fontSize: size,
            lineHeight: size > 100 ? 0.95 : 1.12,
            letterSpacing: size * -0.035,
          }}
        >
          {title}
        </div>
        {subtitle && (
          <div
            style={{
              display: "flex",
              fontSize: 28,
              lineHeight: 1.45,
              color: SOFT,
            }}
          >
            {subtitle}
          </div>
        )}
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={figure}
        alt=""
        width={FIGURE.width}
        height={FIGURE.height}
        style={{ position: "absolute", right: 34, bottom: 78 }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 84,
          display: "flex",
          alignItems: "center",
          paddingLeft: 72,
          borderTop: `3px solid ${INK}`,
          background: PAPER,
          fontSize: 25,
        }}
      >
        {site}
      </div>
    </div>,
    { ...OG_SIZE, fonts: fonts.length ? fonts : undefined },
  );
}
