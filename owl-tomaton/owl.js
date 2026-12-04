// The clockwork owl. See metal.js for how sprites work.
import { el, mix, metal, halo, lamp, gear, windUpKey, shadow } from './metal.js';

const SHAPE = {
  bodyWidth: [30, 44, 70], bodyHeight: [35, 74, 80], headSize: [25, 42, 60],
  eyeSize: [8, 20, 26], eyeGap: [0, 0, 20], pupilSize: [0.2, 0.5, 0.8],
  earHeight: [0, 27, 40], beakSize: [4, 20, 20],
  wingLength: [20, 100, 100], wingWidth: [8, 26, 30], feathers: [2, 7, 7, 1],
  gearSize: [8, 21, 34], gearTeeth: [6, 16, 16, 1], gearSpeed: [0, 1.93, 3],
  legLength: [0, 30, 30], footSize: [6, 10, 22], glow: [0, 1, 1],
};
const POSE = {
  facing: [-180, 0, 180], // degrees turned: 0 looks at you, 90 looks right, 180 shows its back
  wings: [0, 0, 1], // 0 folded, 1 spread
  leftWing: [0, 0, 1], // one wing out by itself; left is on your left when it faces you
  rightWing: [0, 0, 1],
  hop: [0, 0, 70], // how far off the ground
  tilt: [-15, 0, 15], // degrees of rocking, for the waddle
  step: [-1, 0, 1], // which foot is lifted
  blink: [0, 0, 1],
};

// side is -1 for the owl's left wing (on your left when it faces you) and 1 for the right.
const wing = (side, s, c, pose, narrow) => {
  const blades = [];
  for (let i = s.feathers - 1; i >= 0; i--) {
    const along = i / Math.max(1, s.feathers - 1); // 0 is the top feather
    const angle = mix(mix(72, 96, along), mix(-35, 60, along), Math.min(1, pose.wings + (side < 0 ? pose.leftWing : pose.rightWing)));
    const long = s.wingLength * (1 - 0.3 * along);
    const half = s.wingWidth / 2;
    const blade = { d: `M0 ${-half}H${long * 0.75}L${long} ${half}H0Z`, transform: `rotate(${angle})` };
    blades.push(metal('path', blade, i % 2 ? c.brass : c.steel, c));
  }
  return el('g', { transform: `translate(${side * s.bodyWidth * 0.85 * narrow} ${-s.bodyHeight * 0.4}) scale(${side} 1)` },
    blades,
    metal('circle', { r: s.wingWidth * 0.75 }, c.brass, c),
    lamp([0, 0], s.wingWidth * 0.25, s.glow * 0.6, c));
};

// `place` is the transform that puts the eye where it goes and squashes it as the head turns.
const eye = (place, s, c, blink) => {
  const r = s.eyeSize;
  return el('g', { transform: place },
    halo(0, 0, r * 1.6, s.glow * (1 - blink)),
    metal('circle', { r }, c.brass, c),
    el('circle', { r: r * 0.78, fill: c.dark }),
    el('g', { transform: `scale(1 ${1 - blink})` },
      el('circle', { r: r * 0.64, fill: c.glow }),
      el('circle', { r: r * 0.64, fill: 'url(#metal-shade)' }),
      el('circle', { r: r * s.pupilSize, fill: c.dark }),
      el('path', { d: `M${-r * 0.5} ${r * 0.1}A${r * 0.52} ${r * 0.52} 0 0 0 ${r * 0.1} ${r * 0.5}`, fill: 'none', stroke: '#fff', 'stroke-width': r * 0.07, 'stroke-linecap': 'round', opacity: 0.6 }),
      el('ellipse', { cx: -r * 0.22, cy: -r * 0.26, rx: r * 0.2, ry: r * 0.14, fill: '#fff', transform: `rotate(-35 ${-r * 0.22} ${-r * 0.26})` }),
      el('circle', { cx: r * 0.2, cy: r * 0.12, r: r * 0.07, fill: '#fff' })));
};

const leg = (side, s, c, lift) => {
  const x = side * s.bodyWidth * 0.4;
  const ground = s.bodyHeight + s.legLength - lift;
  return [
    el('line', { x1: x, y1: s.bodyHeight * 0.8, x2: x, y2: ground, stroke: c.dark, 'stroke-width': 7, 'stroke-linecap': 'round' }),
    el('line', { x1: x, y1: s.bodyHeight * 0.8, x2: x, y2: ground, stroke: c.steel, 'stroke-width': 3, 'stroke-linecap': 'round' }),
    metal('ellipse', { cx: x, cy: ground, rx: s.footSize, ry: s.footSize * 0.4 }, c.brass, c),
  ];
};

