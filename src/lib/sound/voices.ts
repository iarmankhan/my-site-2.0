import type { Room } from "@/lib/places";

/** Where a sound goes, and when it starts on the clock of its context. */
export interface Desk {
  context: BaseAudioContext;
  out: AudioNode;
  noise: AudioBuffer;
  at: number;
}

/**
 * Everything is made of two things on his desk: a small wooden bar that is
 * tapped with a soft mallet, and paper. The bars are tuned to one pentatonic
 * scale, so any two sounds that meet still go together.
 */
const bars = {
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  G4: 392,
  A4: 440,
  C5: 523.25,
  D5: 587.33,
  E5: 659.26,
  G5: 783.99,
  A5: 880,
  C6: 1046.5,
} as const;
type Bar = keyof typeof bars;

/** A room has its own note, rising along the menu. */
const roomBars: Record<Room, Bar> = {
  home: "C5",
  work: "D5",
  writing: "E5",
  experience: "G5",
  contact: "A5",
};

/** Up and down the scale again, so that neighbours on the wall are neighbours here. */
const litBars: readonly Bar[] = [
  "C4",
  "D4",
  "E4",
  "G4",
  "A4",
  "C5",
  "A4",
  "G4",
  "E4",
  "D4",
];

const around = (value: number, by: number) =>
  value * (1 + (Math.random() * 2 - 1) * by);

interface Hit {
  after?: number;
  level?: number;
  /** Seconds until it is gone. */
  ring?: number;
}

/** A volume that jumps up without a click and dies away. */
function fade({ context, out }: Desk, at: number, level: number, ring: number) {
  const gain = context.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(level, at + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + ring);
  gain.connect(out);
  return gain;
}

function tone(
  desk: Desk,
  from: number,
  { after = 0, level = 0.2, ring = 0.3 }: Hit,
  to = from,
  shape: OscillatorType = "sine",
) {
  const at = desk.at + after;
  const wave = desk.context.createOscillator();
  wave.type = shape;
  wave.frequency.setValueAtTime(from, at);
  if (to !== from)
    wave.frequency.exponentialRampToValueAtTime(to, at + ring * 0.7);
  wave.connect(fade(desk, at, level, ring));
  wave.start(at);
  wave.stop(at + ring);
  return wave;
}

/** The bar: its note, the fourth harmonic a marimba is tuned to, and the felt of the mallet. */
function tap(desk: Desk, note: Bar | number, hit: Hit = {}) {
  const { after = 0, level = 0.2, ring = 0.42 } = hit;
  const pitch = typeof note === "number" ? note : bars[note];
  tone(desk, pitch, { after, level, ring });
  tone(desk, pitch * 3.97, { after, level: level * 0.2, ring: ring * 0.24 });
  paper(desk, pitch * 2.2, { after, level: level * 0.3, ring: 0.022 });
}

/** A low knock, as of something put down. */
const thud = (desk: Desk, hit: Hit = {}) =>
  tone(desk, 190, { level: 0.24, ring: 0.13, ...hit }, 88);

/** Paper or cloth: noise through a narrow window, which moves from one pitch to the other. */
function paper(
  desk: Desk,
  from: number,
  { after = 0, level = 0.1, ring = 0.05 }: Hit,
  to = from,
  swell = 0.003,
) {
  const { context, out, noise } = desk;
  const at = desk.at + after;
  const source = context.createBufferSource();
  source.buffer = noise;
  const window = context.createBiquadFilter();
  window.type = "bandpass";
  window.Q.value = 0.9;
  window.frequency.setValueAtTime(from, at);
  window.frequency.exponentialRampToValueAtTime(to, at + ring);
  const gain = context.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(level, at + swell);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + ring);
  source.connect(window).connect(gain).connect(out);
  source.start(at, Math.random() * (noise.duration - ring), ring);
}

/** What can be heard. */
export type Cue =
  /** You point at a room in the menu, and you go there. */
  | { name: "hover" | "room"; room: Room }
  /** Something opens up, or you go back out of it. */
  | { name: "open" | "back" }
  /** The next piece up close. */
  | { name: "card" }
  /** The torch goes on. */
  | { name: "torch" }
  /** It finds a picture. Each has a note of its own. */
  | { name: "lit"; picture: number }
  | { name: "clothes" | "shuffle" }
  /** How many times in a row. */
  | { name: "poke"; times: number }
  /** The thing on his head goes up and lands. */
  | { name: "toss" }
  | { name: "copied" }
  /** The cord is down far enough. Let go, and the light is switched. */
  | { name: "cord" }
  | { name: "night" | "day" }
  /** Sound is back on. */
  | { name: "hello" };

