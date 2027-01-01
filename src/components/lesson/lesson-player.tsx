"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ChangeEvent, type PointerEvent as ReactPointerEvent } from "react";
import { Mark } from "@/components/site/mark";
import { JetBrainsAndInter } from "./fonts";
import { Support as SupportRow } from "./support";
import { Bench, type BenchState } from "./bench";
import { Film } from "./film";
import { View } from "./view";
import type { Concept, Control, Env, Support } from "@/lessons/types";
import { LOAD } from "@/lessons/reel/load.js";
import { FONTS, ink, VARS } from "@/lessons/reel/themes/pro/look.js";
import "@/lessons/reel/themes/pro/stage.css";
import "./lesson.css";

interface Props {
  slug: string;
  title: string;
  file: string;
  code: string;
  poster: { src: string; width: number; height: number };
  support: Support;
  handle: string;
}

type Mode = "watch" | "try";

const time = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

const icon = (path: string) => (
  <svg aria-hidden viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
    <path d={path} />
  </svg>
);
const PLAY = icon("M4.5 2.6v10.8a.6.6 0 0 0 .92.5l8.3-5.4a.6.6 0 0 0 0-1L5.42 2.1a.6.6 0 0 0-.92.5Z");
const PAUSE = icon("M4 2.5h2.6v11H4zM9.4 2.5H12v11H9.4z");
const AGAIN = icon("M8 2.4a5.6 5.6 0 1 0 5.5 6.7h-1.7A4 4 0 1 1 8 4c1 0 1.9.4 2.6 1L8.4 7.2H14V1.6l-2.2 2.2A5.6 5.6 0 0 0 8 2.4Z");

