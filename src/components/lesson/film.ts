import type { Concept, Frame, Measured, Probe as ProbeType } from "@/lessons/types";
import { spring } from "@/lessons/reel/engine/motion.js";
import { Probe } from "@/lessons/reel/engine/probe.js";
import { compile, FPS } from "@/lessons/reel/engine/timeline.js";
import type { View } from "./view";

/** Frames are measured in slices of this many ms, so that a phone stays responsive while a film loads. */
const SLICE = 12;
const pause = () => new Promise((resolve) => setTimeout(resolve));

/** One lesson as a film: every frame measured in this browser once, then drawn at any time. */
export class Film {
  readonly duration: number;
  readonly files: string[];
  /** The most lines of code it ever shows. */
  readonly lines: number;
  private shown: number | null = null;

  private constructor(
    private readonly concept: Concept,
    private readonly view: View,
    private readonly frames: Frame[],
    private readonly measured: Measured[],
    private readonly sprung: Measured[],
  ) {
    this.duration = frames.length / FPS;
    this.files = [concept.file, ...Object.keys(concept.files ?? {})];
    this.lines = Math.max(...frames.map(({ text, ghost }) => (text + (ghost?.text ?? "")).split("\n").length));
  }

  /** `host` holds the hidden page that is measured. `stand` rewrites CSS this browser does not have. */
  static async load(concept: Concept, view: View, host: HTMLElement, stand: ((css: string) => string) | undefined, signal: AbortSignal) {
    const { frames } = compile(concept, 100) as unknown as { frames: Frame[] };
    const probe = new Probe(concept.html, host) as unknown as ProbeType;
    try {
      await probe.ready();
      const seen = new Map<string, Measured>();
      const step = spring({ fps: FPS });
      const measured: Measured[] = [];
      const sprung: Measured[] = [];
      let from = performance.now();
      for (const { commit, env, live } of frames) {
        if (performance.now() - from > SLICE) {
          await pause();
          if (signal.aborted) return null;
          from = performance.now();
        }
        const key = JSON.stringify([commit, env]);
        let raw = seen.get(key);
        if (!raw) {
          raw = concept.measure(probe.apply(stand ? stand(commit) : commit, concept.scaffold?.(env)), env);
          seen.set(key, raw);
        }
        measured.push(raw);
        sprung.push(step(raw, live) as Measured);
      }
      return signal.aborted ? null : new Film(concept, view, frames, measured, sprung);
    } finally {
      probe.remove();
    }
  }

  fileAt(seconds: number) {
    return this.frames[this.index(seconds)].file;
  }

  private index(seconds: number) {
    return Math.max(0, Math.min(this.frames.length - 1, Math.floor(seconds * FPS + 1e-6)));
  }

  /** Forget what is on the canvas, because something else has drawn on it. */
  reset() {
    this.shown = null;
  }

  draw(seconds: number) {
    const i = this.index(seconds);
    if (i === this.shown) return;
    this.shown = i;
    const frame = this.frames[i];
    const at = (index: number) => ({ sprung: this.sprung[index], raw: this.measured[index], on: this.frames[index].on });
    const parting = new Map<string, string>();
    for (const last of new Set(Object.values(frame.left))) {
      if (last < 0) continue;
      for (const [key, markup] of this.view.saidIn(at(last))) if (frame.left[key.split("#")[0]] === last) parting.set(key, markup);
    }
    this.view.paint({ ...at(i), parting });
    this.view.code(frame.text, this.concept.hues, frame);
    this.view.pointer(frame.mouse, this.sprung[i], this.measured[i], frame.text);
  }
}
