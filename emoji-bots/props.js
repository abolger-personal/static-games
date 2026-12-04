// Things for the owl's world: clockwork trees, a robot cake, robot mice. Each stands on the ground
// at (0, 0). See metal.js for how sprites work.
import { el, mix, metal, halo, lamp, gear, windUpKey, shadow } from './metal.js';

// A bundle of copper wires twisted round a middle line. middle(t), for t from 0 to 1, gives
// [x, y, sideways x, sideways y, how far the wires swing out]. Each wire is drawn as a dark edge,
// the copper, and a broken white glint, so the wires seem to pass over and under each other.
const twisted = (middle, strands, twists, thick, c) => {
  const wires = [];
  for (let k = 0; k < strands; k++) {
    let d = '';
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const [x, y, sideX, sideY, reach] = middle(t);
      const out = reach * Math.sin(2 * Math.PI * (twists * t + k / strands));
      d += `${i ? 'L' : 'M'}${(x + sideX * out).toFixed(1)} ${(y + sideY * out).toFixed(1)}`;
    }
    const line = { d, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
    wires.push(
      el('path', { ...line, stroke: c.dark, 'stroke-width': thick + 2 }),
      el('path', { ...line, stroke: c.copper, 'stroke-width': thick }),
      el('path', { ...line, stroke: '#ffe2c4', 'stroke-width': thick * 0.45, opacity: 0.55, transform: `translate(${-thick * 0.15} ${-thick * 0.15})` }), // polished: a pale band along the lit side
      el('path', { ...line, stroke: '#fff', 'stroke-width': thick * 0.3, opacity: 0.75, 'stroke-dasharray': `${thick * 1.5} ${thick * 2.5}`, transform: `translate(${-thick * 0.2} ${-thick * 0.2})` }));
  }
  return wires;
};
// One branch: a twisted pair that curves up and out of the trunk and thins to a point, with a
// single-wire twig part way along. A gear leaf turns at each tip; the first `bulbs` branches are lit.
// The middle line of a branch: a curve from the trunk at height `from`, bent towards `bend`, to `end`.
const curve = (from, [bendX, bendY], [endX, endY], thick) => (t) => {
  const u = 1 - t;
  const [dx, dy] = [2 * u * bendX + 2 * t * (endX - bendX), 2 * u * (bendY - from) + 2 * t * (endY - bendY)];
  const size = Math.hypot(dx, dy) || 1;
  return [2 * u * t * bendX + t * t * endX, u * u * from + 2 * u * t * bendY + t * t * endY, -dy / size, dx / size, thick * (1 - t)];
};
const treeBranch = (j, s, c, seconds, thick) => {
  const angle = ((s.branches > 1 ? mix(-s.spread, s.spread, j / (s.branches - 1)) : 0) * Math.PI) / 180;
  const from = -s.trunkHeight * mix(0.55, 1, (j * 0.618) % 1);
  const long = s.branchLength * (0.75 + 0.25 * ((j * 0.37) % 1));
  const [endX, endY] = [long * Math.sin(angle), from - long * Math.cos(angle)];
  const along = curve(from, [long * 0.15 * Math.sin(angle), from - long * (0.1 + 0.55 * s.curl)], [endX, endY], thick);
  const [twigX, twigY] = along(0.55);
  const [tipX, tipY] = [twigX + (j % 2 ? 1 : -1) * long * 0.3, twigY - long * 0.25];
  const twig = (t) => [mix(twigX, tipX, t), mix(twigY, tipY, t) - Math.sin(t * Math.PI) * long * 0.08, 0, 0, 0];
  const turn = (j % 2 ? -1 : 1) * seconds * 30;
  return {
    wires: [twisted(along, 2, s.twists * 0.6, thick, c), twisted(twig, 1, 0, thick * 0.8, c)],
    leaves: [
      gear({ x: tipX, y: tipY, r: s.leafSize * 0.7, teeth: s.gearTeeth, turned: -turn, color: c.leaf }, c),
      gear({ x: endX, y: endY, r: s.leafSize, teeth: s.gearTeeth, turned: turn + j * 20, color: c.leaf }, c),
      j < s.bulbs && lamp([endX, endY], s.leafSize * 0.25, s.glow, c, 'fruit'),
    ],
  };
};
// A tree of twisted copper wire: the wires splay out as roots, twist together up the trunk and
// part into branches, with a small green gear for every leaf. A forest is one base tree and its
// cousins: see vary() in metal.js.
export const tree = {
  SHAPE: {
    trunkHeight: [40, 95, 150], trunkWidth: [6, 14, 28], strands: [2, 4, 6, 1], twists: [1, 4, 9],
    wire: [0.08, 0.35, 0.5], // how thick each wire is, as a share of the trunk's width
    branches: [1, 5, 8, 1], branchLength: [20, 60, 90], spread: [10, 55, 85], curl: [0, 0.6, 1],
    leafSize: [4, 11, 40], gearTeeth: [6, 8, 14, 1], bulbs: [0, 2, 8, 1], lean: [-12, 0, 12], glow: [0, 0.9, 3],
  },
  POSE: { sway: [-1, 0, 1] },
  PAINTS: ['copper', 'leaf', 'fruit', 'dark'],
  VIEW: [-160, -310, 320, 325],
  build(s, c, pose, seconds) {
    const thick = Math.max(2, s.trunkWidth * s.wire);
    const roots = (t) => (t < 0.12 ? 1 + 1.8 * (1 - t / 0.12) ** 2 : 1);
    const trunk = (t) => [0, -s.trunkHeight * t, 1, 0, (s.trunkWidth / 2) * (1 - 0.4 * t) * roots(t)];
    const branches = Array.from({ length: s.branches }, (_, j) => treeBranch(j, s, c, seconds, thick * 0.7));
    return [
      shadow(2, s.trunkWidth * 1.8),
      el('g', { transform: `rotate(${s.lean + pose.sway * 4})` },
        branches.map((branch) => branch.wires),
        twisted(trunk, s.strands, s.twists, thick, c),
        branches.map((branch) => branch.leaves)),
    ];
  },
};

