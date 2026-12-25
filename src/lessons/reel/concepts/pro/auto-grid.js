import { clear, drag, hide, hold, select, show, tab, type } from '../../engine/timeline.js';
import { COLORS, PHOTOS } from '../../themes/pro/look.js';

const CARDS = [['Fern Ridge', 'ridge'], ['Cliff House', 'cliff'], ['Long Mesa', 'mesa']];
/** The page at its widest, in CSS px, and how it sits in the stage. */
const WIDE = 820;
const TALL = 370;
const ZOOM = 1.12;
const ORIGIN = [32, 74];
const FLOOR = 576;
const px = (value) => `${Math.round(value)}px`;
const some = (n, thing) => `${n} ${thing}${n === 1 ? '' : 's'}`;

export default {
  title: 'A grid with no media queries',
  file: 'grid.css',
  // repeat() itself is listed by BCD from Firefox 76 only because older versions repeat one track at most; that is all this uses.
  support: ['css/properties/display/grid', 'css/properties/gap/grid_context', 'css/properties/grid-template-columns/minmax', 'css/types/min'],
  hues: { '200px': 'amber', '100%': 'violet' },
  bed: 'none',
  sounds: { verdict: 'chime', title: null, crushed: null, count: null, mins: null, over: null, cap: null, narrow: null },
  env: { width: WIDE },
  code: `.grid {
  display: grid;
  gap: 20px;
  grid-template-columns: repeat(
    auto-fit,
    minmax(min(100%, 200px), 1fr)
  );
}`,

  html: `<div id="box"><div class="grid">${CARDS.map(([name]) => `<div><i></i><b>${name}</b></div>`).join('')}</div></div>`,
  scaffold: ({ width }) => ({
    base: `#box { width: ${width}px } .grid { height: ${TALL}px } .grid > div { display: flex; flex-direction: column; min-height: 100px; min-width: 0 }
      i { flex: 1 } b { height: 44px }`,
  }),
  stage: { height: FLOOR + 134 },

  measure(probe, { width }) {
    const cards = probe.all('.grid > div').map(({ x, y, width: w, height: h, element }) => ({ x, y, w, h, photo: probe.read(element.firstChild).height }));
    const across = cards.filter(({ y }) => y < 1).length;
    const over = Math.max(0, ...cards.map(({ x, w }) => x + w - width));
    // How many 200s, 20 apart, go into the page.
    const code = probe.doc.getElementById('css').textContent;
    const least = Number(/minmax\((?:min\([^,]*,\s*)?([\d.]+)px/.exec(code)?.[1] ?? 200);
    const gap = probe.one('.grid').px('column-gap') || 20;
    const fits = Math.max(1, Math.floor((width + gap) / (least + gap)));
    return {
      width, cards, over, fits, least, gap, auto: code.includes('auto-fit') || code.includes('auto-fill'), columns: across, narrow: cards[0].w < 199 && across > 1, spills: over > 1,
      arrangement: [1, 2, 3].map((n) => n === across),
      mins: [0, 1, 2].map((i) => i < fits),
    };
  },

  handle: ({ width }) => [ORIGIN[0] + width * ZOOM - 12, ORIGIN[1] + (TALL * ZOOM) / 2],

  draw(s, v, raw) {
    s.surface(0, 0, 984, FLOOR + 134, { radius: 14, fill: COLORS.pane, edge: COLORS.rule, name: 'pane' });
    s.view({ zoom: ZOOM, origin: ORIGIN }, () => {
      s.page(0, 0, v.width, TALL, { label: px(raw.width), grip: 1, hue: 'soft' });
      const change = s.change(v.arrangement, raw.arrangement);
      s.subject(() => s.cells(v.cards, raw.cards, change, ({ x, y, w, h }, i, there) => {
        const [name, scene] = CARDS[i];
        const inset = 10;
        s.surface(x + inset / 2, y + inset / 2, w - inset, h - inset, { radius: 12, name, over: v.over > 0.5 });
        s.photo(x + inset / 2, y + inset / 2, w - inset, h - inset - 44, { radius: 12, scene, name: `${name} photo`, over: v.over > 0.5 });
        s.words(x + inset / 2 + 12, y + h - inset / 2 - 40, name, { weight: 600, width: w - inset - 22, alpha: there });
      }));
      // The rule the code states, laid out: as many 200s as go into the page is the number of columns.
      const row = TALL + 34;
      v.mins.forEach((there, i) => {
        const from = i * (v.least + v.gap);
        const to = from + v.least;
        const side = v.least / 2 - 34;
        s.dimension([from, row], [from + side, row], { hue: 'amber', ticks: [1, 0], id: 'mins', alpha: there, name: `200 number ${i + 1}` });
        s.dimension([to - side, row], [to, row], { hue: 'amber', ticks: [0, 1], id: 'mins', alpha: there, name: `200 number ${i + 1}` });
        s.value(from + v.least / 2, row, Math.round(raw.least), { hue: 'amber', id: 'mins', alpha: there });
      });
      // What sticks out of the page.
      s.surface(v.width + 2, 5, v.over - 7, raw.cards.at(-1).y + raw.cards.at(-1).h - 10, { fill: COLORS.hues.wrong, id: 'over', alpha: 0.35, name: 'overflow', over: true });
    });

    s.rule([0, FLOOR], [984, FLOOR]);
    s.rule([28, FLOOR + 67], [440, FLOOR + 67]);
    s.row(28, FLOOR, 'Columns', raw.columns, { hue: 'ink', width: 412 });
    s.row(28, FLOOR + 67, 'Card width', px(raw.cards[0].w), { hue: raw.narrow || raw.spills ? 'wrong' : 'ink', tick: s.p('verdict') * (raw.narrow || raw.spills ? 0 : 1), width: 412 });
    const at = [492, FLOOR + 21];
    s.say(...at, ['One page, resized', 'by its right edge'], { hue: 'quiet', id: 'title' });
    s.say(...at, [`Always ${some(raw.columns, 'column')}, so each`, `is squeezed to ${px(v.cards[0].w)}`], { id: 'crushed' });
    s.say(...at, [[`${['One', 'Two', 'Three'][raw.fits - 1]} `, { t: px(raw.least), hue: 'amber' }, raw.fits === 1 ? ' minimum fits' : ' minimums fit'], `so the grid makes ${some(raw.fits, 'column')}`], { id: 'count' });
    s.say(...at, ['And somewhere narrower', 'than one 200px card?'], { id: 'narrow' });
    s.say(...at, [`In a ${px(raw.width)} space the card`, [{ t: `sticks out by ${px(v.over)}`, hue: 'wrong' }]], { id: 'over' });
    s.say(...at, [[{ mono: 1, t: 'min()', hue: 'ink' }, ': 200px, or all there'], 'is when that is less'], { id: 'cap' });
    s.say(...at, [some(raw.columns, 'column'), 'No media queries'], { id: 'verdict' });
  },

  timeline: [
    hold(1.2),
    clear('.grid {\n  \n}'),
    show('title'),
    tab('display: grid;\n  gap: 20px;'),
    hold(0.2),
    tab('\n  grid-template-columns: repeat(3, 1fr);', { typed: 6 }),
    hold(0.3),
    drag('width', { to: [300], seconds: 1.4 }),
    hide('title'),
    hold(0.2),
    show('crushed'),
    hold(1.6),
    select('3, 1fr'),
    // Its number would follow the cards as they change, so the caption goes first.
    hide('crushed'),
    type('\n    auto-fit,\n    minmax(200px, 1fr)\n  '),
    hold(0.3),
    show('mins', 'count'),
    hold(1.6),
    drag('width', { to: [WIDE], seconds: 3 }),
    hold(0.9),
    hide('count', 'mins'),
    hold(0.2),
    show('narrow'),
    drag('width', { to: [140], seconds: 1.8 }),
    hide('narrow'),
    hold(0.2),
    show('over'),
    hold(1.7),
    select('200px'),
    hide('over'),
    type('min(100%, 200px)'),
    hold(0.3),
    show('cap'),
    hold(1.8),
    hide('cap'),
    hold(0.2),
    show('verdict'),
    drag('width', { to: [WIDE], seconds: 2.8 }),
    hold(0.2),
    show('support'),
    hold(1.8),
  ],

  lesson: {
    date: '2026-12-25',
    summary: 'A card grid that goes from three columns to one by itself. Drag the page narrower and watch the cards wrap.',
    body: [
      'repeat(3, 1fr) means three columns, always. In a 300px space that is three cards of 87px each, and nobody can read those. The usual fix is a media query per breakpoint.',
      'auto-fit with minmax(200px, 1fr) asks for something else: as many columns as fit, each at least 200px, sharing whatever is left over. The grid counts for you, and it counts its own width, so it also works in a sidebar.',
      'The min(100%, 200px) is for the one case people miss. In a space narrower than 200px the card would stick out, so the minimum becomes the full width when there is less than 200px to give.',
    ],
    hint: 'Drag the page edge, or edit the code.',
    crops: [[0, 0, 984, FLOOR]],
    files: { 'before.css': `.grid {
  display: grid;
  gap: 20px;
  grid-template-columns: repeat(3, 1fr);
}`, 'no-min.css': `.grid {
  display: grid;
  gap: 20px;
  grid-template-columns: repeat(
    auto-fit,
    minmax(200px, 1fr)
  );
}` },
    live: {
      at: ORIGIN, zoom: ZOOM, box: [ORIGIN[0], ORIGIN[1], 984 - ORIGIN[0], TALL * ZOOM],
      skin: `.grid > div { background: ${COLORS.surface}; border-radius: 12px; overflow: hidden } i { background: center / cover } ${CARDS.map(([, scene], i) => `.grid > :nth-child(${i + 1}) i { background-image: url(${PHOTOS[scene]}) }`).join(' ')}
        b { padding: 0 12px; font: 600 ${32 / ZOOM}px/44px Inter; color: ${COLORS.ink}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }`,
    },
    grip: { key: 'width', min: 140, max: WIDE },
    controls: [
      { label: 'Page', key: 'width', min: 140, max: WIDE, step: 1, unit: 'px' },
      { label: 'Minimum', find: /(minmax\((?:min\([^,]*,\s*)?)([\d.]+)(px)/, min: 100, max: 400, step: 10, hue: 'amber' },
    ],
    hues: ({ least }) => ({ [`${least}px`]: 'amber', '100%': 'violet' }),
    notes: (raw) => (raw.spills ? ['over'] : raw.narrow && !raw.auto ? ['crushed'] : ['verdict', ...(raw.auto && raw.fits <= 3 && raw.least >= 80 ? ['mins'] : [])]),
  },

  async claims({ claim, lab, code }) {
    const at = async (columns, width, read) => {
      const probe = await lab(columns === null ? code : `.grid { display: grid; gap: 20px; grid-template-columns: ${columns} }`, this.scaffold({ width }));
      const result = read(probe);
      probe.remove();
      return result;
    };
    const across = (probe) => probe.all('.grid > div').filter(({ y }) => y < 1).length;
    const card = (probe) => probe.one('.grid > div').width;
    const fit = 'repeat(auto-fit, minmax(200px, 1fr))';
    claim('repeat(3, 1fr) in 300px leaves 86.7px cards', await at('repeat(3, 1fr)', 300, card), 86.67);
    const wrong = [];
    for (let w = 200; w <= WIDE; w += 10) if ((await at(fit, w, across)) !== Math.floor((w + 20) / 220)) wrong.push(w);
    claim(`columns = how many 200s fit, 20 apart, at every width from 200 to ${WIDE}`, wrong.join(), '');
    claim('at 820px the cards are 260px', await at(fit, WIDE, card), 260);
    claim('minmax(200px, 1fr) in 140px overflows by 60px', (await at(fit, 140, card)) - 140, 60);
    claim('min(100%, 200px) in 140px gives a 140px card', await at(null, 140, card), 140);
    claim('min() changes nothing once there is room', await at(null, WIDE, card), 260);
  },
};
