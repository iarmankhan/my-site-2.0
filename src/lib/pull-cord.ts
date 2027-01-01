import { Spring } from "./spring";

const REDUCED = "(prefers-reduced-motion: reduce)";
/** How far the cord can stretch, and how far it has when it clicks. In pixels. */
const STRETCH = 92;
const CLICK = 34;
/** Let it back up this much after the click and it has not been pulled. */
const SLACK = 10;
/** It gives a little when it clicks. */
const GIVE = 7;
/** How far it swings to the side, in degrees. */
const SWING = 15;
/** A press that moved less than this is a tap. */
const STILL = 5;
const TUG_MS = 140;
/** The browser's click comes right after the press it belongs to. */
const ECHO_MS = 400;
/** A little longer than the light takes to spread. */
const SPREAD_MS = 900;

interface Ends {
  /** It is down far enough. */
  onClick: () => void;
  /** It was let go after that. */
  onPulled: () => void;
}

/**
 * A cord to pull on. It stretches after your finger, clicks, and springs back
 * when you let go. A tap or a key tugs it for you. Every pull ends once, in
 * `letGo`, and only one that is past the click then counts.
 *
 * It writes --down and --swing, and floor.css draws it.
 */
export class PullCord {
  private readonly down = new Spring(430, 12);
  private readonly swing = new Spring(75, 3.2);
  private held: { pointer: number; x: number; y: number } | null = null;
  private tugging = 0;
  private clicked = false;
  private moved = false;
  private endedAt = -Infinity;
  private spreading?: AbortController;
  private frame = 0;
  private before = 0;

  constructor(
    private readonly button: HTMLElement,
    private readonly ends: Ends,
  ) {}

  listen(signal: AbortSignal) {
    const { button } = this;
    // While the light spreads the browser says that every press is on the root. See nightfall.ts.
    window.addEventListener(
      "pointerdown",
      (event) => {
        const { target, clientX: x, clientY: y } = event;
        const mine =
          (target instanceof Node && button.contains(target)) ||
          (target === document.documentElement && this.isAt(x, y));
        if (!mine) return;
        // Not the start of a swipe to the next room.
        event.stopPropagation();
        this.grab(event);
      },
      { signal, capture: true },
    );
    // Nor the start of a selection, which the next pull would drag along.
    window.addEventListener(
      "mousedown",
      (event) => {
        if (this.held && event.target === document.documentElement)
          event.preventDefault();
      },
      { signal, capture: true },
    );
    // On the window, since the browser can also lose track of who holds the pointer then.
    window.addEventListener("pointermove", (event) => this.follow(event), {
      signal,
    });
    window.addEventListener(
      "pointerup",
      (event) => {
        if (event.pointerId !== this.held?.pointer) return;
        this.follow(event);
        this.endedAt = performance.now();
        this.letGo(this.clicked);
        if (!this.moved) this.tug();
      },
      { signal },
    );
    window.addEventListener(
      "pointercancel",
      ({ pointerId }) => {
        if (pointerId === this.held?.pointer) this.letGo(false);
      },
      { signal },
    );
    // For browsers that scroll or refresh in spite of touch-action.
    button.addEventListener("touchmove", (event) => event.preventDefault(), {
      signal,
      passive: false,
    });
    button.addEventListener(
      "keydown",
      (event) => {
        // A key held down is one pull.
        if (event.repeat && event.key === "Enter") event.preventDefault();
      },
      { signal },
    );
    button.addEventListener(
      "click",
      ({ detail }) => {
        // Presses are dealt with above. This is for keys and screen readers.
        const echo = detail && performance.now() - this.endedAt < ECHO_MS;
        if (!echo && !this.held) this.tug();
      },
      { signal },
    );
    signal.addEventListener("abort", () => {
      this.spreading?.abort();
      window.clearTimeout(this.tugging);
      cancelAnimationFrame(this.frame);
      this.frame = 0;
    });
  }

  /** A breath of wind, to show that it hangs loose. */
  nudge() {
    if (this.held || this.tugging || this.still()) return;
    this.swing.v = 32;
    this.down.v = 70;
    this.run();
  }

  private still() {
    return window.matchMedia(REDUCED).matches;
  }

