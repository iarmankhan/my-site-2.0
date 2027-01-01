import { useEffect, useRef, useState } from "react";
import { ALL_CHUNKS, buildSmall, type QrCode } from "@/lib/qr-code";
import { drawCode, type Tint } from "@/lib/qr-picture";
import { Action, Badge, Demo, ModulePad, useVerdict, type Spot } from "./parts";

const CODE = buildSmall();
/** What the standard asks a scanner to repair at this size. */
const PROMISED = 4;
/** What the ten repair chunks can do at the very most, and what jsQR gets out of them. */
const MOST = 5;

const BROKEN: Tint = { dark: "#a33d0c", light: "#ffdcc6" };

const chunkAt = (x: number, y: number) =>
  CODE.bits[y][x] < 0 ? -1 : CODE.bits[y][x] >> 3;

/** Every module of a broken chunk comes out the wrong colour. */
function withBroken(broken: ReadonlySet<number>): QrCode {
  return {
    ...CODE,
    modules: CODE.modules.map((row, y) =>
      row.map((dark, x) => dark !== broken.has(chunkAt(x, y))),
    ),
  };
}

function outline(chunk: number) {
  return CODE.bits
    .flatMap((row, y) =>
      row.map((bit, x) =>
        bit >= 0 && bit >> 3 === chunk ? `M${x} ${y}h1v1h-1z` : "",
      ),
    )
    .join("");
}

function noteFor(count: number) {
  if (count === 0)
    return "Tap a chunk to break it, and tap it again to fix it.";
  if (count < PROMISED)
    return `${count} broken, and ${PROMISED - count} more ${PROMISED - count === 1 ? "is" : "are"} fine.`;
  if (count === PROMISED)
    return "4 broken. That's all a scanner has to fix at this size.";
  if (count === MOST)
    return "5 broken, one more than the standard asks for. This decoder can still fix it.";
  return `${count} broken. There's no way back to the link from here.`;
}

/** Step 3: break chunks until the repairs run out. */
export function QrBreak() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { verdict, check } = useVerdict(canvas);
  const [broken, setBroken] = useState<ReadonlySet<number>>(new Set());
  const [cursor, setCursor] = useState<Spot>([18, 11]);
  const chunk = chunkAt(...cursor);

  useEffect(() => {
    if (!canvas.current) return;
    drawCode(canvas.current, withBroken(broken), {
      tint: (x, y) => (broken.has(chunkAt(x, y)) ? BROKEN : null),
    });
    check();
  }, [broken, check]);

  function toggle([x, y]: Spot) {
    const picked = chunkAt(x, y);
    if (picked < 0) return;
    setBroken((now) => {
      const next = new Set(now);
      if (!next.delete(picked)) next.add(picked);
      return next;
    });
  }

  function breakOne() {
    const whole = Array.from({ length: ALL_CHUNKS }, (_, i) => i).filter(
      (i) => !broken.has(i),
    );
    if (!whole.length) return;
    const pick = whole[Math.floor(Math.random() * whole.length)];
    setBroken(new Set(broken).add(pick));
  }

  return (
    <Demo>
      <ModulePad
        canvas={canvas}
        size={CODE.size}
        cursor={cursor}
        onCursor={setCursor}
        onPick={toggle}
        label="QR code whose chunks you can break"
        help="Move with the arrow keys. Space breaks or fixes the chunk you are on."
      >
        {chunk >= 0 && <path className="qr-demo-cursor" d={outline(chunk)} />}
      </ModulePad>
      <div className="qr-demo-side">
        <Badge verdict={verdict} />
        <div className="qr-demo-budget">
          <p>
            Broken chunks
            <span>
              {broken.size} of {ALL_CHUNKS}
            </span>
          </p>
          <ol aria-hidden="true">
            {Array.from({ length: Math.max(MOST + 1, broken.size) }, (_, i) =>
              i < 12 ? (
                <li
                  key={i}
                  data-used={i < broken.size || undefined}
                  data-extra={i >= PROMISED || undefined}
                />
              ) : null,
            )}
          </ol>
        </div>
        <div className="qr-demo-actions">
          <Action icon="crack" onClick={breakOne}>
            Break one
          </Action>
          <Action icon="reset" onClick={() => setBroken(new Set())}>
            Start over
          </Action>
        </div>
        <p className="qr-demo-note" aria-live="polite">
          {noteFor(broken.size)}
        </p>
      </div>
    </Demo>
  );
}
