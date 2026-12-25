/**
 * The shape of a css-reel concept as the lesson player uses it. The concepts themselves are plain JavaScript, written
 * in css-reel and copied into ./reel by `node reel.mjs site`; its SKILL.md documents every field.
 */
export type Env = Record<string, number | boolean>;
/** What a concept measured in the browser. Only the concept knows what is in it. */
export type Measured = Record<string, unknown>;

export interface Probe {
  frame: HTMLIFrameElement;
  doc: Document;
  ready(): Promise<unknown>;
  apply(css: string, scaffold?: Scaffold): Probe;
  remove(): void;
}

export interface Scaffold {
  base?: string;
  width?: number;
  height?: number;
}

/** What a concept's own controls and event handlers may do in "Try it". */
export interface BenchApi {
  env(): Env;
  set(env: Env): Measured;
  play(key: string, to: number, seconds: number, then?: Env): void;
}

export type Control =
  | { label: string | ((env: Env) => string); run: (bench: BenchApi) => void }
  | { label: string; key: string; min?: number; max?: number; step?: number; unit?: string; hue?: string }
  | { label: string; find: RegExp; min: number; max: number; step: number; unit?: string; hue?: string };

export type Box = [x: number, y: number, width: number, height: number];

export interface Lesson {
  date: string;
  summary: string;
  body: string[];
  hint: string;
  note?: string;
  /** A CSS.supports() condition for the feature the lesson is about. */
  needs?: string;
  missing?: string;
  stand?: (css: string) => string;
  standing?: string;
  /** The parts of the stage a phone shows, each at full width. */
  crops: Box[];
  files?: Record<string, string>;
  env?: Env;
  live: {
    at: [number, number];
    zoom: number;
    box?: Box;
    skin: string;
    photos?: string[];
    slow?: number;
    paint?: (doc: Document, raw: Measured) => void;
  };
  grip?: { key: string; min: number; max: number };
  controls?: Control[];
  wire?: (doc: Document, bench: BenchApi) => void;
  hues?: (raw: Measured) => Record<string, string>;
  notes: (raw: Measured) => string[];
}

export interface Concept {
  title: string;
  file: string;
  code: string;
  files?: Record<string, string>;
  hues: Record<string, string>;
  env?: Env;
  html: string;
  stage: { height: number };
  scaffold?: (env: Env) => Scaffold;
  state?: (probe: Probe, env: Env) => void;
  measure(probe: Probe, env: Env): Measured;
  draw(stage: unknown, sprung: Measured, raw: Measured): void;
  handle?: (sprung: Measured, raw: Measured, key: string) => [number, number];
  lesson: Lesson;
}

export type Versions = Record<"chrome" | "edge" | "firefox" | "safari", string | null>;

export interface Support {
  versions: Versions;
  fallback?: { versions: Versions };
}

export interface Chip {
  from: number;
  to: number;
  held: boolean;
  hue?: string;
}

export interface Mouse {
  anchor: { kind: "stage"; key: string; from?: string; travel?: number } | { kind: "code"; at: number };
  near: number;
  away: number;
  alpha: number;
  kind: "arrow" | "resize";
  pressed?: number;
  value: number;
  range: [number, number];
  marks: { at: number; hue: string }[];
  hue?: string;
}

/** One frame of a compiled film. */
export interface Frame {
  text: string;
  commit: string;
  env: Env;
  file: string;
  live: boolean;
  focus: boolean;
  caret: number;
  caretOn: boolean;
  sel: [number, number] | null;
  more?: [number, number][];
  ghost: { at: number; text: string } | null;
  chip: Chip | null;
  mouse: Mouse | null;
  on: Record<string, number>;
  left: Record<string, number>;
}