// The door of the mouse house, for the foot of a fat tree: a small round-topped brass door in a
// dark frame, with a lit window, a knob and a doorstep.
export const mouseDoor = (c) => [
  el('ellipse', { cx: 0, cy: 3, rx: 19, ry: 4.5, fill: c.steel, stroke: c.dark, 'stroke-width': 1 }),
  el('path', { d: 'M-14 3V-20A14 14 0 0 1 14 -20V3Z', fill: c.dark }),
  metal('path', { d: 'M-11 3V-20A11 11 0 0 1 11 -20V3Z' }, c.brass, c),
  lamp([0, -21], 4.5, 0.8, c, 'fruit'),
  el('circle', { cx: 0, cy: -21, r: 4.5, fill: 'none', stroke: c.dark, 'stroke-width': 1 }),
  el('circle', { cx: 6, cy: -7, r: 1.8, fill: c.dark }),
];

// A cake that is a stack of gears lying flat, each smaller than the one below, all turning on one
// brass axle that ends in a candle. Icing covers the top of every gear and drips down its teeth.
// It is eaten from the top: a wedge goes from the top gear and grows until that gear is gone, then
// the next gear down starts. The gears below stay whole, and the axle is left standing on the plate.
const FLAT = 0.28; // how squashed a flat-lying gear looks, seen from a little above
const LIGHT = 2; // where the light comes from, in radians round the gear: front left
const spot = (x, y) => `${x.toFixed(1)} ${y.toFixed(1)}`;
// The side of a gear is one flat wall per edge, from one corner to the next. Each is lit by which
// way it faces (`bright`, -1 to 1), so a white glint runs from tooth to tooth as the gear turns.
// `drip` is how far the icing runs down it.
const cakeWall = (s, c, [x1, y1], [x2, y2], [bright, drip]) => {
  const shape = (tall) => `M${spot(x1, y1)}L${spot(x2, y2)}L${spot(x2, y2 + tall)}L${spot(x1, y1 + tall)}Z`;
  return { depth: y1 + y2, nodes: [
    el('path', { d: shape(s.tierHeight), fill: c.steel, stroke: c.dark, 'stroke-width': 0.6, 'stroke-linejoin': 'round' }),
    el('path', { d: shape(s.tierHeight), fill: bright > 0.93 ? '#fff' : '#000', opacity: bright > 0.93 ? (bright - 0.93) * 10 : Math.min(0.55, (1 - bright) * 0.3) }),
    drip > 0 && el('path', { d: shape(Math.min(s.tierHeight, drip)), fill: c.icing, stroke: c.dark, 'stroke-width': 0.4 }),
  ] };
};
/** Where corner number `n` of a gear is: two corners on the tip of each tooth, two in the gap after it.
 * @returns {(n: number) => [number, number]} */
