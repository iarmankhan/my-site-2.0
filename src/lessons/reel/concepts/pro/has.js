import { after, clear, hide, hold, press, select, show, tab, type } from '../../engine/timeline.js';
import { COLORS, wash } from '../../themes/pro/look.js';

const EXTRAS = [['breakfast', 'Breakfast', '$12'], ['kayak', 'Kayak', '$30'], ['sauna', 'Sauna', '$18']];
/** The form, in canvas px. Its rows and its button are laid out by Chrome from the scaffold. */
const W = 420;
const TREE = [460, 0, 524];
const HIGH = 626;
/** One line of the element tree. */
const LINE = 58;
const channels = (color) => (color.match(/[\d.]+/g) ?? []).map(Number);
/** [r, g, b] as numbers, so that a colour springs like everything else. A transparent one is the surface under it. */
const paint = (color, under) => (channels(color)[3] === 0 ? channels(under) : channels(color).slice(0, 3));
const rgb = (parts) => `rgb(${parts.map((part) => Math.round(part)).join(' ')})`;

/** The tree as a browser inspector lists it: what each line is, how deep, and the element it stands for. */
const NODES = [
  { t: 'form.trip', depth: 0, is: 'form' },
  ...EXTRAS.flatMap(([id]) => [{ t: 'label.extra', depth: 1, is: 'extra', id }, { t: 'input', depth: 2, is: 'input', id }]),
  { t: 'button.next', depth: 1, is: 'next' },
];

