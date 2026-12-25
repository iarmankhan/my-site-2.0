import { clear, hide, hold, set, show, tab, type } from '../../engine/timeline.js';
import { COLORS } from '../../themes/pro/look.js';

const WIDE = 984;
const HIGH = 476;
const LONG = "Fern Ridge, the old ranger's cabin by the lake";
const CARDS = [
  { scene: 'ridge', title: 'Fern Ridge', text: 'Lake view', price: '$310' },
  { scene: 'cliff', title: 'Cliff House with a sauna', text: 'Sleeps six', price: '$480' },
  { scene: 'mesa', title: 'Long Mesa', text: 'Big porch, no road in sight', price: '$265' },
];
const spread = (values) => Math.max(...values) - Math.min(...values);

export default {
  title: 'Line up cards with subgrid',
  file: 'cards.css',
  support: ['css/properties/grid-template-rows/subgrid'],
  hues: { subgrid: 'violet', '4': 'green' },
  bed: 'none',
  sounds: { verdict: 'chime', title: null, off: null, why: null, span: null, share: null, longer: null, lines: null, measured: null },
  env: { long: false },
  code: `.cards {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}
.card {
  display: grid;
  grid-row: span 4;
  grid-template-rows: subgrid;
}`,

  html: `<div class="cards">${CARDS.map(({ title, text, price }) => `<div class="card"><img alt=""><h3>${title}</h3><p>${text}</p><b>${price}</b></div>`).join('')}</div>`,
  scaffold: () => ({
    base: `.cards { width: ${WIDE}px } .card { box-sizing: border-box; padding: 18px } .card > * { margin: 0; padding: 0; min-width: 0 }
      img { display: block; width: 100%; height: 120px } h3, p, b { display: block; font-size: 32px; line-height: 40px } h3, b { font-weight: 600 } .card h3 { padding-top: 6px } .card p, .card b { padding-top: 10px }`,
  }),
  stage: { height: HIGH + 134 },

  state(probe, { long }) {
    const title = probe.doc.querySelector('h3');
    const text = long ? LONG : CARDS[0].title;
    if (title.textContent !== text) title.textContent = text;
  },

  measure(probe, env) {
    this.state(probe, env);
    const cards = probe.all('.card').map((card) => {
      const [img, title, text, price] = [...card.element.children].map((element) => probe.read(element));
      const lines = ({ element }) => probe.lines(element);
      return { x: card.x, y: card.y, w: card.width, h: card.height, img: { x: img.x, y: img.y, w: img.width, h: img.height }, title: lines(title), text: lines(text), price: lines(price), rows: [text.y, price.y] };
    });
    const off = [0, 1].map((row) => spread(cards.map(({ rows }) => rows[row])));
    return { cards, off, level: off.map((gap) => gap < 0.5), hue: off.map((gap) => (gap < 0.5 ? 'violet' : 'wrong')) };
  },

  draw(s, v, raw) {
    s.subject(() => v.cards.forEach((card, i) => {
      s.surface(card.x, card.y, card.w, card.h, { radius: 16, name: `card ${i + 1}` });
      s.photo(card.img.x, card.img.y, card.img.w, card.img.h, { radius: 8, scene: CARDS[i].scene });
      s.lines(card.title, { size: 32, weight: 600 });
      s.lines(card.text, { size: 32, hue: 'soft' });
      s.lines(card.price, { size: 32, weight: 600 });
    }));
    v.cards.forEach((card, i) => {
      // Where the description and the price begin, in each card; one straight line once every card agrees.
      [0, 1].forEach((row) => {
        const y = card.rows[row] + 2;
        s.rule([card.x, y], [card.x + card.w, y], { color: v.hue[row], stroke: 4, id: 'lines' });
        if (i < 2) s.rule([card.x + card.w, y], [v.cards[i + 1].x, y], { color: v.hue[row], stroke: 4, id: 'lines', alpha: 4 * v.level[row] - 3 });
      });
    });

    s.rule([0, HIGH], [WIDE, HIGH]);
    s.rule([0, HIGH + 67], [452, HIGH + 67]);
    const measured = s.p('measured') > 0.5;
    ['Descriptions', 'Prices'].forEach((name, row) => {
      const off = Math.round(raw.off[row]);
      s.row(0, HIGH + 67 * row, name, !measured ? '–' : off ? `${off}px off` : 'in line', { hue: measured ? raw.hue[row] : 'faint', tick: s.p('verdict') * (4 * v.level[row] - 3), width: 452 });
    });
    const at = [500, HIGH + 21];
    s.say(...at, ['Three cards, same markup,', 'different amounts of text'], { hue: 'quiet', id: 'title' });
    s.say(...at, ['Longer titles push down', 'only their own card'], { id: 'off' });
    s.say(...at, [['Each card covers ', { t: '4', hue: 'green' }, ' rows of'], 'the grid, but keeps its own'], { id: 'span' });
    s.say(...at, [[{ mono: 1, t: 'subgrid', hue: 'violet' }, ': the cards use'], 'the same four rows'], { id: 'share' });
    s.say(...at, ['A longer title?', 'Every card makes room'], { id: 'longer' });
    s.say(...at, ['One row each for photo,', 'title, details and price'], { id: 'verdict' });
  },

  timeline: [
    hold(1.5),
    clear('.cards {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 16px;\n}\n.card {\n  \n}'),
    show('title'),
    hold(1.5),
    hide('title'),
    hold(0.2),
    show('lines', 'measured', 'off'),
    hold(2.6),
    tab('display: grid;\n  grid-row: span 4;'),
    hide('off'),
    hold(0.3),
    show('span'),
    hold(2.4),
    type('\n  grid-template-rows: ', { commit: false, settle: 0 }),
    hide('span'),
    type('subgrid;'),
    hold(0.3),
    show('share'),
    hold(2.6),
    hide('share'),
    hold(0.2),
    show('longer'),
    hold(0.5),
    set({ long: true }),
    hold(2.4),
    set({ long: false }),
    hold(1.3),
    hide('longer'),
    hold(0.2),
    show('verdict'),
    hold(0.9),
    show('support'),
    hold(2),
  ],

  lesson: {
    date: '2026-12-25',
    summary: 'Cards with different amounts of text, and every row still lines up. Make a title longer and see what the others do.',
    body: [
      'Three cards in a row, same markup, and one of them has a two-line title. That pushes its own description and price down, and the other two cards know nothing about it. So the prices sit at three different heights.',
      'Subgrid lets the cards use the rows of the grid they are in. Each card covers four rows (grid-row: span 4), and grid-template-rows: subgrid says do not make your own, use those. Now every photo shares a row, so do the titles, the details and the prices, and the tallest one sets the height for all three.',
      'The number has to match what is in the card. Four things, four rows.',
    ],
    hint: 'Make a title longer, or edit the code.',
    needs: '(grid-template-rows: subgrid)',
    crops: [[0, 0, 984, HIGH]],
    files: { 'before.css': `.cards {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}` },
    live: {
      at: [0, 0], zoom: 1, box: [0, 0, WIDE, HIGH], photos: CARDS.map(({ scene }) => scene),
      skin: `.card { background: ${COLORS.surface}; border-radius: 16px; color: ${COLORS.ink} } .card p { color: ${COLORS.soft} } img { border-radius: 8px; object-fit: cover }`,
    },
    controls: [
      { label: 'Long title', key: 'long' },
      { label: 'Gap', find: /(gap:\s*)([\d.]+)(px)/, min: 0, max: 40, step: 1 },
    ],
    notes: (raw) => ['lines', 'measured', ...(raw.level.every(Boolean) ? ['verdict'] : ['off'])],
  },

  async claims({ claim, lab, code }) {
    const { base } = this.scaffold();
    const off = async (css, long = false) => {
      const probe = await lab(css, { base });
      if (long) probe.doc.querySelector('h3').textContent = LONG;
      const tops = (selector) => spread(probe.all(selector).map(({ y }) => y));
      const result = { text: tops('.card p'), price: tops('.card b'), title: tops('.card h3'), rows: probe.one('.cards').style.gridTemplateRows.split(' ').length, gap: probe.one('.card').style.rowGap };
      probe.remove();
      return result;
    };
    const before = code.slice(0, code.indexOf('.card {'));
    const naive = await off(before);
    claim('without a rule for the cards the descriptions start 40px apart', naive.text, 40);
    claim('and the prices 40px apart', naive.price, 40);
    const span = await off(code.replace(/\n.*subgrid;/, ''));
    claim('spanning four rows alone does not line them up', span.text > 1 && span.price > 1, true);
    for (const long of [false, true]) {
      const fixed = await off(code, long);
      claim(`subgrid, ${long ? 'long' : 'short'} title: descriptions, prices and titles are level`, [fixed.text, fixed.price, fixed.title].join(), '0,0,0');
      claim('in four shared rows', fixed.rows, 4);
    }
  },
};