const face = (s, c, pose, turn, headY) => {
  const shift = turn * s.headSize * 0.35; // the face slides toward the way the owl looks
  const eyes = [-1, 1].map((side) =>
    eye(`translate(${shift + side * (s.eyeSize + s.eyeGap / 2)} ${headY}) scale(${1 - 0.4 * Math.max(0, side * turn)} 1)`, s, c, pose.blink));
  const beakY = headY + s.eyeSize * 0.7;
  const beak = `M${shift * 1.2 - s.beakSize / 2} ${beakY}h${s.beakSize}l${-s.beakSize / 2} ${s.beakSize * 1.3}Z`;
  // The face is cut off at the edge of the head. The cut-out is named after its own size, so two
  // owls of different sizes in one picture do not share one.
  const cut = `owl-head-${s.headSize}-${headY}`;
  return [
    el('clipPath', { id: cut }, el('circle', { cy: headY, r: s.headSize - 2 })),
    el('g', { 'clip-path': `url(#${cut})` }, eyes, metal('path', { d: beak }, c.brass, c)),
  ];
};

const belly = (s, c, turn, seconds) => {
  const g = s.gearSize;
  const spin = seconds * 60 * s.gearSpeed;
  const strips = [-1, 1].map((side) => {
    const x = side * s.bodyWidth * 0.62 + turn * s.bodyWidth * 0.25;
    const line = { x1: x, y1: -s.bodyHeight * 0.3, x2: x, y2: s.bodyHeight * 0.4, stroke: c.glow, 'stroke-linecap': 'round' };
    const coats = [[22, 0.12], [13, 0.3], [6, 1]].map(([wide, strength]) => el('line', { ...line, 'stroke-width': wide, opacity: s.glow * strength }));
    return [coats, el('line', { ...line, stroke: '#fff', 'stroke-width': 2, opacity: s.glow * 0.9 })];
  });
  return [
    strips,
    el('g', { transform: `translate(${turn * s.bodyWidth * 0.35} ${s.bodyHeight * 0.1}) scale(${1 - 0.3 * Math.abs(turn)} 1)` },
      el('circle', { r: g * 1.25, fill: c.dark }),
      gear({ x: -0.3 * g, y: 0.25 * g, r: g * 0.8, teeth: s.gearTeeth, turned: spin }, c),
      gear({ x: 0.43 * g, y: -0.62 * g, r: g * 0.4, teeth: Math.round(s.gearTeeth / 2), turned: -spin * 2 + 18 }, c),
      el('circle', { r: g * 1.25, fill: 'none', stroke: c.brass, 'stroke-width': 4 }),
      el('circle', { r: g * 1.25 + 2, fill: 'none', stroke: c.dark, 'stroke-width': 1.5 })),
  ];
};

// How the owl is seen: `turn` is -1 looking left to 1 looking right, `front` is false from behind.
const seen = (s, pose) => {
  const turn = Math.sin((pose.facing * Math.PI) / 180);
  const front = Math.cos((pose.facing * Math.PI) / 180) >= 0;
  return {
    turn, front,
    narrow: 1 - 0.6 * Math.abs(turn), // shoulders seen from the side sit closer together
    headY: -(s.bodyHeight * 0.7 + s.headSize * 0.45),
    lean: turn * s.headSize * 0.18 * (front ? 1 : -1),
  };
};
const ears = (s, c, { narrow, lean, headY }) => [-1, 1].map((side) => {
  const x = side * s.headSize * 0.5 * narrow + lean;
  const y = headY - s.headSize * 0.7;
  return metal('path', { d: `M${x - 9} ${y + 8}L${x + side * s.headSize * 0.3} ${y - s.earHeight}L${x + 9} ${y + 8}Z` }, c.brass, c);
});
const head = (s, c, pose, { turn, front, lean, headY }) => [
  metal('circle', { cy: headY, r: s.headSize }, c.steel, c),
  el('path', { d: `M${-s.headSize * 0.8} ${headY - s.headSize * 0.55}Q${lean * 2} ${headY - s.headSize * 1.05} ${s.headSize * 0.8} ${headY - s.headSize * 0.55}`, fill: 'none', stroke: c.dark, 'stroke-width': 1.5, opacity: 0.6 }),
  front && face(s, c, pose, turn, headY),
];

function build(s, c, pose, seconds) {
  const view = seen(s, pose);
  const feet = s.bodyHeight + s.legLength;
  const near = (side) => side * view.turn * (view.front ? -1 : 1) > 0.3; // this wing is on the side we can see
  const wings = [-1, 1].map((side) => ({ side, node: wing(side, s, c, pose, view.narrow) }));
  return [
    shadow(feet + 3, s.bodyWidth * Math.max(0.3, 1 - pose.hop / 150)), // smaller the higher it flies
    el('g', { transform: `translate(0 ${-pose.hop}) rotate(${pose.tilt} 0 ${feet})` },
      leg(-1, s, c, Math.max(0, pose.step) * 7),
      leg(1, s, c, Math.max(0, -pose.step) * 7),
      wings.filter((w) => !near(w.side)).map((w) => w.node),
      ears(s, c, view),
      metal('ellipse', { rx: s.bodyWidth, ry: s.bodyHeight }, c.steel, c),
      // its back has a wind-up key that turns with the gears
      view.front ? belly(s, c, view.turn, seconds) : windUpKey(0, -s.bodyHeight * 0.1, s.gearSize, seconds * s.gearSpeed * 2, c),
      head(s, c, pose, view),
      wings.filter((w) => near(w.side)).map((w) => w.node)),
  ];
}

export const owl = { SHAPE, POSE, PAINTS: ['steel', 'brass', 'glow', 'dark'], VIEW: [-170, -215, 340, 335], build };
