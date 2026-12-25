import { after, clear, drag, hide, hold, select, show, tab, type } from '../../engine/timeline.js';
import { COLORS, PHOTOS, wash } from '../../themes/pro/look.js';

const TITLE = 'Weekend trips';
/** The screen at true scale: `ZOOM` canvas px per CSS px. */
const ZOOM = 0.76;
const TALL = 512;
const ORIGIN = [32, 72];
const FLOOR = 484;
/** The table under it. */
const ROW = 64;
const TABLE = 588;
const px = (value) => `${Math.round(value)}px`;
const PREFERRED = '1rem + 8vw';
const LIMITS = [['min', '3rem', 'green'], ['preferred', PREFERRED, 'violet'], ['max', '6rem', 'amber']];

/** The three arguments of a clamp(), or null when the value is something else. */
function limitsOf(value) {
  const inside = /^\s*clamp\(([^]*)\)\s*$/.exec(value)?.[1];
  if (!inside) return null;
  const parts = [''];
  let depth = 0;
  for (const char of inside) {
    depth += { '(': 1, ')': -1 }[char] ?? 0;
    if (char === ',' && !depth) parts.push('');
    else parts[parts.length - 1] += char;
  }
  const texts = parts.map((part) => part.trim().replace(/\s+/g, ' ')).filter(Boolean);
  return texts.length === 3 ? texts : null;
}

