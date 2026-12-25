import { after, clear, hide, hold, open, press, set, show, tab, type } from '../../engine/timeline.js';
import { COLORS } from '../../themes/pro/look.js';

const W = 420;
const HIGH = 526;
const PANE = [460, 0, 524];
/** The graph: its left, right, floor and how many canvas px stand for one px of height. */
const [LEFT, RIGHT, FLOOR, SCALE] = [560, 940, 440, 1.6];
const DURATION = 400;
/** The film shows the 0.4s at a third of its speed, and says so. */
const SLOW = 3;
/** One frame at 60 per second, in ms. */
const TICK = 1000 / 60;
const LIST = ['Linen and towels', 'Firewood', 'Two kayaks', 'Late checkout'];
const y = (h) => FLOOR - h * SCALE;

/** When each frame of a transition of this length is drawn, in ms. */
const ticks = (duration) => {
  const count = Math.max(1, Math.min(300, Math.round(duration / TICK)));
  return Array.from({ length: count + 1 }, (_, i) => (i * duration) / count);
};
const TICKS = ticks(DURATION);

/**
 * The click that opens or closes the panel: how long the transition takes and the panel's height at any ms after it.
 * Chrome runs the transition the code asks for (or none); here its clock is stopped and set by hand.
 */
function flight(probe, open) {
  const item = probe.doc.querySelector('.item');
  const panel = probe.doc.querySelector('.panel');
  const running = () => probe.doc.getAnimations().filter((animation) => Number.isFinite(animation.effect.getComputedTiming().endTime));
  item.classList.toggle('open', !open);
  panel.getBoundingClientRect();
  running().forEach((animation) => animation.finish());
  const from = panel.getBoundingClientRect().height;
  item.classList.toggle('open', open);
  panel.getBoundingClientRect();
  const animations = running();
  animations.forEach((animation) => animation.pause());
  const duration = Math.max(0, ...animations.map((animation) => animation.effect.getComputedTiming().endTime)) || DURATION;
  return {
    duration, from,
    at: (time) => {
      animations.forEach((animation) => (animation.currentTime = Math.min(time, duration - 0.001)));
      return time >= duration && animations.length ? settled(probe, animations) : panel.getBoundingClientRect().height;
    },
  };
}
const heights = (probe, open, times) => times.map(flight(probe, open).at);
function settled(probe, animations) {
  animations.forEach((animation) => animation.finish());
  return probe.doc.querySelector('.panel').getBoundingClientRect().height;
}

const between = (list) => {
  const [low, high] = [Math.min(...list), Math.max(...list)];
  return list.slice(1, -1).filter((h) => h > low + 0.01 && h < high - 0.01).length;
};
const curves = new Map();
/** `seen`: whether this code has been clicked yet; until then there is nothing to plot or count. */
const OPEN = { open: true, t: 0, seen: true };
const CLOSED = { open: false, t: 0, seen: true };
const run = { play: ['t', DURATION, (DURATION / 1000) * SLOW] };
const toggle = () => press(['head', CLOSED, run], ['head', OPEN, run]);

/** The same click on the site, where the visitor makes it. */
function flip({ env, set, play }) {
  const { duration } = set({ open: !env().open, t: 0, done: false });
  play('t', duration, (duration / 1000) * SLOW, { done: true });
}

