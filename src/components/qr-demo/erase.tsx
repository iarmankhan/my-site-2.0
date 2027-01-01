import { useEffect, useId, useRef, useState, type PointerEvent } from "react";
import { Mark } from "@/components/site/mark";
import { buildSmall } from "@/lib/qr-code";
import {
  drawCode,
  inModules,
  paint,
  PAPER,
  pixels,
  QUIET,
} from "@/lib/qr-picture";
import { Icon, type IconName } from "./icons";
import {
  Action,
  Badge,
  cursorKeys,
  Demo,
  Over,
  spotOf,
  useVerdict,
  type Spot,
  type Verdict,
} from "./parts";

const CODE = buildSmall();
const SIDE = pixels(CODE.size);

const PATCH = 3;
interface Patch {
  label: string;
  icon: IconName;
  at: Spot;
  /** The note is only shown when the decoder agrees with it. */
  verdict: Verdict;
  note: string;
}
const PATCHES: Patch[] = [
  {
    label: "A corner",
    icon: "corner",
    at: [2, 2],
    verdict: "fails",
    note: "The corner lost its black middle, and the decoder can't find the code any more.",
  },
  {
    label: "The link",
    icon: "link",
    at: [18, 11],
    verdict: "scans",
    note: "Same size hole, right through the link, and it still comes out whole.",
  },
  {
    label: "The small square",
    icon: "alignment",
    at: [17, 17],
    verdict: "fails",
    note: "This decoder lines up its grid with the small square, so it gets lost without it.",
  },
];

type Tool = "eraser" | "marker";
const TOOLS: { id: Tool; label: string }[] = [
  { id: "eraser", label: "Eraser" },
  { id: "marker", label: "Marker" },
];
const BRUSH = 1.6;

const onPaper = (v: number) => Math.min(CODE.size + QUIET, Math.max(-QUIET, v));

/** Step 2: damage the code anywhere and see where it hurts. */
export function QrErase() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { verdict, check } = useVerdict(canvas);
  const [tool, setTool] = useState<Tool>("eraser");
  const [touched, setTouched] = useState(false);
  const [patch, setPatch] = useState<Patch | null>(null);
  const [brush, setBrush] = useState<Spot>([12.5, 12.5]);
  const last = useRef<Spot | null>(null);
  const tools = useId();
  const help = useId();

  useEffect(() => {
    if (canvas.current) drawCode(canvas.current, CODE);
    check();
  }, [check]);

  function dab(from: Spot, to: Spot) {
    if (!canvas.current) return;
    paint(canvas.current, tool, BRUSH, from, to);
    setTouched(true);
    setPatch(null);
    check();
  }

  function spot(event: PointerEvent<HTMLElement>): Spot {
    const [x, y] = spotOf(event, CODE.size);
    return [onPaper(x), onPaper(y)];
  }

  function press(event: PointerEvent<HTMLElement>) {
    if (event.button !== 0 || !event.isPrimary) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const here = spot(event);
    last.current = here;
    setBrush(here);
    dab(here, here);
  }

  function move(event: PointerEvent<HTMLElement>) {
    if (!event.isPrimary) return;
    const here = spot(event);
    setBrush(here);
    if (!last.current) return;
    dab(last.current, here);
    last.current = here;
  }

  function release() {
    last.current = null;
  }

  function erase(next: Patch) {
    if (!canvas.current) return;
    drawCode(canvas.current, CODE);
    const ctx = inModules(canvas.current);
    ctx.fillStyle = PAPER;
    ctx.fillRect(next.at[0], next.at[1], PATCH, PATCH);
    setTouched(true);
    setPatch(next);
    check();
  }

  function reset() {
    if (!canvas.current) return;
    drawCode(canvas.current, CODE);
    setTouched(false);
    setPatch(null);
    check();
  }

  return (
    <Demo>
      <div
        className="qr-demo-paper qr-demo-paintable"
        role="application"
        tabIndex={0}
        aria-label="QR code you can paint on"
        aria-describedby={help}
        onPointerDown={press}
        onPointerMove={move}
        onPointerUp={release}
        onPointerCancel={release}
        onKeyDown={(event) =>
          cursorKeys(
            event,
            ([dx, dy]) =>
              setBrush(([x, y]) => [
                onPaper(Math.floor(x) + 0.5 + dx),
                onPaper(Math.floor(y) + 0.5 + dy),
              ]),
            () => dab(brush, brush),
          )
        }
      >
        <canvas ref={canvas} width={SIDE} height={SIDE} />
        <Over size={CODE.size}>
          <circle
            className="qr-demo-cursor"
            cx={brush[0]}
            cy={brush[1]}
            r={BRUSH / 2}
          />
        </Over>
        <span id={help} hidden>
          Move the brush with the arrow keys and paint with Space.
        </span>
      </div>
      <div className="qr-demo-side">
        <Badge verdict={verdict} />
        <fieldset className="qr-demo-tools">
          <legend>Draw with</legend>
          {TOOLS.map(({ id, label }) => (
            <label key={id} className={tool === id ? "on" : undefined}>
              <input
                type="radio"
                name={tools}
                checked={tool === id}
                autoComplete="off"
                onChange={() => setTool(id)}
              />
              <Icon name={id} />
              <Mark when="current">{label}</Mark>
            </label>
          ))}
        </fieldset>
        <div
          className="qr-demo-actions"
          role="group"
          aria-label="Erase a 3 by 3 patch from"
        >
          <p aria-hidden="true">Or erase a 3×3 patch from</p>
          {PATCHES.map((one) => (
            <Action key={one.label} icon={one.icon} onClick={() => erase(one)}>
              {one.label}
            </Action>
          ))}
          <Action icon="reset" onClick={reset}>
            Start over
          </Action>
        </div>
        <p className="qr-demo-note" aria-live="polite">
          {!touched && "Drag over the code, or start with one of the patches."}
          {patch && patch.verdict === verdict && patch.note}
        </p>
      </div>
    </Demo>
  );
}