/** A css-reel film played live in the page, and the same thing with the visitor's own CSS in it. */
export function LessonPlayer({ slug, title, file, code, poster, support, handle }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const rest = useRef<HTMLDivElement>(null);
  const lines = useRef<HTMLDivElement>(null);
  const hidden = useRef<HTMLDivElement>(null);
  const scrubber = useRef<HTMLInputElement>(null);
  const clock = useRef<HTMLSpanElement>(null);
  const said = useRef<HTMLParagraphElement>(null);

  const view = useRef<View | null>(null);
  const film = useRef<Film | null>(null);
  const bench = useRef<Bench | null>(null);
  const seconds = useRef(0);
  /** The visitor has pressed something, so nothing may start by itself any more. */
  const touched = useRef(false);

  const [concept, setConcept] = useState<Concept | null>(null);
  const [ready, setReady] = useState<{ duration: number; lines: number; files: string[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const [mode, setMode] = useState<Mode>("watch");
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [shownFile, setShownFile] = useState(file);
  const [state, setState] = useState<BenchState | null>(null);
  const [supported, setSupported] = useState(true);
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);

  const seek = useCallback((to: number) => {
    if (!film.current) return;
    seconds.current = Math.max(0, Math.min(film.current.duration, to));
    film.current.draw(seconds.current);
    setShownFile(film.current.fileAt(seconds.current));
    if (scrubber.current) {
      scrubber.current.value = String(seconds.current);
      scrubber.current.style.setProperty("--done", `${(seconds.current / film.current.duration) * 100}%`);
      scrubber.current.setAttribute("aria-valuetext", `${time(seconds.current)} of ${time(film.current.duration)}`);
    }
    if (clock.current) clock.current.textContent = time(seconds.current);
  }, []);

  // Load the lesson, then measure the whole film in the background.
  useEffect(() => {
    const abort = new AbortController();
    let made: View | null = null;
    async function load() {
      const [source] = await Promise.all([LOAD[slug as keyof typeof LOAD](), ...FONTS.map((font) => document.fonts.load(font))]);
      if (abort.signal.aborted) return;
      const loaded = source.default as unknown as Concept;
      const { needs, stand } = loaded.lesson;
      const can = !needs || CSS.supports(needs);
      setSupported(can);
      setConcept(loaded);
      made = new View(loaded, { root: root.current!, stage: stage.current!, rest: rest.current!, code: lines.current! });
      view.current = made;
      const result = await Film.load(loaded, made, hidden.current!, can ? undefined : stand, abort.signal);
      if (!result) return;
      film.current = result;
      result.draw(0);
      setReady({ duration: result.duration, lines: result.lines, files: result.files });
    }
    load().catch((error) => {
      if (abort.signal.aborted) return;
      console.error(error);
      setFailed(true);
    });
    return () => {
      abort.abort();
      bench.current?.remove();
      made?.remove();
      view.current = film.current = bench.current = null;
      seconds.current = 0;
      setReady(null);
      setConcept(null);
    };
  }, [slug]);

  // Start by itself once it is in sight, unless the visitor asked for less motion, and stop when it is scrolled away.
  useEffect(() => {
    if (!ready) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const watcher = new IntersectionObserver(
      ([{ intersectionRatio }]) => {
        if (intersectionRatio < 0.1) setPlaying(false);
        else if (intersectionRatio > 0.6 && !touched.current && !calm) {
          touched.current = true;
          setPlaying(true);
        }
      },
      { threshold: [0, 0.1, 0.65, 1] },
    );
    watcher.observe(stage.current!);
    return () => watcher.disconnect();
  }, [ready]);

  useEffect(() => {
    if (!playing) return;
    let request = 0;
    let last = performance.now();
    const tick = (now: number) => {
      seek(seconds.current + Math.min(0.1, Math.max(0, now - last) / 1000));
      last = now;
      if (seconds.current >= film.current!.duration) {
        setPlaying(false);
        setEnded(true);
      } else request = requestAnimationFrame(tick);
    };
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [playing, seek]);

  // A screen reader hears what the picture says, once it has stopped changing.
  useEffect(() => {
    if (mode !== "try") return;
    const timer = setTimeout(() => {
      if (said.current && view.current) said.current.textContent = view.current.words;
    }, 700);
    return () => clearTimeout(timer);
  }, [mode, state]);

  function toggle() {
    touched.current = true;
    if (ended || seconds.current >= (film.current?.duration ?? 0)) seek(0);
    setEnded(false);
    setPlaying((now) => !now);
  }

  function scrub(event: ChangeEvent<HTMLInputElement>) {
    touched.current = true;
    setPlaying(false);
    setEnded(false);
    seek(Number(event.target.value));
  }

  function watch() {
    if (mode === "watch") return;
    bench.current?.remove();
    bench.current = null;
    setMode("watch");
    film.current?.reset();
    seek(seconds.current);
  }

  function tryIt() {
    if (mode === "try" || !concept || !view.current || !ready) return;
    touched.current = true;
    setPlaying(false);
    setMode("try");
    view.current.pointer(null, {}, {}, "");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const made = new Bench(concept, view.current, hidden.current!, still, setState);
    bench.current = made;
    void made.start();
  }

  async function copy() {
    const text = mode === "try" && state ? state.files[state.file] : (concept?.files?.[shownFile] ?? code);
    try {
      await navigator.clipboard.writeText(text);
      setCopied("yes");
    } catch {
      setCopied("no");
    }
    window.setTimeout(() => setCopied(null), 1600);
  }

  function drag(event: ReactPointerEvent<HTMLDivElement>) {
    const grip = concept?.lesson.grip;
    const target = event.target as HTMLElement;
    if (!grip || mode !== "try" || !target.classList.contains("lesson-grip") || !bench.current || !view.current) return;
    event.preventDefault();
    target.setPointerCapture(event.pointerId);
    const scale = view.current.scale * concept.lesson.live.zoom;
    const [from, start] = [event.clientX, Number(bench.current.env()[grip.key])];
    const move = ({ clientX }: PointerEvent) =>
      bench.current?.set({ [grip.key]: Math.round(Math.max(grip.min, Math.min(grip.max, start + (clientX - from) / scale))) }, true);
    const stop = () => {
      target.removeEventListener("pointermove", move);
      target.removeEventListener("pointerup", stop);
      target.removeEventListener("pointercancel", stop);
    };
    target.addEventListener("pointermove", move);
    target.addEventListener("pointerup", stop);
    target.addEventListener("pointercancel", stop);
  }

  const trying = mode === "try" && state !== null && concept !== null;
  const text = trying ? state.files[state.file] : code;
  const files = trying ? Object.keys(state.files) : (ready?.files ?? [file]);
  const here = trying ? state.file : shownFile;
  const rows = Math.max(ready?.lines ?? code.split("\n").length, trying ? text.split("\n").length : 0);
  const columns = Math.max(...text.split("\n").map((line) => line.length)) + 2;
  const onFallback = Boolean(support.fallback && concept?.files?.[here]);
  const lesson = concept?.lesson;
  const notice = failed
    ? "The interactive version could not be loaded. The code and the explanation are all here."
    : supported || !lesson || onFallback
      ? null
      : trying
        ? (lesson.missing ?? "This browser does not have this CSS yet. What you see is what it makes of the code.")
        : (lesson.standing ?? "This browser does not have this CSS yet, so the picture will not match the words.");

  return (
    <div ref={root} className="lesson" data-mode={mode} style={{ ...VARS, "--rows": rows } as CSSProperties}>
      <JetBrainsAndInter />
      <div className="lesson-head">
        <div className="lesson-modes" role="group" aria-label="Mode">
          <button type="button" aria-pressed={mode === "watch"} onClick={watch}>
            Watch
          </button>
          <button type="button" aria-pressed={mode === "try"} onClick={tryIt} disabled={!ready}>
            Try it
          </button>
        </div>
        {trying && (
          <>
            <p className="lesson-hint">{lesson?.hint}</p>
            <button type="button" className="lesson-reset" onClick={() => bench.current?.reset()}>
              Reset
            </button>
          </>
        )}
      </div>

      <div ref={stage} className="lesson-stage" role="group" aria-label={trying ? "Result" : `${title}, animated. The text below explains the same thing.`} onPointerDown={drag}>
        {!concept && (
          // The first frame of the film, so that the page has a picture before the lesson has loaded.
          // eslint-disable-next-line @next/next/no-img-element
          <img className="lesson-poster" src={poster.src} width={poster.width} height={poster.height} alt="" />
        )}
      </div>
      <div ref={rest} className="lesson-rest" />

      {trying ? (
        <div className="lesson-controls">
          {lesson?.controls?.map((control, i) => <Knob key={i} control={control} bench={bench.current!} state={state} />)}
        </div>
      ) : (
        <div className="lesson-transport">
          <button type="button" onClick={toggle} disabled={!ready} aria-label={playing ? "Pause" : ended ? "Play again" : "Play"}>
            {playing ? PAUSE : ended ? AGAIN : PLAY}
          </button>
          <input ref={scrubber} type="range" min={0} max={ready?.duration ?? 1} step={1 / 60} defaultValue={0} onChange={scrub} disabled={!ready} aria-label="Position" />
          <span className="lesson-time">
            <span ref={clock}>0:00</span> / {ready ? time(ready.duration) : "–:––"}
          </span>
        </div>
      )}

      {notice && (
        <p className="lesson-notice" role="status">
          {notice}
        </p>
      )}

      <div className="lesson-editor">
        <div className="lesson-bar">
          <div className="lesson-files">
            {files.map((name) => (
              <button key={name} type="button" aria-pressed={name === here} disabled={!trying} onClick={() => bench.current?.openFile(name)}>
                <Mark when="current">{name}</Mark>
              </button>
            ))}
          </div>
          <div className="lesson-actions">
            <button type="button" onClick={copy}>
              <span aria-live="polite">{copied === "yes" ? "Copied" : copied === "no" ? "Blocked" : "Copy"}</span>
            </button>
          </div>
        </div>
        <div className="lesson-scroll">
          <div ref={lines} className="lesson-code">
            {!concept && <pre className="lesson-plain">{code}</pre>}
            {trying && (
              <textarea
                value={text}
                onChange={(event) => bench.current?.edit(event.target.value)}
                style={{ width: `max(100% - 38px, ${columns}ch)` }}
                aria-label={`${state.file}, editable`}
                spellCheck={false}
                autoCapitalize="off"
                autoComplete="off"
                autoCorrect="off"
                wrap="off"
              />
            )}
          </div>
        </div>
        <div className="lesson-foot">
          <SupportRow versions={onFallback ? support.fallback!.versions : support.versions} />
          <span>{handle}</span>
        </div>
      </div>
      {trying && state.broken && (
        <p className="lesson-notice" role="status">
          There is nothing left to measure with this code. Reset brings it back.
        </p>
      )}
      <p ref={said} className="sr-only" aria-live="polite" />
      <div ref={hidden} className="lesson-hidden" aria-hidden inert />
    </div>
  );
}

/** One of the lesson's own controls: something to press, a switch, or a slider on a value in the code or on the stage. */
function Knob({ control, bench, state }: { control: Control; bench: Bench; state: BenchState }) {
  if ("run" in control) {
    return (
      <button type="button" className="lesson-press" onClick={() => control.run(bench)}>
        {typeof control.label === "string" ? control.label : control.label(state.env)}
      </button>
    );
  }
  if ("key" in control && control.max === undefined) {
    return (
      <label className="lesson-switch">
        <span>{control.label}</span>
        <input type="checkbox" role="switch" checked={Boolean(state.env[control.key])} onChange={(event) => bench.set({ [control.key]: event.target.checked } satisfies Env)} />
      </label>
    );
  }
  const code = state.files[state.file];
  const found = "find" in control ? control.find.exec(code) : null;
  const missing = "find" in control && !found;
  const { min = 0, max = 1, step = 1 } = control;
  const value = "key" in control ? Math.round(Number(state.env[control.key])) : Number(found?.[2] ?? min);
  const unit = control.unit ?? found?.[3] ?? "";
  const change = (event: ChangeEvent<HTMLInputElement>) => {
    const next = Number(event.target.value);
    if ("key" in control) bench.set({ [control.key]: next }, true);
    else bench.edit(code.replace(control.find, (_, before: string, __: string, after: string) => `${before}${next}${after}`), true);
  };
  const done = ((Math.max(min, Math.min(max, value)) - min) / (max - min)) * 100;
  return (
    <label className="lesson-slider" data-missing={missing || undefined}>
      <span>{control.label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={missing}
        onChange={change}
        aria-valuetext={`${value}${unit}`}
        style={{ "--done": `${done}%`, "--hue": ink(control.hue ?? "ink") } as CSSProperties}
      />
      <output>{missing ? "–" : `${value}${unit}`}</output>
    </label>
  );
}
