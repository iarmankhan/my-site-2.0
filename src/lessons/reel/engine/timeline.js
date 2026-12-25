import { clamp01, easeInOut, easeOut, hash, lerp } from './motion.js';

export const FPS = 60;

// ---- The actions a concept's timeline is made of -------------------------------------------------------------

/** Nothing happens for `seconds`. */
export const hold = (seconds) => ({ kind: 'hold', seconds });
/**
 * Select every line the skeleton does not contain, delete them all at once, and fade every annotation. The skeleton is
 * the finished code with each run of lines that go replaced by one blank line; the caret ends in the first.
 */
export const clear = (skeleton) => ({ kind: 'clear', skeleton });
/** Type at the caret, or over the selection. Parentheses pair themselves; "\n" keeps the indentation of the line it leaves. */
export const type = (text, options = {}) => ({ kind: 'type', text, ...options });
/**
 * Ghost text at the caret (or over the selection), then the tab key accepts it. "|" marks where the caret ends up.
 * `typed` characters are typed by hand first, as one does before an editor offers the rest.
 */
export const tab = (text, options = {}) => ({ kind: 'tab', text, ...options });
/** Highlight some code. Follow with type(), tab() or remove(). */
export const select = (find, options = {}) => ({ kind: 'select', find, ...options });
export const remove = () => ({ kind: 'remove' });
/** Put the caret straight after some code. */
export const after = (find, options = {}) => ({ kind: 'after', find, ...options });
/** Open a new line under the line that contains some code. */
export const lineAfter = (find, options = {}) => ({ kind: 'lineAfter', find, ...options });
/** Drag a number in the code through `to`. A theme with a scrubber shows it over `range`, with `marks` ({ at, hue }) on its track. */
export const scrub = (find, options) => ({ kind: 'scrub', find, ...options });
/** Drag the stage handle: env[key] travels through `to`. */
export const drag = (key, options) => ({ kind: 'drag', key, ...options });
/**
 * Click things on the stage, one after another: press(['kayak', { kayak: true }], ['breakfast', { breakfast: true }]).
 * The first item is what the concept's handle() is asked for, the second what changes in env; a third,
 * { play: ['t', 400, 1.2] }, sets env.t running to 400 over 1.2 seconds from the click on, and the pointer waits for it.
 */
export const press = (...steps) => ({ kind: 'press', steps });
/** env[key] runs evenly to a value with no pointer, the way time passes. */
export const play = (key, options) => ({ kind: 'play', key, ...options });
/** Switch the editor to another of the concept's `files`, or back to its own. */
export const open = (file) => ({ kind: 'open', file });
/** Change env without a pointer; the stage springs to it. */
export const set = (env) => ({ kind: 'set', env });
/** Bring annotations in, 80ms apart, or take them out. */
export const show = (...ids) => ({ kind: 'show', ids });
export const hide = (...ids) => ({ kind: 'hide', ids });

// ---- Compilation ---------------------------------------------------------------------------------------------

function locate(text, find, nth = 0) {
  let at = -1;
  for (let i = 0; i <= nth; i++) at = text.indexOf(find, at + 1);
  if (at < 0) throw new Error(`"${find}"${nth ? ` (nth ${nth})` : ''} is not in the code at this point:\n${text}`);
  return at;
}

const format = (value, decimals) => value.toFixed(decimals);

