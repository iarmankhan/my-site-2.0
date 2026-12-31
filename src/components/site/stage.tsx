"use client";

import { useEffect, useRef, useState } from "react";
import { companion } from "@/character/companion";
import { describe, drawFigure, firstLook } from "@/character/figure";
import { Hanging, HANGING_LAYERS } from "@/character/hanging/hanging";
import { Media } from "@/character/live/media";
import { Tiny } from "@/character/live/tiny";
import { useWhereabouts } from "./place";

// React writes the markup again whenever this object is a new one, which would wipe him out.
const hangingLayers = { __html: HANGING_LAYERS };

/**
 * Where he lives. The server draws him in the pose of the page, and Tiny takes
 * that drawing over in the browser. React never touches what is inside again.
 */
export default function Stage() {
  const { place, library } = useWhereabouts();
  const stage = useRef<HTMLElement>(null);
  const picture = useRef<SVGSVGElement>(null);
  const hang = useRef<HTMLDivElement>(null);
  const [drawing] = useState(() => {
    const look = firstLook(place, library);
    return {
      __html: `<title id="description">${describe(look)}</title>${drawFigure(look)}`,
    };
  });
  const [start] = useState({ place, library });

  useEffect(() => {
    const media = new Media();
    let hanging: Hanging | undefined;
    const tiny = new Tiny({
      ...start,
      stage: stage.current!,
      picture: picture.current!,
      view: document.getElementById("view")!,
      media,
      announce: (announcement) => companion.publish({ announcement }),
      onChange(change) {
        switch (change) {
          case "look":
            companion.publish({ worn: tiny.worn });
            hanging?.dress();
            break;
          case "mood":
            hanging?.feel();
            break;
          case "job":
            companion.publish({ job: tiny.job });
            break;
          case "arrival":
            hanging?.arrive();
            break;
          default: {
            const _exhaustive: never = change;
            throw new Error(`Unhandled change: ${_exhaustive}`);
          }
        }
      },
    });
    hanging = new Hanging(tiny, hang.current!, media);
    companion.wakeUp(tiny);
    return () => {
      companion.sleep();
      hanging?.destroy();
      tiny.destroy();
    };
  }, [start]);

  return (
    <>
      <section id="stage" ref={stage} aria-label="Tiny Arman">
        <svg
          id="picture"
          ref={picture}
          viewBox="30 -84 380 456"
          preserveAspectRatio="xMidYMax meet"
          role="group"
          aria-labelledby="description"
          suppressHydrationWarning
          dangerouslySetInnerHTML={drawing}
        />
      </section>
      <div id="hang" className="phone-only" ref={hang} aria-hidden="true">
        <div className="veil" />
        <svg className="ink" dangerouslySetInnerHTML={hangingLayers} />
      </div>
    </>
  );
}