export function perform(desk: Desk, cue: Cue) {
  switch (cue.name) {
    case "hover":
      return tap(desk, bars[roomBars[cue.room]], { level: 0.045, ring: 0.16 });
    case "room":
      thud(desk, { level: 0.1, ring: 0.08 });
      return tap(desk, roomBars[cue.room], { level: 0.15 });
    case "open":
      paper(desk, 700, { level: 0.16, ring: 0.2 }, 2600, 0.09);
      tap(desk, "G4", { after: 0.03, level: 0.14 });
      return tap(desk, "D5", { after: 0.11, level: 0.17 });
    case "back":
      paper(desk, 2200, { level: 0.12, ring: 0.17 }, 600, 0.05);
      tap(desk, "D5", { after: 0.01, level: 0.12, ring: 0.3 });
      return tap(desk, "G4", { after: 0.09, level: 0.15, ring: 0.34 });
    case "card":
      // The corner of a card slipping off a thumb.
      paper(desk, around(2900, 0.12), { level: 0.2, ring: 0.028 }, 1500);
      return tone(desk, around(430, 0.07), { level: 0.07, ring: 0.045 }, 300);
    case "torch":
      // A slide switch: a scrape, then the contact.
      paper(desk, 1500, { level: 0.09, ring: 0.03 }, 2300);
      paper(desk, 3100, { after: 0.035, level: 0.16, ring: 0.016 });
      return tone(desk, 520, { after: 0.035, level: 0.05, ring: 0.04 }, 340);
    case "lit":
      return tap(desk, litBars[cue.picture % litBars.length], {
        level: 0.04,
        ring: 0.22,
      });
    case "clothes":
      paper(desk, 900, { level: 0.2, ring: 0.15 }, 2400, 0.06);
      paper(desk, 2300, { after: 0.1, level: 0.15, ring: 0.13 }, 800, 0.04);
      return pop(desk, 0.19);
    case "shuffle":
      // A die across the table, slowing down, then the new outfit.
      for (const [i, after] of [0, 0.05, 0.11, 0.185, 0.28].entries())
        tap(desk, around(720 - i * 45, 0.08), {
          after,
          level: 0.15 - i * 0.012,
          ring: 0.06,
        });
      paper(desk, 900, { after: 0.26, level: 0.16, ring: 0.16 }, 2600, 0.07);
      tap(desk, "C5", { after: 0.36, level: 0.12 });
      return tap(desk, "G5", { after: 0.43, level: 0.12 });
    case "poke":
      return boing(desk, cue.times);
    case "toss":
      tone(desk, 330, { level: 0.1, ring: 0.3 }, 990);
      thud(desk, { after: 0.58 });
      return tap(desk, "C4", { after: 0.58, level: 0.12, ring: 0.2 });
    case "copied":
      tap(desk, "E5", { level: 0.15 });
      tap(desk, "A5", { after: 0.08, level: 0.15 });
      return tap(desk, "C6", { after: 0.16, level: 0.13, ring: 0.6 });
    case "cord":
      paper(desk, 2000, { level: 0.24, ring: 0.02 });
      return thud(desk, { level: 0.13, ring: 0.05 });
    case "night":
      unclick(desk);
      tap(desk, "E5", { after: 0.1, level: 0.13, ring: 0.5 });
      tap(desk, "C5", { after: 0.21, level: 0.13, ring: 0.6 });
      return tap(desk, "G4", { after: 0.33, level: 0.14, ring: 0.9 });
    case "day":
      unclick(desk);
      tap(desk, "G4", { after: 0.08, level: 0.13, ring: 0.4 });
      tap(desk, "C5", { after: 0.16, level: 0.13, ring: 0.45 });
      return tap(desk, "E5", { after: 0.24, level: 0.14, ring: 0.7 });
    case "hello":
      tap(desk, "G4", { level: 0.14 });
      return tap(desk, "C5", { after: 0.09, level: 0.15 });
    default: {
      const _exhaustive: never = cue;
      throw new Error(`Unhandled cue: ${JSON.stringify(_exhaustive)}`);
    }
  }
}

const pop = (desk: Desk, after: number) =>
  tone(desk, 360, { after, level: 0.15, ring: 0.075 }, 760);

/** A pull cord clicks a second time on its way back up. */
const unclick = (desk: Desk) => paper(desk, 2700, { level: 0.17, ring: 0.018 });

/** His cheek. Every poke in a row is a little higher, and the third leaves him dizzy. */
function boing(desk: Desk, times: number) {
  const pitch = 240 * 1.16 ** Math.min(times - 1, 3);
  const dizzy = times > 2;
  const ring = dizzy ? 0.62 : 0.3;
  const wave = tone(
    desk,
    pitch,
    { level: 0.2, ring },
    pitch * (dizzy ? 1.25 : 1.9),
    "triangle",
  );
  const wobble = desk.context.createOscillator();
  const depth = desk.context.createGain();
  wobble.frequency.value = dizzy ? 9 : 17;
  depth.gain.setValueAtTime(pitch * (dizzy ? 0.2 : 0.13), desk.at);
  depth.gain.linearRampToValueAtTime(0, desk.at + ring);
  wobble.connect(depth).connect(wave.frequency);
  wobble.start(desk.at);
  wobble.stop(desk.at + ring);
  thud(desk, { level: 0.1, ring: 0.05 });
}

/** A second of noise, for paper and for the room. */
export function makeNoise(context: BaseAudioContext) {
  const noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  return noise;
}

/** The mixer: a small room around everything, and a limit in case much happens at once. */
export function makeDesk(context: BaseAudioContext) {
  const noise = makeNoise(context);
  const out = context.createGain();
  const soft = context.createBiquadFilter();
  soft.type = "lowpass";
  soft.frequency.value = 6500;
  const limit = context.createDynamicsCompressor();
  limit.threshold.value = -12;
  limit.ratio.value = 12;
  limit.attack.value = 0.002;
  limit.release.value = 0.12;

  const room = context.createConvolver();
  const echo = context.createBuffer(
    2,
    Math.round(context.sampleRate * 0.28),
    context.sampleRate,
  );
  for (let side = 0; side < 2; side++) {
    const samples = echo.getChannelData(side);
    for (let i = 0; i < samples.length; i++)
      samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length) ** 3.2;
  }
  room.buffer = echo;
  const wet = context.createGain();
  wet.gain.value = 0.16;

  out.connect(soft).connect(limit);
  soft.connect(room).connect(wet).connect(limit);
  limit.connect(context.destination);
  return { out, noise };
}