const cakeCorner = (s, wide, top, turned) => (n) => {
  const angle = turned + (n / (s.teeth * 4)) * 2 * Math.PI;
  const reach = wide * (n % 4 < 2 ? 1 : 1 - s.toothDepth);
  return [reach * Math.cos(angle), top + reach * Math.sin(angle) * FLAT];
};
// `missing` is how much of this gear has been eaten, 0 to 1.
const cakeGear = (i, s, c, seconds, missing) => {
  const top = -4 - (i + 1) * s.tierHeight;
  const turned = seconds * s.spinSpeed * 0.6 * (1 + 0.25 * i); // smaller gears turn a little faster
  const count = s.teeth * 4;
  const left = Math.ceil(count * (1 - missing)); // edges still there
  const corner = cakeCorner(s, s.cakeWidth * s.shrink ** i, top, turned);
  const sides = [];
  for (let n = 0; n < left; n++) {
    const middle = turned + ((n + 0.5) / count) * 2 * Math.PI;
    if (Math.sin(middle) < -0.15) continue; // round the back, out of sight
    sides.push(cakeWall(s, c, corner(n), corner(n + 1), [Math.cos(middle + ([0, 1, 0, -1][n % 4] * Math.PI) / 2 - LIGHT), n % 4 ? 0 : s.icing * (n % 8 ? 1 : 0.6)]));
  }
  const rim = Array.from({ length: left + 1 }, (_, n) => spot(...corner(n)));
  // the two cut sides of the wedge, in shadow, and the top runs in to the axle
  const cut = missing > 0 ? [0, left].map((n) => cakeWall(s, c, corner(n), [0, top], [-0.5, 0])) : [];
  if (missing > 0) rim.push(spot(0, top));
  const walls = [...sides, ...cut].sort((far, near) => far.depth - near.depth); // far walls are drawn first
  return [walls.map((one) => one.nodes), metal('path', { d: `M${rim.join('L')}Z` }, c.icing, c)];
};
// The candle's flame when it is lit for a party: tall, bright and never still. `y` is the wick.
const cakeFlame = (y, big, c, seconds) => {
  const tall = 170 * big * (0.85 + 0.1 * Math.sin(seconds * 17) + 0.05 * Math.sin(seconds * 31));
  const drop = (h, w) => `M0 ${y - h}C${w} ${y - h * 0.45} ${w} ${y} 0 ${y}C${-w} ${y} ${-w} ${y - h * 0.45} 0 ${y - h}Z`;
  return el('g', { transform: `rotate(${4 * Math.sin(seconds * 11)} 0 ${y})` },
    halo(0, y - tall * 0.4, tall * 1.3, 0.9, 'fruit'),
    el('path', { d: drop(tall, tall * 0.3), fill: c.copper, stroke: c.dark, 'stroke-width': 1.5 }),
    el('path', { d: drop(tall * 0.75, tall * 0.21), fill: c.fruit }),
    el('path', { d: drop(tall * 0.4, tall * 0.11), fill: '#fff' }));
};
export const cake = {
  SHAPE: {
    cakeWidth: [30, 60, 90], tierHeight: [8, 18, 40], tiers: [1, 4, 7, 1], shrink: [0.5, 0.78, 0.95],
    teeth: [6, 12, 20, 1], toothDepth: [0.05, 0.16, 0.3], icing: [0, 7, 22], spinSpeed: [0, 1, 3],
    candle: [5, 24, 40], glow: [0, 1, 1],
  },
  POSE: { eaten: [0, 0, 1], flame: [0, 0, 1] }, // eaten: 0 is a whole cake, 1 is all gone. flame: the candle lit for a party
  PAINTS: ['steel', 'brass', 'icing', 'glow', 'dark'],
  VIEW: [-130, -335, 260, 355],
  build(s, c, pose, seconds) {
    const gearsLeft = s.tiers * (1 - pose.eaten); // 2.25 means two whole gears and a quarter of the third
    const whole = Math.floor(gearsLeft);
    const height = Math.ceil(gearsLeft) * s.tierHeight;
    const candleTop = -4 - s.tiers * s.tierHeight - s.candle; // the candle stays where it was
    const gears = [];
    for (let i = 0; i < gearsLeft; i++) gears.push(cakeGear(i, s, c, seconds, i < whole ? 0 : 1 - (gearsLeft - whole)));
    return [
      shadow(4, s.cakeWidth * 1.2),
      metal('ellipse', { rx: s.cakeWidth * 1.25, ry: s.cakeWidth * 1.25 * FLAT }, c.brass, c),
      gearsLeft > 0 ? gears : [-0.5, 0.25, 0.6].map((x, i) => gear({ x: x * s.cakeWidth, y: -3 - (i % 2) * 3, r: 5, teeth: 6, turned: i * 40 }, c)), // crumbs
      gearsLeft > 0 && metal('ellipse', { cy: -4 - height, rx: 8, ry: 8 * FLAT }, c.brass, c),
      metal('rect', { x: -3, y: candleTop, width: 6, height: -candleTop - (gearsLeft > 0 ? 4 + height : 0) }, c.brass, c),
      lamp([0, candleTop - 5], 4 * (0.85 + 0.15 * Math.sin(seconds * 9)), s.glow, c),
      pose.flame > 0 && cakeFlame(candleTop - 5, pose.flame, c, seconds),
    ];
  },
};