export default {
  title: 'Animating to height: auto',
  file: 'panel.css',
  support: ['css/properties/interpolate-size'],
  fallback: ['css/properties/grid-template-rows/animation'],
  hues: { 'allow-keywords': 'violet', auto: 'green', '0fr': 'violet', '1fr': 'violet' },
  bed: 'none',
  sounds: { verdict: 'chime', title: null, jump: null, why: null, only: null, both: null, again: null },
  env: { open: true, t: DURATION, seen: true },
  code: `.panel {
  interpolate-size: allow-keywords;
  height: 0;
  overflow: hidden;
  transition: height 0.4s;
}
.open .panel {
  height: auto;
}`,
  files: {
    'fallback.css': `.panel > div { overflow: hidden; }
.panel {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 0.4s;
}
.open .panel {
  grid-template-rows: 1fr;
}`,
  },

  html: `<div class="item open"><h3>What's included?</h3><div class="panel"><div><ul>${LIST.map((line) => `<li>${line}</li>`).join('')}</ul></div></div></div><h3>Getting there</h3><h3>Cancellation</h3>`,
  scaffold: () => ({
    base: `body { width: ${W}px } h3, ul { margin: 0; padding: 0 } h3 { height: 92px } ul { list-style: none; padding: 0 0 24px } li { height: 46px }`,
  }),
  stage: { height: HIGH + 134 },

  state(probe, { open }) {
    probe.doc.querySelector('.item').classList.toggle('open', open);
  },

  measure(probe, env) {
    const key = `${probe.doc.getElementById('css').textContent}|${env.open}`;
    if (!curves.has(key)) {
      const { duration, from, at } = flight(probe, env.open);
      curves.set(key, { duration, from, curve: ticks(duration).map(at) });
    }
    const { duration, from, curve } = curves.get(key);
    // `done`: however long the transition is, it is over.
    const t = env.done ? duration : env.t;
    const [height] = heights(probe, env.open, [t]);
    // What the panel holds, whatever height the code gives it.
    const full = probe.doc.querySelector('.panel > div').scrollHeight;
    return { full, height, duration, t, still: Math.abs(curve.at(-1) - from) < 0.5, curve: curve.join(), steps: between(curve), smooth: between(curve) > 0, open: env.open, seen: env.seen };
  },

  handle: () => [W - 40, 50],

  draw(s, v, raw) {
    // Heights are drawn as measured, never eased: whether they jump is the point.
    const { height, t, full, duration } = raw;
    const curve = raw.curve.split(',').map(Number);
    const at60 = ticks(duration);
    const x = (time) => LEFT + (time / duration) * (RIGHT - LEFT);
    const hue = raw.smooth ? 'violet' : 'wrong';

    s.subject(() => {
      s.surface(0, 0, W, 276 + height, { radius: 16, name: 'list' });
      const icon = (top, minus) => {
        s.path([[W - 54, top], [W - 28, top]], { hue: 'soft', stroke: 4 });
        s.path([[W - 41, top - 13], [W - 41, top + 13]], { hue: 'soft', stroke: 4, alpha: 1 - minus });
      };
      s.words(28, 26, "What's included?", { weight: 600 });
      icon(46, v.open);
      LIST.forEach((line, i) => {
        // The panel hides what does not fit it.
        const seen = Math.min(40, height - i * 46);
        if (seen > 0.5) s.words(28, 92 + i * 46, line, { hue: 'soft', height: seen });
      });
      ['Getting there', 'Cancellation'].forEach((words, i) => {
        const top = 92 + height + i * 92;
        s.rule([28, top], [W - 28, top], { color: COLORS.edge });
        s.words(28, top + 26, words, { weight: 600 });
        icon(top + 46, 0);
      });
    });

    // Its height, frame by frame.
    const [left, top, width] = PANE;
    s.surface(left, top, width, HIGH + 134, { radius: 14, fill: COLORS.pane, edge: COLORS.rule, name: 'graph' });
    s.words(left + 26, 22, 'Panel height', { hue: 'soft' });
    s.words(left + width - 26, 42, `slowed ${SLOW}×`, { hue: 'quiet', align: 'end' });
    s.rule([LEFT, y(full)], [RIGHT, y(full)], { color: COLORS.rule });
    s.rule([LEFT, FLOOR], [RIGHT, FLOOR], { color: COLORS.edge });
    s.words(LEFT - 16, y(full), Math.round(full), { hue: 'soft', align: 'end' });
    s.words(LEFT - 16, FLOOR, '0', { hue: 'soft', align: 'end' });
    s.words(LEFT, FLOOR + 14, '0s', { hue: 'quiet' });
    s.words(RIGHT, FLOOR + 34, `${+(duration / 1000).toFixed(2)}s`, { hue: 'quiet', align: 'end' });
    if (raw.seen) {
      const start = raw.open ? 0 : full;
      const points = [[x(0), y(start)], ...curve.map((h, i) => [x(at60[i]), y(h)]).filter((_, i) => at60[i] < t), [x(t), y(height)]];
      s.path(points, { hue, stroke: 6 });
      curve.forEach((h, i) => {
        if (i && i < curve.length - 1 && curve.length < 50 && at60[i] < t && raw.smooth) s.put(`<circle cx="${x(at60[i])}" cy="${y(h)}" r="6" fill="${COLORS.pane}" stroke="${COLORS.hues.violet}" stroke-width="3"/>`);
      });
      s.put(`<circle cx="${x(t)}" cy="${y(height)}" r="10" fill="${COLORS.hues[hue]}"/>`);
    }

    // The readout and the caption.
    s.rule([left, HIGH], [left + width, HIGH]);
    s.rule([0, HIGH], [W, HIGH]);
    s.row(0, HIGH, 'Height', `${Math.round(height)}px`, { hue: 'green', width: W });
    s.rule([0, HIGH + 67], [W, HIGH + 67]);
    const counted = raw.seen;
    s.row(0, HIGH + 67, 'Frames between', counted ? raw.steps : '–', { hue: counted ? hue : 'faint', tick: s.p('verdict') * (4 * v.smooth - 3), width: W });

    const at = [left + 26, HIGH + 21];
    s.say(...at, ['Click to open and close'], { hue: 'quiet', id: 'title' });
    s.say(...at, [raw.open ? `It jumps: 0 to ${Math.round(full)}px` : `It jumps: ${Math.round(full)}px to 0`, 'in a single frame'], { id: 'jump' });
    s.say(...at, ['The height stays the same,', 'open or closed'], { id: 'still' });
    s.say(...at, [[{ mono: 1, t: 'auto', hue: 'green' }, ' is a keyword, not'], 'a length to count up to'], { id: 'why' });
    s.say(...at, ['The same click, with', 'one more line of CSS'], { id: 'again' });
    s.say(...at, ['Now it passes through', 'every height in between'], { id: 'verdict' });
    s.say(...at, ['Firefox and Safari ignore it:', 'it still opens, with no motion'], { id: 'only' });
    s.say(...at, ['Need all four? Animate', 'a grid row instead'], { id: 'both' });
  },

  timeline: [
    hold(1.2),
    set({ seen: false }),
    clear('.panel {\n  \n}\n.open .panel {\n  \n}'),
    show('title'),
    tab('height: 0;\n  overflow: hidden;\n  transition: height 0.4s;'),
    hold(0.4),
    after('.open .panel {\n  '),
    tab('height: auto;', { typed: 3 }),
    hold(0.3),
    toggle(),
    hide('title'),
    hold(0.2),
    show('jump'),
    hold(1.7),
    hide('jump'),
    hold(0.2),
    show('why'),
    hold(1.8),
    after('.panel {'),
    type('\n  interpolate-size: allow-keywords;'),
    set({ seen: false }),
    hide('why'),
    hold(0.2),
    show('again'),
    toggle(),
    hide('again'),
    hold(0.2),
    show('verdict'),
    hold(1.9),
    hide('verdict'),
    hold(0.2),
    show('only', 'support'),
    hold(2.6),
    hide('only', 'support'),
    set({ seen: false }),
    open('fallback.css'),
    show('both', 'fallback'),
    hold(1.2),
    toggle(),
    hold(1.2),
    hide('both', 'fallback'),
    open('panel.css'),
    show('verdict', 'support'),
    hold(1.9),
  ],

  lesson: {
    date: '2026-12-25',
    summary: 'Why a panel jumps open when its height goes from 0 to auto, the one line that fixes it, and a fallback for every browser.',
    body: [
      'A transition needs two numbers to count between. Your panel closes to 0, which is a number, but it opens to auto, which is a keyword. The browser has nothing to count up to, so it skips the transition and the panel is just open.',
      'interpolate-size: allow-keywords tells it to work out what auto comes to and animate to that. It is inherited, so you can put it on :root once and forget about it.',
      'The catch is support. Where a browser does not know the property it ignores the line, which means the panel still opens and closes, it just does it in one frame. I would ship it like that for most things. When the motion has to be there for everyone, use the second file: a grid row going from 0fr to 1fr is two numbers, so it animates in all four browsers. It wants one extra wrapper in the markup.',
    ],
    note: 'Firefox and Safari do not have interpolate-size yet. The panel still opens and closes there, without the motion. fallback.css animates in all four browsers.',
    hint: 'Tap the panel, or edit the code.',
    needs: '(interpolate-size: allow-keywords)',
    missing: 'This browser does not have interpolate-size yet, so panel.css opens the panel with no motion here. Open fallback.css to see the version that animates.',
    // Where the property is missing, the film is played with the height written out, which is what the property does.
    stand: (css) => (css.includes('interpolate-size: allow-keywords') ? css.replace('height: auto', `height: ${LIST.length * 46 + 24}px`) : css),
    standing: 'This browser does not have interpolate-size yet. The playback shows what Chrome and Edge do. In Try it, the code runs in your browser.',
    crops: [[0, 0, 984, HIGH]],
    files: { 'before.css': `.panel {
  height: 0;
  overflow: hidden;
  transition: height 0.4s;
}
.open .panel {
  height: auto;
}` },
    env: { open: true, t: 0, seen: true, done: true },
    live: {
      at: [0, 0], zoom: 1, box: [0, 0, W + 20, HIGH], slow: SLOW,
      skin: `html { background: linear-gradient(transparent, transparent) } body { background: ${COLORS.surface}; border-radius: 16px }
        h3 { box-sizing: border-box; position: relative; padding: 26px 28px; font: 600 32px/40px Inter; color: ${COLORS.ink} } .item h3 { cursor: pointer; user-select: none; -webkit-tap-highlight-color: transparent }
        .item ~ h3::before { content: ''; position: absolute; inset: -1px 28px auto; height: 2px; background: ${COLORS.edge} }
        h3::after { content: ''; position: absolute; right: 28px; top: 33px; width: 26px; height: 26px; background: linear-gradient(${COLORS.soft} 0 0) center / 26px 4px no-repeat, linear-gradient(${COLORS.soft} 0 0) center / 4px 26px no-repeat } .open h3::after { background-size: 26px 4px, 0 0 }
        ul { padding: 0 28px 24px } li { font: 500 32px/40px Inter; color: ${COLORS.soft} }`,
    },
    wire: (doc, bench) => doc.querySelector('.item h3').addEventListener('click', () => flip(bench)),
    controls: [
      { label: (env) => (env.open ? 'Close the panel' : 'Open the panel'), run: (bench) => flip(bench) },
      { label: 'Duration', find: /(transition: [\w-]+ )([\d.]+)(s)/, min: 0.1, max: 1.5, step: 0.1 },
    ],
    notes: (raw) => [raw.smooth ? 'verdict' : raw.still ? 'still' : 'jump'],
  },

  async claims({ claim, lab, code }) {
    const { base } = this.scaffold();
    const read = async (css, open = true) => {
      const probe = await lab(css, { base });
      const curve = heights(probe, open, TICKS);
      probe.remove();
      return curve;
    };
    const naive = code.replace(/.*interpolate-size.*\n/, '');
    const full = LIST.length * 46 + 24;
    const jump = await read(naive);
    claim('without interpolate-size the panel is fully open at once', jump[0], full);
    claim('with no frame in between', between(jump), 0);
    claim('and closes at once too', (await read(naive, false))[0], 0);
    claim('it still opens where interpolate-size is unknown', (await read(code.replace('interpolate-size', 'unknown-property'))).at(-1), full);
    const smooth = await read(code);
    const probe = await lab('.panel { height: 0; overflow: hidden }', { base });
    claim('the graph is marked at the height of the content', probe.doc.querySelector('.panel > div').scrollHeight, full);
    probe.remove();
    claim('with it the panel starts closed', smooth[0], 0);
    claim('and ends open', smooth.at(-1), full);
    claim('with 23 frames in between at 60 per second', between(smooth), 23);
    claim('closing has 23 too', between(await read(code, false)), 23);
    const rows = await read(this.files['fallback.css']);
    claim('the grid row fallback has 23 frames in between', between(rows), 23);
    claim('and passes through the same heights', Math.max(...rows.map((h, i) => Math.abs(h - smooth[i]))), 0, 0.1);
  },
};
