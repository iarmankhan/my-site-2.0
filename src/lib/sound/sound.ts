import { makeDesk, perform, type Cue } from "./voices";

const KEY = "sound";
const root = () => document.documentElement;
const listeners = new Set<() => void>();

/** Seconds before the same sound may come again, so that nothing piles up. */
const gaps: Record<Cue["name"], number> = {
  hover: 0.09,
  room: 0.12,
  open: 0.2,
  back: 0.2,
  card: 0.05,
  torch: 0.3,
  lit: 0.11,
  clothes: 0.16,
  shuffle: 0.35,
  poke: 0.12,
  toss: 0.6,
  copied: 0.4,
  cord: 0.06,
  night: 0.15,
  day: 0.15,
  hello: 0.2,
};
/** How loud all of it is. */
const VOLUME = 0.7;
/** A click may have to wake the sound up first. After this long its sound would be late. */
const LATE_MS = 250;
/** Long enough for the fade to silence before the audio stops. */
const FADE_MS = 100;

/** These mean you are there, so the browser lets a page make sound from then on. */
const gestures = [
  "pointerdown",
  "pointerup",
  "touchend",
  "click",
  "keydown",
] as const;

class Sound {
  private context?: AudioContext;
  private desk?: ReturnType<typeof makeDesk>;
  private readonly last = new Map<Cue["name"], number>();

  /** As the script in the head first set it. */
  readonly isMuted = () => root().dataset.sound === "off";

  /** Until you click or press something there is no audio at all. */
  listen(signal: AbortSignal) {
    for (const type of gestures)
      window.addEventListener(type, () => this.unlock(), {
        signal,
        capture: true,
        passive: true,
      });
    document.addEventListener(
      "visibilitychange",
      () => {
        if (document.hidden) void this.context?.suspend();
        else this.unlock(false);
      },
      { signal },
    );
    window.addEventListener(
      "storage",
      ({ key, newValue }) => {
        if (key === KEY) this.show(newValue === "off");
      },
      { signal },
    );
  }

  /** iOS also stops the audio by itself, for a call for example, so this runs on every gesture. */
  private unlock(mayStart = true) {
    if (this.isMuted() || (!this.context && !mayStart)) return;
    if (!this.context) {
      if (!("AudioContext" in window)) return;
      this.context = new AudioContext({ latencyHint: "interactive" });
      this.desk = makeDesk(this.context);
      this.desk.out.gain.value = VOLUME;
    }
    // Refused without a gesture. The next one asks again.
    if (this.context.state !== "running") this.context.resume().catch(() => {});
  }

  play(cue: Cue) {
    const { context, desk } = this;
    if (!context || !desk || this.isMuted() || document.hidden) return;
    const now = performance.now();
    const gap = now - (this.last.get(cue.name) ?? -Infinity);
    if (gap < gaps[cue.name] * 1000) return;
    this.last.set(cue.name, now);
    const start = () => {
      if (this.isMuted()) return;
      perform({ ...desk, context, at: context.currentTime + 0.005 }, cue);
    };
    if (context.state === "running") return start();
    context
      .resume()
      .then(() => {
        if (performance.now() - now < LATE_MS) start();
      })
      .catch(() => {});
  }

  mute(muted: boolean) {
    try {
      localStorage.setItem(KEY, muted ? "off" : "on");
    } catch {
      // Without storage the choice lasts as long as the page.
    }
    this.show(muted);
    if (!muted) {
      this.unlock();
      this.play({ name: "hello" });
    }
  }

  private show(muted: boolean) {
    if (muted) root().dataset.sound = "off";
    else delete root().dataset.sound;
    // Silences what is still ringing as well.
    if (this.context && this.desk)
      this.desk.out.gain.setTargetAtTime(
        muted ? 0 : VOLUME,
        this.context.currentTime,
        0.01,
      );
    if (muted)
      window.setTimeout(() => {
        if (this.isMuted()) void this.context?.suspend();
      }, FADE_MS);
    for (const listener of listeners) listener();
  }

  readonly subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };
}

export const sound = new Sound();

/** Runs in the head, so the button is right from the first paint. */
export const soundScript = `try{if(localStorage.getItem("${KEY}")==="off")document.documentElement.dataset.sound="off"}catch(e){}`;
