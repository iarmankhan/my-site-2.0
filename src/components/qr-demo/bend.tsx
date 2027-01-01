import { useCallback, useEffect, useRef, useState } from "react";
import { PAGE_FREE_BITS } from "@/lib/qr-code";
import {
  DOODLE,
  DOODLE_QUIET,
  DOODLE_SIZE,
  drawStage,
  loadDoodle,
  stageAt,
  type Doodle,
  type Stage,
} from "@/lib/qr-doodle";
import { pixels } from "@/lib/qr-picture";
import { Icon } from "./icons";
import {
  Badge,
  Demo,
  Over,
  Slider,
  Switch,
  useNear,
  useVerdict,
} from "./parts";

const SIDE = pixels(DOODLE_SIZE, DOODLE_QUIET);

function describe(stage: Stage): { title: string; detail: string } {
  switch (stage.name) {
    case "plain":
      return {
        title: "Plain code",
        detail: "The link, and the usual filler after it.",
      };
    case "choosing":
      return {
        title: "Spare bits",
        detail: `${stage.chosen} of the ${PAGE_FREE_BITS} spare bits are set the way the drawing wants them.`,
      };
    case "chosen":
      return {
        title: "Spare bits",
        detail: "All of them are set, and 5 chunks are wrong on purpose.",
      };
    case "shrinking":
      return {
        title: "Dots",
        detail: "The squares shrink, because only the middles count.",
      };
    case "drawing":
      return {
        title: "Lines",
        detail: "The pen joins up the dots.",
      };
    case "done":
      return {
        title: "Doodle",
        detail: "Same link, and the decoder never lost it.",
      };
    default: {
      const _exhaustive: never = stage;
      throw new Error(`Unhandled stage: ${_exhaustive}`);
    }
  }
}

/** Step 5: from a plain code to the doodle at the top of the essay. */
export function QrBend() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { verdict, check } = useVerdict(canvas);
  const [position, setPosition] = useState(0);
  const [lines, setLines] = useState(false);
  const [doodle, setDoodle] = useState<Doodle | null>(null);
  const [failed, setFailed] = useState(false);
  const stage = stageAt(position);
  const { title, detail } = describe(stage);

  useNear(
    canvas,
    useCallback((gone: () => boolean) => {
      loadDoodle().then(
        (loaded) => {
          if (!gone()) setDoodle(loaded);
        },
        () => {
          if (!gone()) setFailed(true);
        },
      );
    }, []),
  );

  useEffect(() => {
    if (!canvas.current) return;
    drawStage(canvas.current, stageAt(position), doodle);
    check();
  }, [position, doodle, check]);

  return (
    <Demo>
      <div className="qr-demo-paper">
        <canvas
          ref={canvas}
          width={SIDE}
          height={SIDE}
          role="img"
          aria-label={`QR code on its way to a doodle. ${title}: ${detail}`}
        />
        {lines && doodle && (
          <Over
            size={DOODLE_SIZE}
            quiet={DOODLE_QUIET}
            className="qr-demo-ghost"
          >
            {doodle.strokes.map(({ d, width }, i) => (
              <path key={i} d={d} strokeWidth={width / 2} />
            ))}
          </Over>
        )}
      </div>
      <div className="qr-demo-side">
        <Badge verdict={verdict} />
        <Slider
          label="Plain to doodle"
          value={position}
          text={title}
          min={0}
          step={1}
          from={<Icon name="corner" />}
          to={<Icon name="scribble" />}
          onChange={setPosition}
        />
        <div className="qr-demo-switches">
          <Switch
            icon="eye"
            label="Show the drawing"
            checked={lines}
            onChange={setLines}
          />
        </div>
        <p className="qr-demo-note">
          {failed ? "The drawing didn't load, try a refresh." : detail}
        </p>
      </div>
    </Demo>
  );
}

/** The doodle itself, as the app saved it. */
export function QrDoodle() {
  return (
    <img
      className="qr-demo-doodle"
      src={DOODLE}
      width={390}
      height={390}
      alt="A QR code drawn as a page of marker doodles: the words “still scans!”, an owl, a gem, a house and a popsicle between the three corner squares"
    />
  );
}