/** Runs the actions once and returns the editor state at every frame, plus cues. */
export function compile(concept, tempo) {
  const events = [];
  const spans = [];
  const cues = [];
  const switches = [];
  const shown = new Set();
  const every = [...new Set(concept.timeline.flatMap((action) => (action.kind === 'show' ? action.ids : [])))];
  let env = { ...concept.env };
  let t = 0;
  let now = { text: concept.code, commit: concept.code, caret: 0, sel: null, ghost: null, focus: false, edited: 0, file: concept.file };
  const drafts = { ...concept.files };

  const emit = (patch, at = t) => {
    now = { ...now, ...patch };
    events.push([at, patch]);
  };
  const cue = (sound, options = {}, at = t) => cues.push({ sound, t: at, ...options });
  const edit = (patch) => emit({ focus: true, edited: t, ...patch });
  const target = () => now.sel ?? [now.caret, now.caret];
  const flip = (id, on, at) => {
    switches.push([at, id, on]);
    if (on) shown.add(id);
    else shown.delete(id);
  };

  /** Pointer comes in from the lower right, `travel` runs while the button is down, pointer drifts off. */
  const pointer = (anchor, stops, durations, { onMove, pause = 0.28, pull, scale }) => {
    const enter = 0.62;
    const start = t;
    const down = start + enter + 0.22;
    const legs = [];
    let at = down;
    for (let i = 1; i < stops.length; i++) {
      const dur = durations[i - 1] ?? durations.at(-1);
      legs.push([at, at + dur, stops[i - 1], stops[i]]);
      at += dur + (i < stops.length - 1 ? pause : 0);
    }
    const up = at + 0.12;
    const valueAt = (time) => {
      let value = stops[0];
      for (const [a, b, from, to] of legs) if (time >= a) value = lerp(from, to, easeInOut((time - a) / (b - a)));
      return value;
    };
    const span = Math.max(...stops) - Math.min(...stops) || 1;
    spans.push([start, up + 0.6, (time) => ({
      mouse: {
        anchor,
        ...scale,
        value: valueAt(time),
        dx: pull ? ((valueAt(time) - stops[0]) / span) * pull : 0,
        near: easeInOut((time - start) / enter),
        away: easeInOut((time - up - 0.08) / 0.5),
        alpha: Math.min(clamp01((time - start) / 0.15), 1 - clamp01((time - up - 0.3) / 0.25)),
        kind: time > start + enter - 0.06 && time < up + 0.1 ? 'resize' : 'arrow',
      },
    })]);
    onMove({ hover: start + enter - 0.08, down, up, valueAt });
    // One tick per detent, never closer than a finger could feel.
    const detent = span / 14;
    let last = stops[0];
    let lastAt = 0;
    for (let time = down; time < at; time += 1 / FPS) {
      const value = valueAt(time);
      if (Math.abs(value - last) < detent || time - lastAt < 0.045) continue;
      cue('tick', { gain: 0.34, note: 'A5' }, time);
      last = value;
      lastAt = time;
    }
    cue('click', { gain: 0.3 }, down);
    t = up + 0.12;
  };

  const run = {
    hold: ({ seconds }) => (t += seconds),
    set: ({ env: next }) => {
      env = { ...env, ...next };
      emit({ env });
    },
    show: ({ ids }) => ids.forEach((id, i) => {
      flip(id, true, t + i * 0.08);
      const sound = concept.sounds?.[id];
      if (sound !== null) cue(sound ?? 'pop', { gain: sound === 'chime' ? 0.42 : 0.3, note: ['D5', 'A4', 'F5'][i % 3] }, t + i * 0.08);
    }),
    hide: ({ ids }) => (ids.length ? ids : every).forEach((id) => flip(id, false, t)),
    clear: ({ skeleton }) => {
      const { text } = now;
      const kept = skeleton.split('\n');
      const gone = [];
      let offset = 0;
      let next = 0;
      for (const line of text.split('\n')) {
        if (line === kept[next]) next++;
        else if (next === kept.length) {
          // Whole rules after the end of the skeleton go too, with the line break before them.
          if (!gone.at(-1)?.tail) gone.push(Object.assign([offset - 1, 0], { tail: true }));
          gone.at(-1)[1] = offset + line.length;
        }
        else if (kept[next]?.trim() === '' || (next && kept[next - 1].trim() === '')) {
          const from = offset + /^ */.exec(line)[0].length;
          if (kept[next]?.trim() === '') {
            gone.push([from, 0]);
            next++;
          }
          gone.at(-1)[1] = offset + line.length;
        } else throw new Error(`clear(): the skeleton does not account for "${line.trim()}"`);
        offset += line.length + 1;
      }
      if (next !== kept.length) throw new Error('clear(): the skeleton has lines the code does not');
      emit({ sel: gone[0], more: gone.slice(1), focus: false });
      cue('click', { gain: 0.25 });
      t += 0.4;
      const first = kept.findIndex((line) => line.trim() === '');
      edit({ text: skeleton, commit: skeleton, caret: kept.slice(0, first + 1).join('\n').length, sel: null, more: [] });
      cue('space', { gain: 0.5 });
      run.hide({ ids: [] });
      t += 0.45;
    },
    open: ({ file }) => {
      if (!(file in drafts) && file !== concept.file) throw new Error(`open("${file}"): the concept has no such file`);
      drafts[now.file] = now.text;
      const text = drafts[file];
      emit({ file, text, commit: text, caret: 0, sel: null, focus: false });
      cue('click', { gain: 0.3 });
      t += 0.3;
    },
    play: ({ key, to, seconds }) => {
      const base = env;
      const start = t;
      spans.push([start, start + seconds, (time) => ({ env: { ...base, [key]: lerp(base[key], to, (time - start) / seconds) }, live: true })]);
      env = { ...env, [key]: to };
      t += seconds;
      emit({ env });
    },
    press: ({ steps }) => {
      const start = t;
      const [enter, travel, dwell, down] = [0.6, 0.55, 0.75, 0.12];
      const at = [];
      steps.forEach((_, i) => at.push(i ? at[i - 1] + travel + 0.1 + (steps[i - 1][2]?.play[2] ?? dwell - 0.1) : start + enter + 0.1));
      const last = at.at(-1);
      const leave = at.map((press, i) => (i ? press - 0.1 - travel : start));
      spans.push([start, last + 0.9, (time) => {
        const i = leave.findLastIndex((from) => from <= time);
        return {
          mouse: {
            anchor: { kind: 'stage', from: steps[Math.max(0, i - 1)][0], key: steps[i][0], travel: i ? easeInOut((time - leave[i]) / travel) : 1 },
            near: easeInOut((time - start) / enter),
            away: easeInOut((time - last - 0.3) / 0.5),
            alpha: Math.min(clamp01((time - start) / 0.15), 1 - clamp01((time - last - 0.6) / 0.25)),
            pressed: Math.max(...at.map((press) => 1 - clamp01(Math.abs(time - press) / down))),
            kind: 'arrow',
          },
        };
      }]);
      steps.forEach(([, change, { play: [key, to, seconds] = [] } = {}], i) => {
        t = at[i];
        env = { ...env, ...change };
        emit({ env, focus: false });
        cue('click', { gain: 0.42 });
        if (key) run.play({ key, to, seconds });
      });
    },
    after: ({ find, nth }) => {
      edit({ caret: locate(now.text, find, nth) + find.length, sel: null });
      t += 0.22;
    },
    lineAfter: ({ find, nth }) => {
      const { text } = now;
      const found = locate(text, find, nth);
      const from = text.lastIndexOf('\n', found) + 1;
      const end = text.indexOf('\n', found) < 0 ? text.length : text.indexOf('\n', found);
      const indent = /^ */.exec(text.slice(from))[0];
      edit({ caret: end, sel: null });
      t += 0.3;
      edit({ text: `${text.slice(0, end)}\n${indent}${text.slice(end)}`, caret: end + 1 + indent.length });
      cue('space', { gain: 0.42 });
      t += 0.16;
    },
    select: ({ find, nth, seconds = 0.45 }) => {
      const at = locate(now.text, find, nth);
      edit({ sel: [at, at + find.length], caret: at + find.length });
      cue('click', { gain: 0.25 });
      t += seconds;
    },
    remove: () => {
      const [a, b] = target();
      const text = now.text.slice(0, a) + now.text.slice(b);
      edit({ text, commit: text, caret: a, sel: null });
      cue('space', { gain: 0.45 });
      t += 0.25;
    },
    type: ({ text: typed, pace = 1, commit = true, settle = 0.12 }) => {
      const [a, b] = target();
      const before = now.text.slice(0, a);
      const rest = now.text.slice(b);
      let done = '';
      let closers = '';
      for (let i = 0; i < typed.length; i++) {
        const char = typed[i];
        if (char === ')' && closers) closers = closers.slice(1);
        if (char === '(') closers = `)${closers}`;
        done += char;
        if (char === '\n') {
          const line = (before + done).split('\n').at(-2);
          if (typed[i + 1] !== ' ') done += /^ */.exec(line)[0];
          while (typed[i + 1] === ' ') done += typed[++i];
        }
        const text = before + done + closers + rest;
        const last = i === typed.length - 1;
        edit({ text, caret: a + done.length, sel: null, ...(commit && (char === ';' || last) ? { commit: text } : {}) });
        const space = char === ' ' || char === '\n';
        cue(space ? 'space' : 'key', { gain: 0.3 + 0.16 * hash(t * 97) });
        t += pace * (0.036 + 0.036 * hash(t * 31 + i) + (space ? 0.02 : 0) + (char === ':' || char === ',' ? 0.05 : 0));
      }
      t += settle;
    },
    tab: ({ text: whole, seconds = 0.4, typed = 0 }) => {
      if (typed) run.type({ text: whole.slice(0, typed), commit: false, settle: 0 });
      const marked = whole.slice(typed);
      const stop = marked.indexOf('|');
      const text = marked.replace('|', '');
      const [a, b] = target();
      const base = now.text.slice(0, a) + now.text.slice(b);
      t += typed ? 0.04 : 0.12;
      edit({ text: base, caret: a, sel: null, ghost: { at: a, text } });
      t += seconds;
      const full = base.slice(0, a) + text + base.slice(a);
      edit({ text: full, commit: full, caret: a + (stop < 0 ? text.length : stop), ghost: null });
      cue('key', { gain: 0.6 });
      t += 0.2;
    },
    scrub: ({ find, nth, to, seconds = 1, pause, decimals = 0, hue, pull = 130, range, marks = [] }) => {
      const at = locate(now.text, find, nth);
      const [number] = /^-?[\d.]+/.exec(find) ?? [];
      if (!number) throw new Error(`scrub("${find}") has to start on a number`);
      const unit = find.slice(number.length);
      const before = now.text.slice(0, at);
      const rest = now.text.slice(at + find.length);
      const stops = [Number(number), ...to];
      pointer({ kind: 'code', at: at + find.length / 2 }, stops, [seconds].flat(), {
        pull,
        pause,
        scale: { range: range ?? [0, Math.max(...stops)], marks, hue: typeof hue === 'function' ? hue(stops[0]) : hue },
        onMove: ({ hover, down, up, valueAt }) => {
          emit({ sel: null, focus: false, chip: { from: at, to: at + find.length, held: false, hue: typeof hue === 'function' ? hue(stops[0]) : hue } }, hover);
          spans.push([down, up, (time) => {
            const value = valueAt(time);
            const shownValue = format(value, decimals) + unit;
            // The code can only show rounded digits, so the stage gets the exact value through `commit`.
            return {
              text: before + shownValue + rest,
              commit: before + value.toFixed(3) + unit + rest,
              live: true,
              chip: { from: at, to: at + shownValue.length, held: true, hue: typeof hue === 'function' ? hue(value) : hue },
            };
          }]);
          const settled = format(stops.at(-1), decimals) + unit;
          const text = before + settled + rest;
          emit({ text, commit: text, caret: at + settled.length, chip: { from: at, to: at + settled.length, held: false, hue: typeof hue === 'function' ? hue(stops.at(-1)) : hue } }, up);
          emit({ chip: null }, up + 0.4);
        },
      });
    },
    drag: ({ key, to, seconds = 1.4, pause }) => {
      const stops = [env[key], ...to];
      pointer({ kind: 'stage', key }, stops, [seconds].flat(), {
        pause,
        onMove: ({ down, up, valueAt }) => {
          emit({ focus: false }, down - 0.3);
          const base = env;
          spans.push([down, up, (time) => ({ env: { ...base, [key]: valueAt(time) }, live: true })]);
          env = { ...env, [key]: stops.at(-1) };
          emit({ env }, up);
        },
      });
    },
  };

  events.push([0, { env, mouse: null, chip: null, live: false, ...now }]);
  for (const action of concept.timeline) {
    if (!run[action.kind]) throw new Error(`Unknown timeline action ${JSON.stringify(action)}`);
    run[action.kind](action);
  }
  events.push([t - 0.7, { focus: false }]);

  const count = Math.round(t * FPS);
  const duration = count / FPS;
  const bars = Math.max(1, Math.round((duration * tempo) / 240));
  events.sort((a, b) => a[0] - b[0]);
  switches.sort((a, b) => a[0] - b[0]);

  // The film loops, so whatever is on screen when it ends was on screen when it began.
  const level = new Map([...new Set(switches.map(([, id]) => id))].map((id) => [id, { on: shown.has(id), p: shown.has(id) ? 1 : 0 }]));
  const frames = [];
  let state = {};
  let nextEvent = 0;
  let nextSwitch = 0;
  for (let i = 0; i < count; i++) {
    const time = i / FPS;
    while (nextEvent < events.length && events[nextEvent][0] <= time + 1e-9) state = { ...state, ...events[nextEvent++][1] };
    while (nextSwitch < switches.length && switches[nextSwitch][0] <= time + 1e-9) {
      const [, id, on] = switches[nextSwitch++];
      Object.assign(level.get(id), { on, last: i - 1 });
    }
    let frame = { ...state };
    for (const [from, until, patch] of spans) if (time >= from && time < until) frame = { ...frame, ...patch(time) };
    frame.caretOn = frame.focus && !frame.sel && (time - frame.edited) % 1.06 < 0.56;
    frame.on = {};
    // For annotations that are fading out: the last frame they were fully meant.
    frame.left = {};
    for (const [id, l] of level) {
      l.p = clamp01(l.p + (l.on ? 1 / (0.42 * FPS) : -1 / (0.18 * FPS)));
      frame.on[id] = l.on ? easeOut(l.p) : l.p;
      if (!l.on && l.p > 0) frame.left[id] = l.last;
    }
    frames.push(frame);
  }
  const loops = { text: state.text === concept.code && state.file === concept.file, env: Object.keys(concept.env ?? {}).every((k) => state.env[k] === concept.env[k]) };
  return { frames, cues, duration, bpm: (bars * 240) / duration, bars, loops };
}
