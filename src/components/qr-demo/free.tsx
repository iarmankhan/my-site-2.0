import { useEffect, useRef, useState } from "react";
import {
  buildSmall,
  DATA_CHUNKS,
  LINK_CHUNKS,
  linkData,
  QR_LINK,
  type QrCode,
} from "@/lib/qr-code";
import { drawCode, pixels } from "@/lib/qr-picture";
import { sound } from "@/lib/sound/sound";
import { Action, Badge, Demo, Over, useVerdict, type Spot } from "./parts";

const PLAIN = linkData();
const START = buildSmall();
const SIDE = pixels(START.size);
const SWITCHES = 6;

/** The modules whose chunk is one of these, from the top down. */
const spotsIn = (from: number, to: number) =>
  START.bits.flatMap((row, y) =>
    row.flatMap((bit, x): Spot[] =>
      bit >= from * 8 && bit < to * 8 ? [[x, y]] : [],
    ),
  );
const REPAIRS = spotsIn(DATA_CHUNKS, Infinity);
/** Spare modules that start out light, so that every switch starts out off, spread over the code. */
const SPARE = spotsIn(LINK_CHUNKS, DATA_CHUNKS)
  .filter(([x, y]) => !START.modules[y][x])
  .filter((_, i, all) => i % Math.floor(all.length / SWITCHES) === 0)
  .slice(0, SWITCHES);

/** The code with these switches on. Its repairs are worked out again every time. */
function withSwitches(on: readonly boolean[]) {
  const data = [...PLAIN];
  SPARE.forEach(([x, y], i) => {
    const bit = START.bits[y][x];
    if (on[i]) data[bit >> 3] ^= 1 << (7 - (bit & 7));
  });
  return buildSmall(data);
}

interface Flip {
  /** Tells one flip from the next, so that the marks appear again. */
  count: number;
  spare: Spot;
  repairs: Spot[];
}

const OFF = SPARE.map(() => false);

const changed = (before: QrCode, after: QrCode) =>
  REPAIRS.filter(([x, y]) => before.modules[y][x] !== after.modules[y][x]);

/** The marks, in the picture and again in the sentence that explains them. */
const SpareMark = ({ at: [x, y] }: { at: Spot }) => (
  <circle className="qr-demo-spare" cx={x + 0.5} cy={y + 0.5} r="1.25" />
);
const RepairMark = ({ at: [x, y] }: { at: Spot }) => (
  <rect className="qr-demo-repair" x={x} y={y} width="1" height="1" />
);

/** Step 4: flip a bit nobody needs. The repairs follow, and the link stays. */
export function QrFree() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { verdict, check } = useVerdict(canvas);
  const [on, setOn] = useState<readonly boolean[]>(OFF);
  const [flip, setFlip] = useState<Flip | null>(null);

  useEffect(() => {
    if (!canvas.current) return;
    drawCode(canvas.current, withSwitches(on));
    check();
  }, [on, check]);

  function toggle(index: number) {
    // They look like light switches, and the torch has the sound of one.
    sound.play({ name: "torch" });
    const next = on.map((value, i) => (i === index ? !value : value));
    setOn(next);
    setFlip({
      count: (flip?.count ?? 0) + 1,
      spare: SPARE[index],
      repairs: changed(withSwitches(on), withSwitches(next)),
    });
  }

  function reset() {
    setOn(OFF);
    setFlip(null);
  }

  return (
    <Demo>
      <div className="qr-demo-paper">
        <canvas
          ref={canvas}
          width={SIDE}
          height={SIDE}
          role="img"
          aria-label={`QR code with ${on.filter(Boolean).length} of ${SWITCHES} spare bits switched on`}
        />
        {flip && (
          <Over key={flip.count} size={START.size} className="qr-demo-marks">
            {flip.repairs.map((at) => (
              <RepairMark key={at.join()} at={at} />
            ))}
            <SpareMark at={flip.spare} />
          </Over>
        )}
      </div>
      <div className="qr-demo-side">
        <Badge verdict={verdict} />
        <div
          className="qr-demo-bits"
          role="group"
          aria-label={`${SWITCHES} spare bits`}
        >
          <p aria-hidden="true">{SWITCHES} spare bits. Flip one.</p>
          {on.map((value, i) => (
            <button
              key={i}
              type="button"
              role="switch"
              aria-checked={value}
              aria-label={`Spare bit ${i + 1}`}
              onClick={() => toggle(i)}
            >
              <span />
            </button>
          ))}
        </div>
        <div className="qr-demo-result" aria-live="polite">
          {flip ? (
            <>
              <p>
                <svg viewBox="-1 -1 3 3" aria-hidden="true">
                  <SpareMark at={[0, 0]} />
                </svg>
                You flipped 1 spare bit.
              </p>
              <p>
                <svg viewBox="-0.35 -0.35 1.7 1.7" aria-hidden="true">
                  <RepairMark at={[0, 0]} />
                </svg>
                {flip.repairs.length} repair squares changed to match.
              </p>
              {verdict === "scans" && (
                <p>The link is still {QR_LINK.replace("https://", "")}.</p>
              )}
            </>
          ) : (
            <p>
              Each switch is one square in the code that the link doesn&apos;t
              use.
            </p>
          )}
        </div>
        <div className="qr-demo-actions">
          <Action icon="reset" onClick={reset}>
            Start over
          </Action>
        </div>
      </div>
    </Demo>
  );
}