export default {
  title: 'Fluid type with clamp()',
  file: 'title.css',
  support: ['css/types/clamp', 'css/types/length/vw', 'css/types/length/rem'],
  hues: { '3rem': 'green', '6rem': 'amber', [PREFERRED]: 'violet' },
  bed: 'none',
  sounds: { verdict: 'chime', title: null, big: null, preferred: null, grows: null, loose: null, limits: null, why: null },
  env: { width: 800 },
  code: `.title {
  font-size: clamp(
    3rem,
    1rem + 8vw,
    6rem
  );
}`,

  html: `<h1 class="title">${TITLE}</h1><img alt="">`,
  scaffold: ({ width }) => ({
    width, height: TALL,
    base: `body { display: flex; flex-direction: column; height: ${TALL}px } .title { flex: none; margin: 0; padding: 26px 24px 22px; line-height: 1; font-weight: 700; letter-spacing: -0.03em }
      img { display: block; flex: 1; min-height: 0; margin: 0 24px 24px }`,
  }),
  stage: { height: FLOOR + 16 + 4 * ROW },

  measure(probe, { width }) {
    const title = probe.one('.title');
    const size = title.px('font-size');
    const code = probe.doc.getElementById('css').textContent;
    const value = /font-size:\s*([^;]*);/.exec(code)?.[1] ?? '';
    const texts = limitsOf(value) ?? LIMITS.map(([, text]) => text);
    const [low, middle, high] = texts.map((text) => probe.length(`calc(${text})`));
    const clamped = value.includes('clamp');
    return {
      width, size, low, middle, high, clamped, texts,
      cut: title.element.scrollWidth > title.element.clientWidth,
      wins: LIMITS.map((_, i) => clamped && i === (middle < low ? 0 : middle > high ? 2 : 1)),
      loose: middle < low ? 'small' : middle > high ? 'big' : '',
    };
  },

  handle: ({ width }) => [ORIGIN[0] + width * ZOOM - 12, ORIGIN[1] + (TALL * ZOOM) / 2],

  draw(s, v, raw) {
    // The screen, with the real heading set by the code.
    s.surface(0, 0, 984, FLOOR, { radius: 14, fill: COLORS.pane, edge: COLORS.rule, name: 'pane' });
    s.view({ zoom: ZOOM, origin: ORIGIN }, () => {
      s.page(0, 0, v.width, TALL, { label: raw.width > 480 ? `screen ${px(raw.width)}` : px(raw.width), grip: 1, hue: 'soft' });
      // The same markup and layout as the probe's, so the picture makes room in the frame in which the heading wraps.
      s.subject(() => s.live(0, 0, v.width, TALL, `<div style="flex:none;padding:26px 24px 22px;font-size:${v.size}px;line-height:1;font-weight:700;letter-spacing:-0.03em;color:${COLORS.ink}">${TITLE}</div><img src="${PHOTOS.ridge}" decoding="sync" style="flex:1;min-height:0;width:${Math.max(0, v.width - 48)}px;margin:0 24px 24px;border-radius:14px;object-fit:cover">`, { css: 'overflow:hidden;display:flex;flex-direction:column' }));
    });

    // The size it has, and the three sizes it is chosen from.
    const top = FLOOR + 16;
    const limits = s.p('limits');
    const size = raw.clamped || !raw.loose ? 'ink' : 'wrong';
    s.rule([0, top + ROW], [TABLE, top + ROW], { color: COLORS.edge });
    s.words(20, top + 12, 'Heading size', { weight: 600 });
    s.words(TABLE - 20, top + ROW / 2, px(raw.size), { mono: true, weight: 600, align: 'end', hue: s.p('big') > 0.5 || s.p('loose') > 0.5 ? size : 'ink' });
    LIMITS.forEach(([name, , hue], i) => {
      const text = raw.texts[i];
      const y = top + ROW * (i + 1);
      const there = i === 1 ? Math.max(limits, s.p('preferred')) : limits;
      const win = v.wins[i] * limits;
      if (win > 0.01) s.surface(0, y + 5, TABLE, ROW - 8, { radius: 10, fill: wash(hue, 0.2), name: `${name} row`, alpha: win });
      s.words(20, y + 12, name, { hue: 'soft', alpha: Math.max(0.35, there) * (1 - win) });
      s.words(20, y + 12, name, { hue, weight: 600, alpha: win });
      s.words(200, y + 7, text, { mono: true, hue, weight: 600, alpha: there });
      s.words(TABLE - 20, y + ROW / 2, px([raw.low, raw.middle, raw.high][i]), { mono: true, weight: 600, align: 'end', hue, alpha: there });
      s.words(TABLE - 20, y + ROW / 2, '–', { mono: true, align: 'end', hue: 'faint', alpha: 1 - 2 * there });
    });

    const at = [636, top + 18];
    s.say(...at, ['One heading,', 'every screen width'], { hue: 'quiet', id: 'title' });
    s.say(...at, ['Sized for a laptop,', 'it is cut off', 'on a phone'], { id: 'big' });
    s.say(...at, ['16px, plus 8% of', 'the screen width:', 'it grows as you go'], { id: 'grows' });
    s.say(...at, [`On a ${raw.loose === 'small' ? 'small' : 'wide'} screen`, ['it gets ', { t: raw.loose === 'small' ? 'too small' : 'too big', hue: 'wrong' }]], { id: 'loose' });
    const winner = raw.wins.indexOf(true);
    s.say(...at, [
      ['Small screen:', ['the ', { t: 'min', hue: 'green' }, ' holds']],
      ['In between:', [{ t: 'preferred', hue: 'violet' }, ' wins']],
      ['Wide screen:', ['the ', { t: 'max', hue: 'amber' }, ' holds']],
    ][Math.max(0, winner)], { id: 'verdict' });
  },

  timeline: [
    hold(1.2),
    clear('.title {\n  \n}'),
    show('title'),
    tab('font-size: 6rem;', { typed: 4 }),
    hold(0.4),
    drag('width', { to: [375], seconds: 1.3 }),
    hide('title'),
    hold(0.2),
    show('big'),
    hold(1.8),
    select('6rem'),
    hide('big'),
    type('calc(\n    1rem + 8vw\n  )'),
    hold(0.2),
    show('preferred', 'grows'),
    hold(0.6),
    drag('width', { to: [800], seconds: 1.5 }),
    hold(0.6),
    hide('grows'),
    hold(0.2),
    drag('width', { to: [1200], seconds: 1 }),
    show('loose'),
    hold(1.5),
    hide('loose'),
    drag('width', { to: [320], seconds: 1.6 }),
    show('loose'),
    hold(1.5),
    select('calc'),
    type('clamp', { commit: false }),
    after('clamp('),
    type('\n    3rem,', { commit: false }),
    after('1rem + 8vw'),
    type(',\n    6rem'),
    hide('loose', 'preferred'),
    show('limits'),
    hold(0.2),
    show('verdict'),
    hold(1.5),
    drag('width', { to: [1200, 800], seconds: [2.8, 1.2], pause: 1.1 }),
    hold(0.2),
    show('support'),
    hold(1.8),
  ],

  lesson: {
    date: '2026-12-25',
    summary: 'One font-size that fits a phone and a wide screen, with a floor and a ceiling. Drag the screen and watch which value wins.',
    body: [
      'A heading sized for a laptop gets cut off on a phone. You can fix that with media queries, or you can let the size follow the screen: 1rem + 8vw is 16px plus 8% of the width, so it grows as the screen does.',
      'On its own that goes too far in both directions. It is 41.6px on a 320px phone and 112px on a 1200px window. clamp() takes a smallest size, the size you want, and a largest size, and gives you the middle one unless it goes past either end.',
      'Keep the rem part in there. A size made only of vw does not grow when someone zooms the page in.',
    ],
    hint: 'Drag the screen edge, or edit the code.',
    needs: '(font-size: clamp(1rem, 1vw, 2rem))',
    // On a phone the table goes under the screen, at a larger scale.
    crops: [[0, 0, 984, FLOOR], [0, FLOOR + 16, TABLE, 4 * ROW]],
    files: { 'before.css': `.title {
  font-size: 6rem;
}` },
    live: {
      at: ORIGIN, zoom: ZOOM, photos: ['ridge'],
      skin: `html { overflow: hidden } .title { color: ${COLORS.ink} } img { min-width: 0; max-width: calc(100% - 48px); border-radius: 14px; object-fit: cover }`,
    },
    grip: { key: 'width', min: 320, max: 1200 },
    controls: [
      { label: 'Screen', key: 'width', min: 320, max: 1200, step: 1, unit: 'px' },
      { label: 'Min', find: /(clamp\(\s*)([\d.]+)(rem)/, min: 1, max: 6, step: 0.25, hue: 'green' },
      { label: 'Max', find: /(,\s*)([\d.]+)(rem\s*\)\s*;)/, unit: 'rem', min: 3, max: 9, step: 0.25, hue: 'amber' },
    ],
    hues: ({ texts }) => Object.fromEntries(texts.map((text, i) => [text, LIMITS[i][2]])),
    notes: (raw) => (raw.clamped ? ['limits', 'preferred', 'verdict'] : raw.cut ? ['big'] : raw.loose ? ['loose'] : ['title']),
  },

  async claims({ claim, lab, code }) {
    const read = async (value, width, look = (probe) => probe.one('.title').px('font-size')) => {
      const probe = await lab(value ? `.title { font-size: ${value} }` : code, this.scaffold({ width }));
      const result = look(probe);
      probe.remove();
      return result;
    };
    const spills = (probe) => probe.doc.querySelector('.title').scrollWidth > probe.doc.querySelector('.title').clientWidth;
    claim('at 6rem a word does not fit a 375px screen', await read('6rem', 375, spills), true);
    const line = `calc(${PREFERRED})`;
    claim('1rem + 8vw is 16px + 8% of the width: 80px at 800', await read(line, 800), 80);
    claim('unclamped, it is 112px at 1200', await read(line, 1200), 112);
    claim('unclamped, it is 41.6px at 320', await read(line, 320), 41.6);
    const sizes = [];
    for (let w = 100; w <= 3000; w += 50) sizes.push(await read(null, w));
    claim('clamp() never goes under 48px from 100 to 3000', Math.min(...sizes), 48);
    claim('clamp() never goes over 96px from 100 to 3000', Math.max(...sizes), 96);
    claim('clamp() is 80px at 800', await read(null, 800), 80);
    claim('no word is cut off with clamp() from 320 up', (await Promise.all([320, 400, 700, 1000, 1200].map((w) => read(null, w, spills)))).some(Boolean), false);
  },
};
