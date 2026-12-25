import type { BenchApi, Concept, Env, Measured, Probe as ProbeType } from "@/lessons/types";
import { clamp01, easeOut, spring } from "@/lessons/reel/engine/motion.js";
import { Probe } from "@/lessons/reel/engine/probe.js";
import { PHOTOS } from "@/lessons/reel/themes/pro/look.js";
import type { View } from "./view";

const FPS = 60;
/** A spring has come to rest this many ms after the last change. */
const REST = 1200;
const FADE = 0.25;

export interface BenchState {
  file: string;
  files: Record<string, string>;
  env: Env;
  /** The code could not be measured; what is drawn is from before. */
  broken: boolean;
}

/**
 * "Try it": the visitor's CSS in a page of its own, on the stage where the film draws one, with the film's measurements
 * of it around it. The page is an iframe, so nothing typed here can reach the rest of the site.
 */
export class Bench implements BenchApi {
  private state: BenchState;
  private readonly first: BenchState;
  /** Two copies of the page: one on show, one to measure, because measuring stops and rewinds transitions. */
  private readonly shown: ProbeType;
  private readonly measured: ProbeType;
  private raw: Measured | null = null;
  private sprung: Measured | null = null;
  private step = spring({ fps: FPS });
  private readonly levels = new Map<string, number>();
  private playing: { key: string; from: number; to: number; seconds: number; start: number; then?: Env } | null = null;
  private direct = false;
  private until = 0;
  private clock = 0;
  private request = 0;
  private removed = false;

  constructor(
    private readonly concept: Concept,
    private readonly view: View,
    host: HTMLElement,
    private readonly still: boolean,
    private readonly onChange: (state: BenchState) => void,
  ) {
    const { lesson } = concept;
    this.first = {
      file: concept.file,
      files: { [concept.file]: concept.code, ...lesson.files, ...concept.files },
      env: { ...concept.env, ...lesson.env },
      broken: false,
    };
    this.state = this.first;
    this.shown = this.open(view.page);
    this.measured = this.open(host);
    const { frame, doc } = this.shown;
    frame.title = "The result of the CSS below";
    const { at, zoom, box } = lesson.live;
    Object.assign(frame.style, { left: `${at[0] - (box?.[0] ?? at[0])}px`, top: `${at[1] - (box?.[1] ?? at[1])}px`, transform: `scale(${zoom})` });
    Object.assign(view.page.style, { left: `${box?.[0] ?? at[0]}px`, top: `${box?.[1] ?? at[1]}px`, width: box ? `${box[2]}px` : "auto", height: box ? `${box[3]}px` : "auto" });
    doc.addEventListener("submit", (event) => event.preventDefault());
    lesson.wire?.(doc, this);
  }

  private open(host: HTMLElement) {
    const probe = new Probe(this.concept.html, host) as unknown as ProbeType;
    this.concept.lesson.live.photos?.forEach((scene, i) => {
      probe.doc.querySelectorAll("img")[i].src = (PHOTOS as Record<string, string>)[scene];
    });
    return probe;
  }

  async start() {
    await Promise.all([this.shown.ready(), this.measured.ready()]);
    if (!this.removed) this.update();
  }

  remove() {
    this.removed = true;
    cancelAnimationFrame(this.request);
    this.shown.remove();
    this.measured.remove();
  }

  // Lessons take these three out of the object they are given, so they carry their own `this`.
  readonly env = () => this.state.env;

  readonly set = (env: Env, direct = false) => {
    this.state = { ...this.state, env: { ...this.state.env, ...env } };
    this.update(direct);
    return this.raw!;
  };

  readonly play = (key: string, to: number, seconds: number, then?: Env) => {
    this.playing = { key, from: Number(this.state.env[key]), to, seconds, start: performance.now(), then };
    this.wake();
  };

  /** `direct`: the change follows a hand, so the drawing must not trail behind it. */
  edit(text: string, direct = false) {
    this.state = { ...this.state, files: { ...this.state.files, [this.state.file]: text } };
    this.update(direct);
  }

  openFile(file: string) {
    this.state = { ...this.state, file };
    this.update();
  }

  reset() {
    this.playing = null;
    this.state = { ...this.first, file: this.state.file };
    this.update();
  }

  private update(direct = false) {
    const { concept, state } = this;
    const { live } = concept.lesson;
    const css = state.files[state.file];
    const scaffold = concept.scaffold?.(state.env) ?? {};
    const dressed = { ...scaffold, base: `${scaffold.base ?? ""} ${live.skin}` };
    let broken = false;
    try {
      this.raw = concept.measure(this.measured.apply(css, dressed), state.env);
    } catch {
      // Any CSS may be typed here, including CSS that leaves nothing to measure.
      broken = true;
    }
    this.shown.apply(css, dressed);
    concept.state?.(this.shown, state.env);
    if (this.raw) live.paint?.(this.shown.doc, this.raw);
    if (live.slow) for (const animation of this.shown.doc.getAnimations()) animation.playbackRate = 1 / live.slow;
    if (broken !== state.broken) this.state = { ...this.state, broken };
    this.direct = direct;
    this.onChange(this.state);
    this.wake();
  }

  private wake() {
    this.until = performance.now() + REST;
    if (this.request) return;
    this.clock = performance.now();
    this.request = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number) => {
    this.request = 0;
    if (this.removed) return;
    if (this.playing) {
      const { key, from, to, seconds, start, then } = this.playing;
      const p = clamp01((now - start) / 1000 / seconds);
      if (p === 1) this.playing = null;
      this.set({ [key]: from + (to - from) * p, ...(p === 1 ? then : {}) }, true);
      cancelAnimationFrame(this.request);
    }
    this.draw(now);
    this.request = now < this.until ? requestAnimationFrame(this.tick) : 0;
  };

  private draw(now: number) {
    if (!this.raw) return;
    const steps = Math.min(6, Math.max(0, Math.round(((now - this.clock) / 1000) * FPS)));
    this.clock += (steps * 1000) / FPS;
    if (now - this.clock > 200) this.clock = now;
    if (this.still) this.sprung = spring({ fps: FPS })(this.raw, true) as Measured;
    else for (let i = 0; i < Math.max(steps, this.sprung ? 0 : 1); i++) this.sprung = this.step(this.raw, this.direct) as Measured;

    const notes = this.concept.lesson.notes(this.raw);
    for (const id of this.levels.keys()) if (!notes.includes(id)) this.levels.delete(id);
    for (const id of notes) this.levels.set(id, this.still ? 1 : clamp01((this.levels.get(id) ?? 0) + steps / FPS / FADE));
    const on = Object.fromEntries([...this.levels].map(([id, level]) => [id, easeOut(level)]));
    this.view.paint({ sprung: this.sprung!, raw: this.raw, on, real: true });

    const { lesson, handle, hues } = this.concept;
    this.view.code(this.state.files[this.state.file], { ...hues, ...lesson.hues?.(this.raw) });
    if (lesson.grip && handle) {
      const [x, y] = handle(this.sprung!, this.raw, lesson.grip.key);
      this.view.grip.style.transform = `translate(${x + 26}px, ${y}px) translate(-50%, -50%)`;
    }
  }
}
