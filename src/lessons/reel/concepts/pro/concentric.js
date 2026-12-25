import { after, clear, hide, hold, scrub, select, show, tab, type } from '../../engine/timeline.js';
import { COLORS } from '../../themes/pro/look.js';

/** Where a 45° line from the corner meets an arc of radius r: this far in on each axis. */
const cut = (r) => r * (1 - Math.SQRT1_2);
/** The corner as it is drawn: a share of the box is made px, and one that does not fit is shrunk. */
const used = ({ style, width, height }) => {
  const value = style.borderTopLeftRadius;
  return Math.min((parseFloat(value) || 0) * (value.includes('%') ? width / 100 : 1), width / 2, height / 2);
};
const px = (value) => `${+value.toFixed(1)}px`;

/** The card, in CSS px, and the two places it is drawn: whole on the left, its top right corner at 4x on the right. */
const [W, H] = [216, 260];
const NEAR = 1.875;
const FAR = NEAR * 4;
const PANE = [444, 0, 540, 660];
const DETAIL = [444, 0, 540, 526];
/** How much page the detail shows past the card's edge, in CSS px. */
const MARGIN = 6;
const FINDER = [DETAIL[2] / FAR, DETAIL[3] / FAR];

export default {
  title: 'Concentric corners',
  file: 'card.css',
  support: ['css/types/calc', 'css/properties/custom-property', 'css/properties/border-radius'],
  hues: { '--r': 'violet', '--p': 'green' },
  bed: 'none',
  sounds: { verdict: 'chime', title: null, 'card-why': null, why: null, sum: null, excess: null, gap: null, measured: null },
  code: `.card {
  --r: 40px;
  --p: 16px;
  padding: var(--p);
  border-radius: var(--r);
}
.card img {
  border-radius: calc(var(--r) - var(--p));
}`,

  html: '<div class="card"><img alt=""><h3>Fern Ridge</h3><p>2 nights, $310</p></div>',
  scaffold: () => ({
    base: `.card { width: ${W}px; height: ${H}px; box-sizing: border-box; display: flex; flex-direction: column }
      .card img { display: block; width: 100%; flex: 1; min-height: 0 } h3, p { margin: 0 6px; height: 21px } h3 { margin-top: 12px } p { margin-bottom: 6px }`,
  }),
  stage: { height: PANE[3] },

  measure(probe) {
    const card = probe.one('.card');
    const img = probe.one('.card img');
    const [title, detail] = [probe.one('h3'), probe.one('p')];
    const outer = used(card);
    const inner = used(img);
    const pad = img.y - card.y;
    const corner = (pad + cut(inner) - cut(outer)) * Math.SQRT2;
    const past = pad > outer && outer > 0;
    return {
      outer, inner, pad, corner, past,
      w: img.width, h: img.height, text: title.x - card.x, title: title.y - card.y, detail: detail.y - card.y,
      // Until the picture has a radius of its own there is no centre, and the padding is measured where it will be.
      centre: inner || past ? pad + inner : 56,
      even: Math.abs(corner - pad) < 0.05,
      cornerHue: Math.abs(corner - pad) < 0.05 ? 'green' : 'wrong',
    };
  },

  draw(s, v, raw) {
    const { outer, inner, pad, centre } = v;
    // While the two gaps agree they read the same whole number as the code; a tenth only matters when they do not.
    const across = Math.abs(corner(v) - pad) < 0.05 ? Math.round(pad) : +corner(v).toFixed(1);

    // The card as a visitor sees it.
    s.view({ zoom: NEAR, origin: [0, MARGIN * NEAR] }, () => s.subject(() => {
      s.surface(0, 0, W, H, { radius: outer, name: 'card' });
      s.photo(pad, pad, v.w, v.h, { radius: inner });
      s.words(v.text, v.title, 'Fern Ridge', { weight: 600 });
      s.words(v.text, v.detail, '2 nights, $310', { hue: 'quiet' });
    }));
    const finder = [W * NEAR + MARGIN * NEAR - FINDER[0] * NEAR, 0, FINDER[0] * NEAR, FINDER[1] * NEAR];

    // Its corner. `u` runs inwards from the right edge.
    s.surface(...PANE, { radius: 14, fill: COLORS.pane, edge: COLORS.rule, name: 'detail' });
    const x = (u) => W - u;
    s.view({ zoom: FAR, origin: [DETAIL[0] + DETAIL[2] - (W + MARGIN) * FAR, MARGIN * FAR], clip: DETAIL }, () => {
      const card = [0, 0, W, H, outer];
      const image = [pad, pad, v.w, v.h, inner];
      s.surface(0, 0, W, H, { radius: outer, name: 'card corner' });
      s.photo(pad, pad, v.w, v.h, { radius: inner, name: 'picture corner' });
      // Once there is something to read on it, the photograph steps back.
      s.surface(pad, pad, v.w, v.h, { radius: inner, fill: COLORS.page, id: 'gap', alpha: 0.68, name: 'shade' });
      s.between(card, image, { hue: 'green', id: 'gap' });
      // The picture's box with the corner an even gap would give it; what it does not fill is the excess.
      s.between([pad, pad, v.w, v.h, Math.max(0, outer - pad)], image, { hue: 'wrong', amount: 2.2 * COLORS.tint, id: 'excess', alpha: (corner(v) - pad) / 4 });

      s.dimension([x(centre), 0], [x(centre), pad], { hue: 'green', id: 'edge', name: 'edge gap' });
      s.value(x(centre), pad / 2, Math.round(pad), { hue: 'green', align: 'end', dx: -16, id: 'edge' });

      const [near, far] = [cut(outer), pad + cut(inner)];
      s.dimension([x(near), near], [x(far), far], { hue: v.cornerHue, id: 'corner', name: 'corner gap' });
      // The figure stands outside the card, on a leader that carries the line on.
      s.dimension([x(near), near], [x(near - 6.2), near - 6.2], { hue: v.cornerHue, ticks: [0, 0], stroke: 2, id: 'corner', name: 'leader' });
      s.value(x(near - 6.2), near - 6.2, across, { hue: v.cornerHue, align: 'start', dx: -9, dy: -24, id: 'corner' });

      // Two pairs of compasses, one per corner: a centre, a radius with its length, and the arc they draw.
      s.arc(x(outer), outer, outer, -90, 0, { hue: 'violet', id: 'card-turn' });
      // The figure sits in a break in the line, left of wherever the picture's arc crosses it.
      s.dimension([x(outer), outer], [x(31.8), outer], { hue: 'violet', ticks: [0, 0], id: 'card-turn', name: 'card radius' });
      s.dimension([x(24.2), outer], [x(0), outer], { hue: 'violet', ticks: [0, 0], id: 'card-turn', name: 'card radius' });
      s.value(x(28), outer, Math.round(outer), { hue: 'violet', broken: true, id: 'card-turn' });
      s.centre(x(outer), outer, { hue: 'violet', id: 'card-turn' });
      s.arc(x(pad + inner), pad + inner, inner, -90, 0, { hue: 'violet', id: 'picture-turn' });
      s.dimension([x(pad + inner), pad + inner], [x(pad + inner), pad], { hue: 'violet', ticks: [0, 0], id: 'picture-turn', name: 'picture radius', alpha: inner / 4 });
      s.value(x(pad + inner), pad + inner / 2, Math.round(inner), { hue: 'violet', align: 'end', dx: -16, id: 'picture-turn', alpha: inner - 6 });
      s.centre(x(pad + inner), pad + inner, { hue: 'violet', id: 'picture-turn', alpha: 1 - v.past });
    });
    s.rule([DETAIL[0], DETAIL[3]], [DETAIL[0] + DETAIL[2], DETAIL[3]]);
    s.finder(finder, DETAIL);

    // The readout and the caption, side by side under the pictures.
    s.rule([0, DETAIL[3]], [405, DETAIL[3]]);
    s.row(0, DETAIL[3], 'Edge gap', s.p('gap') > 0.5 ? `${Math.round(pad)}px` : '–', { hue: s.p('gap') > 0.5 ? 'green' : 'faint' });
    s.rule([0, DETAIL[3] + 67], [405, DETAIL[3] + 67]);
    s.row(0, DETAIL[3] + 67, 'Corner gap', s.p('measured') > 0.5 ? `${across}px` : '–', { hue: s.p('measured') > 0.5 ? v.cornerHue : 'faint', tick: s.p('verdict') * (4 * v.even - 3) });

    const [left, top] = [DETAIL[0] + 26, DETAIL[3] + 21];
    s.say(left, top, ['Top right corner, 4×'], { hue: 'quiet', id: 'title' });
    s.say(left, top, [`The corner gap is ${px(Math.abs(corner(v) - pad))}`, `${raw.corner < raw.pad ? 'narrower' : 'wider'} than the edge gap`], { id: 'excess' });
    s.say(left, top, ["The card's corner turns", 'about this point'], { id: 'card-why' });
    s.say(left, top, ["The picture's corner turns", 'about a different point'], { id: 'why' });
    s.say(left, top, [
      [{ mono: 1, t: Math.round(outer), hue: 'violet' }, { mono: 1, t: ' − ', hue: 'quiet' }, { mono: 1, t: Math.round(raw.pad), hue: 'green' }, { mono: 1, t: raw.past ? ' → ' : ' = ', hue: 'quiet' }, { mono: 1, t: Math.round(raw.inner), hue: 'violet' }],
      raw.past ? 'A radius stops at zero' : 'One shared center',
    ], { id: 'sum' });
  },

  timeline: [
    hold(1.2),
    clear('.card {\n  \n}\n.card img {\n  \n}'),
    show('title'),
    tab('--r: 40px;\n  --p: 16px;'),
    hold(0.25),
    tab('\n  padding: var(--p);', { typed: 5 }),
    show('gap', 'edge'),
    hold(0.4),
    tab('\n  border-radius: var(--r);', { typed: 5 }),
    hold(0.45),
    after('.card img {\n  '),
    hold(0.2),
    type('border-radius: var(--r);'),
    hold(0.4),
    show('corner', 'measured'),
    hide('title'),
    hold(0.5),
    show('excess'),
    hold(2),
    // One thing at a time: the measurements step back while the two corners are drawn, first one, then the other.
    hide('excess', 'edge', 'corner'),
    hold(0.2),
    show('card-turn', 'card-why'),
    hold(1.7),
    hide('card-why'),
    hold(0.2),
    show('picture-turn', 'why'),
    hold(1.9),
    select('var(--r)', { nth: 1 }),
    type('calc(var(--r) - var(--p))'),
    hide('why'),
    hold(0.25),
    show('sum'),
    hold(1.2),
    show('edge', 'corner'),
    hold(0.5),
    show('verdict'),
    hold(1.1),
    scrub('16px', { to: [8, 32, 44, 16], seconds: [0.8, 1.5, 0.8, 1.2], pause: 0.75, hue: 'green', range: [0, 48], marks: [{ at: 40, hue: 'violet' }] }),
    hold(0.6),
    show('support'),
    hold(1.7),
  ],

  lesson: {
    date: '2026-12-25',
    summary: 'The same border-radius on a card and its image leaves an uneven gap at the corner. Subtract the padding and it lines up.',
    body: [
      'Give a card and the image inside it the same border-radius and the corner looks a bit off. It is. With a 40px radius and 16px of padding, the gap along the edges is 16px and the gap across the corner is 22.6px, because the two corners turn around different points.',
      'Take the padding away from the outer radius and both corners share one center: 40px minus 16px is 24px. Put the two numbers in custom properties and calc() keeps it right when either of them changes.',
      'It stops working when the padding is larger than the radius. A radius cannot go below zero, so the image gets square corners. Drag the padding past 40 to see it.',
    ],
    hint: 'Drag a slider, or edit the code.',
    crops: [[0, 0, 984, DETAIL[3]]],
    files: { 'before.css': `.card {
  --r: 40px;
  --p: 16px;
  padding: var(--p);
  border-radius: var(--r);
}
.card img {
  border-radius: var(--r);
}` },
    live: {
      at: [0, MARGIN * NEAR], zoom: NEAR, box: [0, 0, DETAIL[0], DETAIL[3]], photos: ['ridge'],
      skin: `.card { background: ${COLORS.surface} } .card img { object-fit: cover } h3, p { font: 500 ${32 / NEAR}px/21px Inter; white-space: nowrap; color: ${COLORS.quiet} } h3 { font-weight: 600; color: ${COLORS.ink} }`,
    },
    controls: [
      { label: 'Padding', find: /(--p:\s*)([\d.]+)(px)/, min: 0, max: 48, step: 1, hue: 'green' },
      { label: 'Radius', find: /(--r:\s*)([\d.]+)(px)/, min: 0, max: 56, step: 1, hue: 'violet' },
    ],
    notes: (raw) => ['gap', 'edge', 'corner', 'measured', ...(Math.abs(raw.inner - Math.max(0, raw.outer - raw.pad)) < 0.05 ? ['card-turn', 'picture-turn', 'sum', 'verdict'] : raw.even ? ['verdict'] : ['excess'])],
  },

  async claims({ claim, lab }) {
    /**
     * The gap along the 45° line, found by asking Chrome which element is under each point. Chrome answers to the
     * nearest half pixel, so the card is laid out 8 times as large and the answers are divided by 8.
     */
    const gap = async (padding, image) => {
      const K = 8;
      const probe = await lab(`.card { --r: ${40 * K}px; --p: ${padding * K}px; border-radius: var(--r); padding: var(--p) } .card img { border-radius: ${image} }`,
        { base: `${this.scaffold().base} .card { width: ${W * K}px; height: ${H * K}px }`, width: W * K, height: H * K });
      const reach = (inside) => {
        let [out, into] = [0, 90 * K];
        for (let i = 0; i < 24; i++) {
          const middle = (out + into) / 2;
          if (inside(probe.doc.elementFromPoint(W * K - middle, middle))) into = middle;
          else out = middle;
        }
        return into / K;
      };
      const card = reach((e) => e?.closest('.card'));
      const img = reach((e) => e?.tagName === 'IMG');
      const { width, height, px: read } = probe.one('img');
      const radius = read('border-top-left-radius') / K;
      probe.remove();
      return { corner: (img - card) * Math.SQRT2, radius, fits: 2 * radius * K <= Math.min(width, height), centre: padding + radius };
    };
    const fixed = 'calc(var(--r) - var(--p))';
    const naive = await gap(16, 'var(--r)');
    claim('same radius on both: the corner gap is 22.6px while the edge is 16px', naive.corner, 22.6);
    claim('that is 6.6px wider', naive.corner - 16, 6.6);
    claim('and Chrome has not shrunk the 40px corner to fit', naive.fits, true);
    claim('with the same radius the picture turns about a point 56px in, the card about 40px in', naive.centre, 56);
    for (const p of [8, 16, 32]) {
      const { corner, centre } = await gap(p, fixed);
      claim(`calc(): the corner gap equals ${p}px padding`, corner, p);
      claim(`calc(): both corners turn about the same point at ${p}px`, centre, 40);
    }
    claim('40px - 16px gives a 24px inner radius', (await gap(16, fixed)).radius, 24);
    const past = await gap(44, fixed);
    claim('calc() that goes negative computes to 0px', past.radius, 0);
    claim('and there the corner gap is no longer the padding: 45.7px against 44px', past.corner, 45.7, 0.1);
  },
};

/** The gap across the corner as drawn, so that it agrees with the picture while a spring settles. */
function corner({ outer, inner, pad }) {
  return (pad + cut(inner) - cut(outer)) * Math.SQRT2;
}