// A wind-up mouse, seen from the side, nose to the right; flip -1 turns it round. It is a small
// delicate thing: fine outlines, a shell of thin plates, wire legs and whiskers, lacy ears and a
// little window onto its gears. It never moves smoothly. Its nose, ears, whiskers, head, tail and
// key all move in sudden small jumps.
const jitter = (n) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
};
// A twitch: mostly 0, now and then a sudden jump to somewhere from -1 to 1, held for a moment.
// `part` keeps the nose from twitching in step with the ears.
const twitch = (seconds, part, s) => {
  const beat = Math.floor(seconds * 7) + part * 31;
  return Math.abs(jitter(beat * 1.7)) < 0.5 * s.twitchiness ? jitter(beat) : 0;
};
const FINE = { 'stroke-width': 0.8 };
const fineWire = (d, wide, color, c) =>
  [[c.dark, wide + 0.9], [color, wide]].map(([stroke, width]) => el('path', { d, fill: 'none', stroke, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
const bead = (x, y, r, c) => el('circle', { cx: x, cy: y, r, fill: c.brass, stroke: c.dark, 'stroke-width': 0.4 });
// A shared part drawn small keeps its heavy outline, so draw it big and shrink the whole thing.
const tiny = (x, y, parts) => el('g', { transform: `translate(${x} ${y}) scale(0.4)` }, parts);

// One wire leg: hip, a knee that bends backwards, and a paw. `stride` is 0 to 1 through a step.
const mouseLeg = (x, hip, stride, s, c) => {
  const turn = stride * 2 * Math.PI;
  const [pawX, pawY] = [x + Math.cos(turn) * s.bodyLength * 0.07, -Math.max(0, Math.sin(turn)) * s.legLength * 0.4];
  const knee = `${(x + pawX) / 2 - s.legLength * 0.35} ${(hip + pawY) / 2}`;
  return [
    fineWire(`M${x} ${hip}L${knee}L${pawX} ${pawY - 1}`, 0.8, c.steel, c),
    bead(...knee.split(' '), 0.9, c),
    el('ellipse', { cx: pawX + 1, cy: pawY - 0.8, rx: 2.2, ry: 1, fill: c.brass, stroke: c.dark, 'stroke-width': 0.4 }),
  ];
};
const mouseEar = (x, y, r, squeeze, c) => [
  metal('ellipse', { cx: x, cy: y, rx: r * squeeze, ry: r, ...FINE }, c.brass, c),
  el('ellipse', { cx: x, cy: y, rx: r * squeeze * 0.72, ry: r * 0.72, fill: c.dark, opacity: 0.55 }),
  [0, 30, 60, 90, 120, 150].map((spoke) => el('line', { x1: x, y1: y - r * 0.72, x2: x, y2: y + r * 0.72, stroke: c.brass, 'stroke-width': 0.4, transform: `rotate(${spoke} ${x} ${y}) ` })),
  bead(x, y, r * 0.16, c),
];
const mouseHead = (s, c, pose, seconds, [neck, mid]) => {
  const tall = s.bodyHeight * 0.38;
  const tip = neck + s.bodyHeight * 0.95;
  const noseY = mid + tall * 0.25 + twitch(seconds, 1, s) * 0.9;
  const whiskers = Array.from({ length: s.whiskers }, (_, n) => {
    const angle = ((s.whiskers > 1 ? mix(-50, 40, n / (s.whiskers - 1)) : 0) + twitch(seconds, 2 + n, s) * 12) * Math.PI / 180;
    return el('line', { x1: tip - 4, y1: noseY, x2: tip - 4 + s.whiskerLength * Math.cos(angle) * 0.6, y2: noseY + s.whiskerLength * Math.sin(angle), stroke: c.dark, 'stroke-width': 0.4, 'stroke-linecap': 'round' });
  });
  const earY = mid - tall * 1.05;
  return el('g', { transform: `rotate(${-pose.sniff * 12 + twitch(seconds, 0, s) * 5} ${neck} ${mid})` },
    el('g', { opacity: 0.6 }, mouseEar(neck + 7, earY + 1, s.earSize * 0.9, 0.7, c)), // the far ear
    metal('path', { d: `M${neck - 3} ${mid - tall}Q${tip} ${mid - tall * 0.7} ${tip} ${noseY}Q${neck + tall} ${mid + tall * 1.1} ${neck - 3} ${mid + tall * 0.85}Z`, ...FINE }, c.steel, c),
    el('path', { d: `M${neck + tall * 0.9} ${mid - tall * 0.78}Q${neck + tall * 1.3} ${mid} ${neck + tall * 0.9} ${mid + tall * 0.75}`, fill: 'none', stroke: c.dark, 'stroke-width': 0.5 }),
    whiskers,
    bead(tip, noseY, s.bodyHeight * 0.07, c),
    el('circle', { cx: neck + tall * 1.45, cy: mid - tall * 0.15, r: s.eyeSize * 1.6, fill: c.dark, stroke: c.brass, 'stroke-width': 0.8 }),
    lamp([neck + tall * 1.45, mid - tall * 0.15], s.eyeSize, s.glow, c),
    mouseEar(neck + 2, earY, s.earSize, 0.75 + 0.25 * twitch(seconds, 9, s), c));
};
// A round window in the shell, with three tiny gears turning inside.
const mouseWindow = (s, c, seconds, mid) => {
  const [x, g] = [-s.bodyLength * 0.1, s.gearSize];
  const ticked = Math.floor(seconds * 8) * 9; // the gears tick round instead of gliding
  return g > 1 && [
    el('circle', { cx: x, cy: mid, r: g, fill: c.dark }),
    tiny(x - g * 0.25, mid + g * 0.2, gear({ r: g * 1.4, teeth: 8, turned: ticked }, c)),
    tiny(x + g * 0.42, mid - g * 0.35, gear({ r: g * 0.9, teeth: 6, turned: -ticked * 1.33 }, c)),
    tiny(x + g * 0.3, mid + g * 0.5, gear({ r: g * 0.6, teeth: 6, turned: ticked * 2, color: c.steel }, c)),
    el('circle', { cx: x, cy: mid, r: g, fill: 'none', stroke: c.brass, 'stroke-width': 1.2 }),
    el('circle', { cx: x, cy: mid, r: g + 0.9, fill: 'none', stroke: c.dark, 'stroke-width': 0.4 }),
  ];
};
// The shell: a thin steel body with a seam and two rivets for each plate, and the window.
const mouseShell = (s, c, seconds, mid) => {
  const [long, tall] = [s.bodyLength, s.bodyHeight];
  const seams = Array.from({ length: s.plates - 1 }, (_, n) => {
    const x = mix(-long * 0.32, long * 0.28, (n + 0.5) / Math.max(1, s.plates - 1));
    const half = (tall / 2) * Math.sqrt(1 - (x / (long / 2)) ** 2);
    return [
      el('path', { d: `M${x} ${mid - half}Q${x + tall * 0.22} ${mid} ${x} ${mid + half}`, fill: 'none', stroke: c.dark, 'stroke-width': 0.6 }),
      bead(x + 2.2, mid - half * 0.72, 0.7, c),
      bead(x + 2.6, mid + half * 0.6, 0.7, c),
    ];
  });
  return [metal('ellipse', { cy: mid, rx: long / 2, ry: tall / 2, ...FINE }, c.steel, c), seams, mouseWindow(s, c, seconds, mid)];
};
// The tail is a chain of twelve short links, each turned a little from the one before. Three
// things steer it: wag lifts the whole tail from its root, curl rolls it up towards the tip (or
// the other way), and wave bends it into an S. Twitches flick the far end.
const mouseTail = (s, c, pose, seconds, mid) => {
  const links = 12;
  let [x, y] = [-s.bodyLength * 0.48, mid + 1];
  const joints = [[x, y]];
  for (let i = 1; i <= links; i++) {
    const along = i / links;
    const up = -25 + pose.wag * 35 + along * (70 + pose.curl * 230) + pose.wave * 45 * Math.sin(along * 2 * Math.PI) + twitch(seconds, 20, s) * 25 * along;
    x -= (s.tailLength / links) * Math.cos((up * Math.PI) / 180);
    y -= (s.tailLength / links) * Math.sin((up * Math.PI) / 180);
    joints.push([x, y]);
  }
  return [
    fineWire(`M${joints.map(([jx, jy]) => spot(jx, jy)).join('L')}`, 0.9, c.copper, c),
    joints.filter((_, i) => i && i % 3 === 0).map(([jx, jy], n) => bead(jx, jy, n === 3 ? 1.4 : 0.9, c)),
  ];
};
export const mouse = {
  SHAPE: {
    bodyLength: [30, 65, 90], bodyHeight: [14, 40, 40], plates: [1, 8, 8, 1], earSize: [4, 12, 18], eyeSize: [1, 4, 5],
    whiskers: [0, 7, 8, 1], whiskerLength: [4, 26, 26], tailLength: [10, 47, 80], legLength: [3, 5, 16],
    gearSize: [0, 11, 14], keySize: [0, 11, 14], twitchiness: [0, 0.74, 2], glow: [0, 0.22, 1],
  },
  POSE: {
    flip: [-1, 1, 1, 2],
    step: [0, 0, 1], // how far through a step its legs are
    sniff: [-1, 0, 1], // nose up
    wag: [-1, 0, 1], // tail up and down from its root
    curl: [-1, 0, 1], // tail rolled up, or bent back the other way
    wave: [-1, 0, 1], // tail bent into an S
  },
  PAINTS: ['steel', 'brass', 'copper', 'glow', 'dark'],
  VIEW: [-115, -100, 230, 115],
  build(s, c, pose, seconds) {
    const mid = -s.legLength - s.bodyHeight / 2 + 1; // height of the middle of the body
    const hip = mid + s.bodyHeight * 0.35;
    const legs = (far) => [[-0.26, 0], [0.2, 0.5]].map(([x, late]) => mouseLeg((x + (far ? 0.05 : 0)) * s.bodyLength, hip, pose.step + late + (far ? 0.5 : 0), s, c));
    return [
      shadow(1, s.bodyLength * 0.55),
      el('g', { transform: `scale(${pose.flip} 1)` },
        el('g', { opacity: 0.55 }, legs(true)),
        mouseTail(s, c, pose, seconds, mid),
        s.keySize > 1 && tiny(-s.bodyLength * 0.22, mid - s.bodyHeight * 0.5 - s.keySize * 0.45, windUpKey(0, 0, s.keySize * 2.2, Math.floor(seconds * 8) * 0.5, c)),
        mouseShell(s, c, seconds, mid),
        mouseHead(s, c, pose, seconds, [s.bodyLength * 0.3, mid - s.bodyHeight * 0.05]),
        legs(false)),
    ];
  },
};
