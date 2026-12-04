// The clockwork look that every sprite shares: polished metal, glow, gears, wind-up keys.
// A sprite is a table of numbers (its SHAPE and POSE), the PAINTS it uses from COLORS, plus build(), which turns those numbers into
// picture parts. show() puts any number of built sprites into one picture. Everything is made node
// by node, never from HTML text.

export const COLORS = { steel: '#9aa7b4', brass: '#d4a13a', glow: '#35e0ff', fruit: '#fff76b', dark: '#2b3440', copper: '#c8713a', leaf: '#4fae7a', icing: '#ff7eb6' };
// Tables are name: [smallest, starting value, biggest, step]. No step means a smooth slider.
export const starting = (table) => Object.fromEntries(Object.entries(table).map(([name, range]) => [name, range[1]]));

const NS = 'http://www.w3.org/2000/svg';
export const el = (tag, attrs = {}, ...kids) => {
  const node = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  node.append(...kids.flat(Infinity).filter(Boolean));
  return node;
};
export const mix = (from, to, amount) => from + (to - from) * amount;

// A polished metal part, in three coats: its color, then a mirror reflection with hard edges like
// a polished spoon (a white band of sky, a dark horizon, a bright stripe of light bouncing up from
// the ground), then one crisp white glint.
export const metal = (tag, attrs, color, c) => [
  el(tag, { fill: color, stroke: c.dark, 'stroke-width': 2, 'stroke-linejoin': 'round', ...attrs }), // attrs may ask for a finer outline
  el(tag, { ...attrs, fill: 'url(#metal-chrome)' }),
  el(tag, { ...attrs, fill: 'url(#metal-spark)' }),
];
// Light spilling from a glowing part onto whatever is around it. `light` names the color: 'glow'
// for robot lights, 'fruit' for the lamps that grow on trees.
export const halo = (x, y, r, strength, light = 'glow') => el('circle', { cx: x, cy: y, r, fill: `url(#metal-halo-${light})`, opacity: strength });
// A little lamp: its spilled light, the lamp, and a white-hot middle. Up to strength 1 the light
// gets brighter; past 1 it spreads wider.
export const lamp = ([x, y], r, strength, c, light = 'glow') => [
  halo(x, y, r * 3 * Math.max(1, strength), Math.min(1, strength), light),
  el('circle', { cx: x, cy: y, r, fill: c[light] }),
  el('circle', { cx: x, cy: y, r: r * 0.4, fill: '#fff' }),
];

const gearPath = (r, teeth) => {
  const points = [];
  for (let i = 0; i < teeth * 4; i++) {
    const angle = (i / (teeth * 4)) * 2 * Math.PI;
    const reach = i % 4 < 2 ? r : r * 0.78;
    points.push(`${(reach * Math.cos(angle)).toFixed(1)},${(reach * Math.sin(angle)).toFixed(1)}`);
  }
  return `M${points.join('L')}Z`;
};
/** A gear, turned by `turned` degrees. It is brass, at (0, 0), unless told otherwise.
 * @param {{ x?: number, y?: number, r: number, teeth: number, turned?: number, color?: string }} gear
 * @param {Record<string, string>} c */
export const gear = ({ x = 0, y = 0, r, teeth, turned = 0, color }, c) =>
  el('g', { transform: `translate(${x} ${y}) rotate(${turned})` },
    metal('path', { d: gearPath(r, teeth) }, color ?? c.brass, c),
    el('circle', { r: r * 0.55, fill: 'none', stroke: c.dark, 'stroke-width': 1, opacity: 0.5 }),
    el('circle', { r: r * 0.25, fill: c.dark }));

// A wind-up key seen from behind: its two paddles narrow and widen as it turns.
export const windUpKey = (x, y, size, turned, c) => {
  const wide = Math.cos(turned) * size;
  return [
    el('rect', { x: x - 3, y: y - 3, width: 6, height: 6, fill: c.dark }),
    metal('ellipse', { cx: x - wide * 0.55, cy: y, rx: Math.abs(wide) * 0.5, ry: size * 0.6 }, c.brass, c),
    metal('ellipse', { cx: x + wide * 0.55, cy: y, rx: Math.abs(wide) * 0.5, ry: size * 0.6 }, c.brass, c),
  ];
};
export const shadow = (y, wide) => el('ellipse', { cy: y, rx: wide, ry: Math.max(3, wide * 0.14), fill: '#000', opacity: 0.18 });

// A gradient's colors: each stop is [how far along, color, how solid].
const stops = (list) => list.map(([offset, color, solid]) => el('stop', { offset, 'stop-color': color, 'stop-opacity': solid }));
const CHROME = [[0, '#fff', 0.9], [0.17, '#fff', 0.9], [0.2, '#fff', 0.25], [0.47, '#fff', 0], [0.5, '#000', 0.6], [0.6, '#000', 0.2],
  [0.77, '#fff', 0.1], [0.8, '#fff', 0.6], [0.86, '#fff', 0.6], [0.89, '#fff', 0.1], [1, '#000', 0.4]];
// The reflections shimmer slowly, and slide when `turn` (-1 to 1) changes.
export const look = (c, seconds, turn) =>
  el('defs', {},
    el('linearGradient', { id: 'metal-chrome', x1: 0, y1: 0, x2: 0.25, y2: 1, gradientTransform: `rotate(${turn * 25 + 7 * Math.sin(seconds * 1.5)} 0.5 0.5)` }, stops(CHROME)),
    el('radialGradient', { id: 'metal-spark', cx: 0.3, cy: 0.2, r: 0.2 }, stops([[0, '#fff', 1], [0.6, '#fff', 1], [0.72, '#fff', 0]])),
    el('radialGradient', { id: 'metal-shade', cx: 0.35, cy: 0.3, r: 0.75 }, stops([[0, '#fff', 0.55], [0.5, '#fff', 0], [1, '#000', 0.4]])),
    ['glow', 'fruit'].map((light) => el('radialGradient', { id: `metal-halo-${light}` }, stops([[0, c[light], 0.8], [1, c[light], 0]]))));

// Put built sprites into the picture. `view` is [left, top, width, height]; `shine` is look().
export function show(svg, view, shine, parts) {
  svg.setAttribute('viewBox', view.join(' '));
  svg.replaceChildren(shine, el('g', {}, parts));
}

// Random numbers that replay from their seed, so a forest looks the same every time it is drawn.
export const rng = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
// A cousin of `shape`: every number nudged by up to `variety` (0 to 1) of half its range.
export const vary = (table, shape, variety, random) =>
  Object.fromEntries(Object.entries(table).map(([name, [min, , max, step]]) => {
    const nudged = Math.min(max, Math.max(min, shape[name] + (random() * 2 - 1) * variety * (max - min) / 2));
    return [name, step ? min + Math.round((nudged - min) / step) * step : nudged];
  }));
