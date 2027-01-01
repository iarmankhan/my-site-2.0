import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { Mark } from "@/components/site/mark";
import { QR_LINK } from "@/lib/qr-code";
import { loadReader, pixels, QUIET, type QrReader } from "@/lib/qr-picture";
import { Icon, type IconName } from "./icons";
import "./qr-demo.css";

export type Spot = [number, number];
export type Verdict = "waiting" | "scans" | "fails" | "broken";

/** A code with its controls: side by side where the column has room for both. */
export const Demo = ({ children }: { children: ReactNode }) => (
  <div className="qr-demo">
    <div className="qr-demo-row">{children}</div>
  </div>
);

/** Calls `then` once, when the element is close to the screen. */
export function useNear(
  element: RefObject<Element | null>,
  then: (gone: () => boolean) => void,
) {
  useEffect(() => {
    if (!element.current) return;
    let gone = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        then(() => gone);
      },
      { rootMargin: "600px" },
    );
    observer.observe(element.current);
    return () => {
      gone = true;
      observer.disconnect();
    };
  }, [element, then]);
}

/** What jsQR makes of the canvas. Call `check` after every change; it reads at most once a frame. */
export function useVerdict(canvas: RefObject<HTMLCanvasElement | null>) {
  const [verdict, setVerdict] = useState<Verdict>("waiting");
  const reader = useRef<QrReader | null>(null);
  const frame = useRef(0);

  const check = useCallback(() => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      if (!reader.current || !canvas.current) return;
      setVerdict(reader.current(canvas.current) ? "scans" : "fails");
    });
  }, [canvas]);

  const load = useCallback(
    (gone: () => boolean) => {
      loadReader().then(
        (read) => {
          if (gone()) return;
          reader.current = read;
          check();
        },
        () => {
          if (!gone()) setVerdict("broken");
        },
      );
    },
    [check],
  );
  useNear(canvas, load);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  return { verdict, check };
}

const VERDICTS: Record<
  Verdict,
  { title: string; detail: string; icon: IconName }
> = {
  waiting: { title: "Loading", detail: "Getting the decoder", icon: "wait" },
  scans: {
    title: "Scans",
    detail: QR_LINK.replace("https://", ""),
    icon: "check",
  },
  fails: {
    title: "Doesn't scan",
    detail: "The decoder can't read it",
    icon: "cross",
  },
  broken: {
    title: "No decoder",
    detail: "It didn't load, try a refresh",
    icon: "cross",
  },
};

export function Badge({ verdict }: { verdict: Verdict }) {
  const { title, detail, icon } = VERDICTS[verdict];
  return (
    <p className="qr-demo-badge" data-verdict={verdict} role="status">
      <span className="qr-demo-finder" aria-hidden="true">
        <Icon key={icon} name={icon} />
      </span>
      <span>
        <strong>
          {/* A new word gets a new stroke. */}
          <Mark key={title}>{title}</Mark>
        </strong>
        <span>{detail}</span>
      </span>
    </p>
  );
}

export const viewBox = (size: number, quiet = QUIET) =>
  `${-quiet} ${-quiet} ${size + 2 * quiet} ${size + 2 * quiet}`;

/** Things to show over a code without the decoder seeing them. */
export function Over({
  size,
  quiet,
  className = "",
  children,
}: {
  size: number;
  quiet?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <svg
      className={`qr-demo-over ${className}`}
      viewBox={viewBox(size, quiet)}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const ARROWS: Record<string, Spot> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/** Arrow keys move a cursor from module to module, Space and Enter use it. */
export function cursorKeys(
  event: KeyboardEvent,
  move: (by: Spot) => void,
  use: () => void,
) {
  const arrow = ARROWS[event.key];
  if (!arrow && event.key !== " " && event.key !== "Enter") return;
  event.preventDefault();
  if (arrow) move(arrow);
  else use();
}

/** Where on a code the pointer is, in modules. */
export function spotOf(event: MouseEvent<HTMLElement>, size: number): Spot {
  const box = event.currentTarget.getBoundingClientRect();
  const side = size + 2 * QUIET;
  return [
    ((event.clientX - box.left) / box.width) * side - QUIET,
    ((event.clientY - box.top) / box.height) * side - QUIET,
  ];
}

/** A code whose modules can be picked by mouse, finger or keyboard. */
export function ModulePad({
  canvas,
  size,
  cursor,
  onCursor,
  onPick,
  label,
  help,
  children,
}: {
  canvas: RefObject<HTMLCanvasElement | null>;
  size: number;
  cursor: Spot;
  onCursor: (spot: Spot) => void;
  onPick: (spot: Spot) => void;
  label: string;
  help: string;
  children: ReactNode;
}) {
  const helpId = useId();
  const inside = (v: number) => Math.min(size - 1, Math.max(0, Math.floor(v)));

  function at(event: MouseEvent<HTMLElement>): Spot {
    const [x, y] = spotOf(event, size);
    return [inside(x), inside(y)];
  }

  return (
    <div
      className="qr-demo-paper qr-demo-pad"
      role="application"
      tabIndex={0}
      aria-label={label}
      aria-describedby={helpId}
      onPointerMove={(event) => onCursor(at(event))}
      onClick={(event) => {
        onCursor(at(event));
        onPick(at(event));
      }}
      onKeyDown={(event) =>
        cursorKeys(
          event,
          ([dx, dy]) =>
            onCursor([inside(cursor[0] + dx), inside(cursor[1] + dy)]),
          () => onPick(cursor),
        )
      }
    >
      <canvas ref={canvas} width={pixels(size)} height={pixels(size)} />
      <Over size={size}>{children}</Over>
      <span id={helpId} hidden>
        {help}
      </span>
    </div>
  );
}

export function Switch({
  icon,
  label,
  checked,
  onChange,
}: {
  icon: IconName;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="qr-demo-switch">
      <Icon name={icon} />
      <span>{label}</span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        autoComplete="off"
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  );
}

export function Action({
  icon,
  children,
  onClick,
}: {
  icon: IconName;
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="small-button qr-demo-action"
      onClick={onClick}
    >
      <Icon name={icon} />
      {children}
    </button>
  );
}

export function Slider({
  label,
  value,
  text,
  min,
  step,
  from,
  to,
  onChange,
}: {
  label: string;
  value: number;
  text: string;
  min: number;
  step: number;
  /** Icons for the two ends. */
  from: ReactNode;
  to: ReactNode;
  onChange: (value: number) => void;
}) {
  const id = useId();
  const max = 100;
  const style = {
    "--filled": (value - min) / (max - min),
  } as CSSProperties;
  return (
    <div className="qr-demo-slider">
      <label htmlFor={id}>{label}</label>
      <output htmlFor={id}>{text}</output>
      <div>
        {from}
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          style={style}
          autoComplete="off"
          aria-valuetext={text}
          onChange={(event) => onChange(Number(event.target.value))}
        />
        {to}
      </div>
    </div>
  );
}