export default {
  title: 'Style a parent with :has()',
  file: 'trip.css',
  support: ['css/selectors/has'],
  hues: { ':checked': 'green', ':has': 'violet', '#a3adff': 'violet' },
  bed: 'none',
  sounds: { verdict: 'chime', title: null, child: null, looks: null, near: null, none: null, matched: null, tree: null, up: null },
  env: { breakfast: false, kayak: true, sauna: false },
  code: `.extra:has(:checked) {
  background: #2b2d45;
  border-color: #a3adff;
}
.trip:has(:checked) .next {
  background: #a3adff;
}`,

  html: `<form class="trip">${EXTRAS.map(([id, name]) => `<label class="extra" id="${id}"><input type="checkbox"><span>${name}</span></label>`).join('')}<button class="next">Continue</button></form>`,
  scaffold: () => ({
    base: `.trip { width: ${W}px; display: grid; gap: 18px }
      .extra { height: 124px; box-sizing: border-box; border: 3px solid ${COLORS.edge}; border-radius: 16px; background: ${COLORS.surface}; display: flex; align-items: center; padding: 0 27px }
      .extra input { appearance: none; margin: 0; width: 38px; height: 38px; box-sizing: border-box; border: 3px solid ${COLORS.quiet}; border-radius: 9px }
      .next { height: 104px; border: 0; border-radius: 16px; background: ${COLORS.edge} }`,
  }),
  stage: { height: HIGH + 134 },

  state(probe, env) {
    for (const [id] of EXTRAS) probe.doc.querySelector(`#${id} input`).checked = env[id];
  },

  measure(probe, env) {
    this.state(probe, env);
    const style = (selector) => probe.one(selector).style;
    const rules = [...probe.doc.getElementById('css').sheet.cssRules];
    const hits = (element) => rules.some((rule) => rule.style?.length && element.matches(rule.selectorText));
    const boxes = EXTRAS.map(([id]) => {
      const box = probe.one(`#${id}`);
      const input = probe.one(`#${id} input`);
      return {
        x: box.x, y: box.y, w: box.width, h: box.height, fill: paint(box.style.backgroundColor, COLORS.surface), edge: paint(box.style.borderTopColor),
        input: { x: input.x, y: input.y, w: input.width, fill: paint(input.style.backgroundColor, box.style.backgroundColor), edge: paint(input.style.borderTopColor) },
        on: env[id], hit: hits(box.element), inputHit: hits(input.element),
      };
    });
    const next = probe.one('.next');
    const plain = style('.next').backgroundColor;
    return {
      boxes,
      next: { y: next.y, h: next.height, fill: paint(plain), lit: channels(plain)[0] > 120, hit: hits(next.element) },
      checked: boxes.filter(({ on }) => on).length,
      styled: boxes.filter(({ hit }) => hit).length,
      agree: boxes.every(({ on, hit }) => on === hit),
    };
  },

  handle: (v, raw, key) => {
    const { input } = raw.boxes[EXTRAS.findIndex(([id]) => id === key)];
    return [input.x + input.w * 0.55, input.y + input.w * 0.55];
  },

  draw(s, v, raw) {
    // The form a visitor sees.
    const { next } = v;
    s.subject(() => {
      v.boxes.forEach((box, i) => {
        const [, name, price] = EXTRAS[i];
        s.surface(box.x, box.y, box.w, box.h, { radius: 16, fill: rgb(box.edge), name });
        s.surface(box.x + 3, box.y + 3, box.w - 6, box.h - 6, { radius: 13, fill: rgb(box.fill), name: `${name} inside` });
        const { x, y, w, fill, edge } = box.input;
        s.surface(x, y, w, w, { radius: 9, fill: rgb(edge), name: 'checkbox' });
        s.surface(x + 3, y + 3, w - 6, w - 6, { radius: 6, fill: rgb(fill), name: 'checkbox inside' });
        s.path([[x + 9, y + 20], [x + 16, y + 27], [x + 29, y + 12]], { hue: 'ink', stroke: 5, alpha: box.on });
        s.words(x + w + 20, box.y + box.h / 2 - 20, name, { weight: 600 });
        s.words(box.x + box.w - 27, box.y + box.h / 2, price, { hue: 'soft', align: 'end' });
      });
      s.surface(0, next.y, W, next.h, { radius: 16, fill: rgb(next.fill), name: 'button' });
      s.words(W / 2, next.y + next.h / 2, 'Continue', { hue: 'quiet', weight: 600, align: 'center', alpha: 1 - next.lit });
      s.words(W / 2, next.y + next.h / 2, 'Continue', { hue: COLORS.page, weight: 600, align: 'center', alpha: next.lit });
    });

    // The same form as elements: what is checked is green, what a rule styles is violet.
    const [left, top, width] = TREE;
    s.surface(left, top, width, HIGH + 134, { radius: 14, fill: COLORS.pane, edge: COLORS.rule, name: 'tree' });
    const row = (i) => 26 + i * (LINE + 14);
    NODES.forEach(({ t, depth, is, id }, i) => {
      const box = v.boxes[EXTRAS.findIndex(([name]) => name === id)];
      const hit = { extra: box?.hit, input: box?.inputHit, next: next.hit }[is] ?? 0;
      const x = left + 28 + depth * 36;
      if (hit > 0.01) s.surface(left + 14, row(i), width - 28, LINE, { radius: 8, fill: wash('violet', 0.22), name: `match ${i}`, alpha: hit });
      s.words(x, row(i) + 4, t, { mono: true, hue: 'soft', alpha: 1 - hit });
      if (hit > 0.01) s.words(x, row(i) + 4, t, { mono: true, hue: 'violet', weight: 600, alpha: hit });
      if (is === 'input') s.words(x + 5 * 20.4, row(i) + 4, ':checked', { mono: true, hue: 'green', weight: 600, alpha: box.on });
      // :has() looks from the card down into it, and the style lands on the card.
      if (is === 'input') {
        const X = left + width - 66;
        const [from, to] = [row(i) + LINE / 2, row(i - 1) + LINE / 2];
        s.path([[X - 26, from], [X, from], [X, to], [X - 26, to]], { hue: 'violet', stroke: 4, id: 'up', alpha: box.on * box.hit });
        s.path([[X - 14, to - 11], [X - 27, to], [X - 14, to + 11]], { hue: 'violet', stroke: 4, id: 'up', alpha: box.on * box.hit });
      }
    });

    // The readout and the caption.
    s.rule([left, HIGH], [left + width, HIGH]);
    s.rule([0, HIGH], [W, HIGH]);
    s.row(0, HIGH, 'Checked', raw.checked, { hue: 'green', width: W });
    s.rule([0, HIGH + 67], [W, HIGH + 67]);
    const measured = s.p('matched') > 0.5;
    s.row(0, HIGH + 67, 'Cards styled', measured ? raw.styled : '–', { hue: !measured ? 'faint' : raw.agree ? 'violet' : 'wrong', tick: s.p('verdict') * (4 * v.agree - 3), width: W });

    const at = [left + 26, HIGH + 21];
    s.say(...at, ['The same form,', 'as elements'], { hue: 'quiet', id: 'title' });
    s.say(...at, ['A selector styles its last part:', 'the input, not the card'], { id: 'child' });
    s.say(...at, [[{ mono: 1, t: ':has()', hue: 'violet' }, ' styles the card'], 'that contains a match'], { id: 'looks' });
    s.say(...at, ['Works for anything nearby:', 'one check lights the button'], { id: 'near' });
    s.say(...at, [raw.checked ? `${raw.checked} checked, ${raw.styled} styled` : 'Nothing checked', raw.checked || raw.next.lit ? 'No JavaScript' : 'The button goes dark too'], { id: 'verdict' });
  },

  timeline: [
    hold(1.3),
    clear(''),
    show('title'),
    hold(0.4),
    tab('.extra :checked {\n  background: #2b2d45;\n  border-color: #a3adff;\n}', { typed: 7, seconds: 0.6 }),
    hold(0.3),
    hide('title'),
    hold(0.2),
    show('matched', 'child'),
    hold(2.6),
    select(' :checked'),
    type(':has(:checked)'),
    hide('child'),
    hold(0.3),
    show('looks', 'up'),
    hold(2.4),
    after('border-color: #a3adff;\n}'),
    tab('\n.trip:has(:checked) .next {\n  background: #a3adff;\n}', { typed: 6, seconds: 0.6 }),
    hide('looks'),
    hold(0.3),
    show('near'),
    hold(2.2),
    hide('near'),
    hold(0.2),
    show('verdict'),
    press(['breakfast', { breakfast: true }], ['sauna', { sauna: true }]),
    hold(1.4),
    press(['sauna', { sauna: false }], ['breakfast', { breakfast: false }], ['kayak', { kayak: false }]),
    hold(1.8),
    press(['kayak', { kayak: true }]),
    hold(0.9),
    show('support'),
    hold(1.8),
  ],

  lesson: {
    date: '2026-12-25',
    summary: 'Style a card when the checkbox inside it is checked, with no JavaScript. Try it on a real form.',
    body: [
      'A CSS selector styles the last thing it names. So .extra :checked finds the checkbox and paints the checkbox, when what you wanted to paint was the card around it.',
      ':has() turns that around. .extra:has(:checked) reads as "an .extra that has something checked in it", and the style lands on the card. The match does not have to sit inside the thing you style either: .trip:has(:checked) .next asks the whole form, then styles the button.',
      'The browser keeps it up to date as boxes are checked and unchecked, so the class you would have toggled from JavaScript is gone.',
    ],
    hint: 'Tap the cards, or edit the code.',
    needs: 'selector(:has(*))',
    crops: [[0, 0, 984, HIGH]],
    files: { 'before.css': `.extra :checked {
  background: #2b2d45;
  border-color: #a3adff;
}` },
    live: {
      at: [0, 0], zoom: 1, box: [0, 0, W + 20, HIGH],
      skin: `.extra { gap: 20px; font: 600 32px/40px Inter; color: ${COLORS.ink}; cursor: pointer; user-select: none; -webkit-tap-highlight-color: transparent }
        ${EXTRAS.map(([id, , price]) => `#${id}::after { content: '${price}'; margin-left: auto; font-weight: 500; color: ${COLORS.soft} }`).join(' ')}
        .extra input { flex: none; display: grid; place-items: center; cursor: pointer } .extra input:checked::before { content: ''; width: 9px; height: 19px; border: solid ${COLORS.ink}; border-width: 0 5px 5px 0; transform: translateY(-3px) rotate(45deg) }
        .next { width: 100%; font: 600 32px/40px Inter; letter-spacing: inherit; cursor: pointer } :focus-visible { outline: 4px solid ${COLORS.ink}; outline-offset: 3px }`,
      paint: (doc, raw) => { doc.querySelector('.next').style.color = raw.next.lit ? COLORS.page : COLORS.quiet; },
    },
    wire: (doc, { set }) => doc.addEventListener('change', ({ target }) => set({ [target.closest('.extra').id]: target.checked })),
    notes: (raw) => ['matched', 'up', raw.styled < raw.checked && raw.boxes.some(({ inputHit }) => inputHit) ? 'child' : 'verdict'],
  },

  async claims({ claim, lab, code }) {
    const base = this.scaffold().base;
    const styled = async (css, on) => {
      const probe = await lab(css, { base });
      for (const id of on) probe.doc.querySelector(`#${id} input`).checked = true;
      const read = (selector, property) => probe.all(selector).map(({ style }) => style[property]);
      const result = { cards: read('.extra', 'borderTopColor').map((c) => c === 'rgb(163, 173, 255)'), inputs: read('.extra input', 'borderTopColor').map((c) => c === 'rgb(163, 173, 255)'), next: read('.next', 'backgroundColor')[0] };
      probe.remove();
      return result;
    };
    const naive = await styled('.extra :checked { background: #2b2d45; border-color: #a3adff }', ['kayak']);
    claim('".extra :checked" styles no card', naive.cards.filter(Boolean).length, 0);
    claim('it styles the checked input alone', naive.inputs.join(), 'false,true,false');
    for (const on of [[], ['kayak'], ['breakfast', 'kayak'], ['breakfast', 'kayak', 'sauna']]) {
      const { cards, next } = await styled(code, on);
      claim(`${on.length} checked: exactly those cards are styled`, cards.join(), EXTRAS.map(([id]) => on.includes(id)).join());
      claim(`${on.length} checked: the button is ${on.length ? 'lit' : 'dark'}`, next === 'rgb(163, 173, 255)', on.length > 0);
    }
  },
};
