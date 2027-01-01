import { useEffect, useRef, useState } from "react";
import { buildSmall } from "@/lib/qr-code";
import { blur, drawCode, pixels } from "@/lib/qr-picture";
import { Icon } from "./icons";
import { Badge, Demo, Over, Slider, Switch, useVerdict } from "./parts";

const CODE = buildSmall();
const SIDE = pixels(CODE.size);

/** The spots the decoder reads. */
function Centres() {
  return (
    <Over size={CODE.size} className="qr-demo-centres">
      {CODE.modules.flatMap((row, y) =>
        row.map((_, x) => (
          <circle key={`${x},${y}`} cx={x + 0.5} cy={y + 0.5} r="0.2" />
        )),
      )}
    </Over>
  );
}

/** Step 1: shrink the modules and see that only their middles matter. */
export function QrShrink() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { verdict, check } = useVerdict(canvas);
  const [size, setSize] = useState(100);
  const [blurred, setBlurred] = useState(false);
  const [centres, setCentres] = useState(false);

  useEffect(() => {
    if (!canvas.current) return;
    drawCode(canvas.current, CODE, { dot: size / 100 });
    if (blurred) blur(canvas.current);
    check();
  }, [size, blurred, check]);

  return (
    <Demo>
      <div className="qr-demo-paper">
        <canvas
          ref={canvas}
          width={SIDE}
          height={SIDE}
          role="img"
          aria-label={`QR code with its modules at ${size}% of full size${blurred ? ", out of focus" : ""}`}
        />
        {centres && <Centres />}
      </div>
      <div className="qr-demo-side">
        <Badge verdict={verdict} />
        <Slider
          label="Module size"
          value={size}
          text={`${size}%`}
          min={5}
          step={5}
          from={<Icon name="dots" />}
          to={<Icon name="square" solid />}
          onChange={setSize}
        />
        <div className="qr-demo-switches">
          <Switch
            icon="eye"
            label="Show where it looks"
            checked={centres}
            onChange={setCentres}
          />
          <Switch
            icon="camera"
            label="Out of focus"
            checked={blurred}
            onChange={setBlurred}
          />
        </div>
      </div>
    </Demo>
  );
}