  private isAt(x: number, y: number) {
    // Zen mode puts the sound away.
    if (getComputedStyle(this.button).visibility === "hidden") return false;
    const box = this.button.getBoundingClientRect();
    return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
  }

  private grab({
    pointerId,
    isPrimary,
    button,
    clientX,
    clientY,
  }: PointerEvent) {
    if (!isPrimary || button !== 0) return;
    // Its end never came.
    if (this.held) this.letGo(false);
    this.finishTug();
    this.held = { pointer: pointerId, x: clientX, y: clientY };
    this.moved = false;
    this.endedAt = -Infinity;
    this.button.setPointerCapture(pointerId);
    this.button.dataset.held = "";
  }

  private follow({ pointerId, clientX, clientY }: PointerEvent) {
    const { held } = this;
    if (pointerId !== held?.pointer) return;
    const dx = clientX - held.x;
    const dy = Math.max(0, clientY - held.y);
    this.moved ||= Math.hypot(dx, clientY - held.y) > STILL;
    // The further down, the harder it pulls back.
    const down = STRETCH * (1 - Math.exp(-dy / STRETCH / 1.1));
    if (!this.clicked && down >= CLICK) this.click();
    else if (this.clicked && down < CLICK - SLACK) this.unclick();
    this.down.to = down + (this.clicked ? GIVE : 0);
    this.swing.to = -SWING * Math.tanh(dx / 90);
    this.run();
  }

  private click() {
    this.clicked = true;
    this.button.dataset.clicked = "";
    this.ends.onClick();
  }

  private unclick() {
    this.clicked = false;
    delete this.button.dataset.clicked;
  }

  /** The end of every pull. */
  private letGo(counts: boolean) {
    this.held = null;
    delete this.button.dataset.held;
    this.unclick();
    this.down.to = 0;
    this.swing.to = 0;
    this.run();
    if (!counts) return;
    this.ends.onPulled();
    this.holdPage();
  }

  /** While the light spreads a touch on the cord is one on the page, which would scroll. */
  private holdPage() {
    this.spreading?.abort();
    const spreading = (this.spreading = new AbortController());
    window.addEventListener(
      "touchstart",
      (event) => {
        const { clientX, clientY } = event.changedTouches[0];
        if (this.isAt(clientX, clientY)) event.preventDefault();
      },
      { signal: spreading.signal, passive: false },
    );
    window.setTimeout(() => spreading.abort(), SPREAD_MS);
  }

  private tug() {
    this.finishTug();
    this.click();
    if (this.still()) return this.letGo(true);
    this.down.to = CLICK + GIVE;
    this.run();
    this.tugging = window.setTimeout(() => this.finishTug(), TUG_MS);
  }

  /** You can be quicker than the cord, and every click counts. */
  private finishTug() {
    if (!this.tugging) return;
    window.clearTimeout(this.tugging);
    this.tugging = 0;
    this.letGo(true);
  }

  private run() {
    if (this.still()) {
      this.down.set(this.down.to);
      this.swing.set(this.swing.to);
      this.draw();
      return;
    }
    if (this.frame) return;
    this.before = performance.now();
    this.frame = requestAnimationFrame(this.step);
  }

  private readonly step = (now: number) => {
    const dt = Math.min(Math.max(now - this.before, 0) / 1000, 0.04);
    this.before = now;
    const springs = [this.down, this.swing];
    const pulled = this.held !== null || this.tugging !== 0;
    for (const spring of springs) {
      if (pulled) {
        // In your hand it does not bounce.
        spring.x += (spring.to - spring.x) * (1 - Math.exp(-dt * 38));
        spring.v = 0;
      } else for (let i = 0; i < 4; i++) spring.step(dt / 4);
    }
    const resting = springs.every(
      ({ x, v, to }) => Math.abs(to - x) < 0.05 && Math.abs(v) < 0.5,
    );
    if (resting) for (const spring of springs) spring.set(spring.to);
    this.draw();
    this.frame = resting ? 0 : requestAnimationFrame(this.step);
  };

  private draw() {
    const { style } = this.button;
    style.setProperty("--down", `${this.down.x.toFixed(2)}px`);
    style.setProperty("--swing", `${this.swing.x.toFixed(2)}deg`);
  }
}
