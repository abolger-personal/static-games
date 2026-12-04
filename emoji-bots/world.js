// The owl's world, drawn behind the chat. The owl stands among the trees; a tap on the ground
// makes it waddle there, a tap in the sky makes it fly there and hover. While the robot is
// working out its answer the owl thinks: it rocks its head, its gears race, and a little gear
// turns in a thought bubble.
// Thief mice come out of their house (a door in the fat tree) with the gears of the cake. A tap on
// a mouse sends the owl after it; a tap on a gear a mouse dropped sends the owl to pick it up.
import { COLORS, starting, el, gear, look, rng, vary } from './metal.js';
import { owl } from './owl.js';
import { tree, cake, mouse, mouseDoor } from './props.js';
import { newGame, read } from './tag.js';

const svg = document.getElementById('world');
const TALL = 600; // the world is always this many units tall; how wide follows the screen
const GROUND = [450, 570]; // the strip the owl can stand on, from its far edge to its near edge
const OWL_SIZE = 0.5; // sprites are drawn bigger than the world needs
const TREE_SIZE = 1.1;
const MOUSE_SIZE = 0.6;
const CAKE = { across: 0.4, y: 505, size: 0.6 }; // where the cake stands
const MICE = 3; // thieves to begin with, one for each gear of the cake; each party adds one
const NEAR_MOUSE = 55; // a finger this close to a mouse, or to a dropped gear, means that one
const HOUSE = 3; // which tree of the forest the mice live in
// It is a big fat tree, made of many thin wires. (Past the workshop's sliders on purpose.)
const FAT = { trunkWidth: 42, trunkHeight: 110, strands: 14, wire: 0.09, twists: 5, branches: 8, branchLength: 70, leafSize: 13, lean: 0 };
const BUSY_FRAME = 33; // ms between pictures while the owl is moving or thinking
const IDLE_FRAME = 250; // and while it only stands there: its gears tick round, like a clock
const shape = starting(owl.SHAPE);
const FEET = shape.bodyHeight + shape.legLength; // from the middle of the owl down to the ground
const wide = () => (TALL * svg.clientWidth) / (svg.clientHeight || 1);

// Drawing must stay cheap, or a slow tablet is late answering every tap. So the picture is built
// once: the shine, the ground, the trees behind the owl, the owl, the trees in front of it. After
// that only the owl is redrawn, and only often when it is doing something.
const ground = el('rect', { y: GROUND[0] - 25, height: TALL, fill: '#f0e2c0' });
const behind = el('g');
const body = el('g');
const inFront = el('g');
// ponytail: the cake and the mice are always drawn behind the owl, wherever they stand. Sort
// them by how near they are if that ever looks wrong.
const cakeNode = el('g');
const crumbsNode = el('g'); // the gears that caught mice have dropped
const miceNode = el('g'); // one group inside for each mouse there is now
const partyNode = el('g'); // sprinkles and flying slices of cake, over everything
svg.append(look(COLORS, 0, 0), ground, behind, cakeNode, crumbsNode, miceNode, body, inFront, partyNode);
// The forest: cousins of the base tree, the same ones every time. Five are there from the start.
// It grows with the game: after every cake party (a level) each tree gets a little bigger and one
// more sapling comes up, so a child can see how far they have got. [across, y, the level it comes up after]
const SAPLING = 0.45; // how big a new tree is, next to a first one
const forest = [
  [0.08, 455, -1], [0.3, 440, -1], [0.55, 465, -1], [0.78, 445, -1], [0.95, 460, -1],
  [0.19, 448, 0], [0.67, 452, 1], [0.44, 436, 2], [0.87, 466, 3], [0.61, 470, 4],
].map(([across, y, from], i) => ({
  across, y, from,
  node: el('g', {},
    tree.build({ ...vary(tree.SHAPE, starting(tree.SHAPE), 0.8, rng(700 + i)), ...(i === HOUSE && FAT) }, COLORS, starting(tree.POSE), i),
    i === HOUSE && mouseDoor(COLORS)),
}));

// The game decides where the owl is and what it is doing (see tag.ts); this file only draws it.
const size = (y) => OWL_SIZE * (0.8 + (0.35 * (y - GROUND[0])) / (GROUND[1] - GROUND[0])); // nearer is bigger
const EDGE = 60;
let grown = 0; // the level the forest shows; it follows the game's level a little at a time
// How big a tree is now: nothing before it comes up, then it grows by a seventh every level.
const treeSize = (one) => {
  const age = grown - one.from; // levels since it came up; the first trees start at 1
  const kind = (one.from < 0 ? 1 : SAPLING) * (one === forest[HOUSE] ? 1.3 : 1); // the mouse house is the biggest tree
  return TREE_SIZE * kind * (Math.min(1, Math.max(0, age)) + 0.15 * Math.max(0, age - 1));
};
const nearestTree = (x) => forest.filter((one) => grown > one.from).reduce((best, one) => (Math.abs(one.across * wide() - x) < Math.abs(best.across * wide() - x) ? one : best));
// Places an order can name. They are worked out when asked, since they depend on the screen and the owl.
const places = ({ x, y }) => {
  const perch = nearestTree(x);
  return {
    left: { x: EDGE, y, up: 0 },
    right: { x: wide() - EDGE, y, up: 0 },
    middle: { x: wide() / 2, y, up: 0 },
    sky: { x, y, up: 230 },
    tree: { x: perch.across * wide(), y: perch.y + 20, up: (200 * treeSize(perch)) / TREE_SIZE }, // up among its branches
    cake: { x: CAKE.across * wide() + 70, y: CAKE.y + 8, up: 0 }, // beside it on the right, to eat
    house: { x: forest[HOUSE].across * wide(), y: forest[HOUSE].y + 8, up: 0 }, // the mice's front door
  };
};
// The dice for catching a mouse are rolled on this tablet, never by the robot's brain.
const game = newGame({ x: 0, y: 520, up: 0 }, places, { dice: rng(Date.now()), mice: MICE, ground: GROUND });
let thinking = false;
let name = '';
const pose = starting(owl.POSE);

// A finger on the ground sends the owl waddling there; a finger in the sky sends it flying there.
const goTo = (x, y) => {
  const { owl: bird } = game;
  const to = { x: Math.min(wide() - EDGE, Math.max(EDGE, x)), y: bird.y, up: 0 };
  if (y >= GROUND[0]) to.y = Math.min(GROUND[1], y);
  else to.up = Math.max(0, bird.y - FEET * size(bird.y) - y); // its middle ends up where the finger was
  game.run([{ do: to.up ? 'fly' : 'go', to }]);
};

const thought = (seconds) => {
  const top = -(shape.bodyHeight * 0.7 + shape.headSize * 1.45) - pose.hop;
  return [
    [[26, 5], [40, 8]].map(([out, r]) => el('circle', { cx: out, cy: top - out * 0.6, r, fill: '#fff', stroke: COLORS.dark, 'stroke-width': 2 })),
    el('circle', { cx: 78, cy: top - 62, r: 34, fill: '#fff', stroke: COLORS.dark, 'stroke-width': 2 }),
    gear({ x: 78, y: top - 62, r: 22, teeth: 10, turned: seconds * 140 }, COLORS),
  ];
};

// The picture is as wide as the screen makes it; the trees keep their places across it.
const placeTrees = () => {
  for (const one of forest) one.node.setAttribute('transform', `translate(${one.across * wide()} ${one.y}) scale(${treeSize(one)})`);
};
// The level is one for every mouse more than the game began with. Growing takes a few seconds,
// so it is seen to happen; a new chat puts the forest back at once.
const grow = (dt) => {
  const level = game.mice.length - MICE;
  if (grown === level) return;
  grown = level < grown ? level : Math.min(level, grown + dt * 0.4);
  placeTrees();
};
let laidOut = '';
const layOut = () => {
  laidOut = `${svg.clientWidth} ${svg.clientHeight}`;
  svg.setAttribute('viewBox', `0 0 ${wide()} ${TALL}`);
  ground.setAttribute('width', wide());
  placeTrees();
  cakeNode.setAttribute('transform', `translate(${CAKE.across * wide()} ${CAKE.y}) scale(${CAKE.size})`);
  game.owl.x = game.owl.x ? Math.min(game.owl.x, wide() - EDGE) : wide() / 2; // the owl starts in the middle
};

// Draw the owl where the game says it is. `pondering` adds the thought bubble.
const draw = (at, seconds, pondering) => {
  const big = size(at.y);
  Object.assign(pose, at.body, { hop: (at.up + at.bounce) / big, blink: seconds % 4 < 0.3 ? 1 : 0 });
  if (pondering) Object.assign(pose, { facing: 25 * Math.sin(seconds * 1.3), tilt: 6 * Math.sin(seconds * 2.5) });
  for (const one of forest) { // a tree nearer than the owl is drawn over it; it is moved only when that changes
    const layer = one.y > at.y ? inFront : behind;
    if (one.node.parentNode !== layer) layer.append(one.node);
  }
  body.setAttribute('transform', `translate(${at.x} ${at.y - FEET * big}) scale(${big})`);
  // full of cake, its belly is huge; thinking, its gears race
  const now = { ...shape, bodyWidth: shape.bodyWidth * (1 + 0.9 * at.fat), gearSize: shape.gearSize * (1 + 0.4 * at.fat), gearSpeed: shape.gearSpeed * (pondering ? 3 : 1) };
  body.replaceChildren(el('g', {},
    owl.build(now, COLORS, pose, seconds),
    pondering && thought(seconds),
    // the name the child gave it, as plain text
    el('text', { y: FEET + 34, 'text-anchor': 'middle', 'font-size': 30, 'font-weight': 700, 'font-family': 'system-ui, sans-serif', fill: COLORS.dark }, name)));
};

// The cake is as many gears tall as the owl has won back. A mouse that still has its gear carries
// it on its back. A standing mouse sniffs with its tail curled; a dashing one streams its tail.
const cakeShape = starting(cake.SHAPE);
const mouseShape = starting(mouse.SHAPE);
const STOLEN = { x: -6, y: -(mouseShape.legLength + mouseShape.bodyHeight + 6), r: 17, teeth: 10, color: COLORS.icing };
const drawMouse = (one, node, seconds) => {
  if (one.inside) { // at home, out of sight
    node.replaceChildren();
    return;
  }
  const dashing = one.to !== null;
  const tail = dashing
    ? { sniff: 0, wave: Math.sin(seconds * 20), curl: -0.2, wag: -0.3 }
    : { sniff: Math.sin(seconds * 5 + one.x) > 0.2 ? 1 : 0.3, wave: 0, curl: 0.5, wag: 0.2 };
  node.setAttribute('transform', `translate(${one.x} ${one.y}) scale(${(MOUSE_SIZE * size(one.y)) / OWL_SIZE})`);
  node.replaceChildren(el('g', {},
    mouse.build(mouseShape, COLORS, { ...tail, flip: one.flip, step: one.step }, seconds),
    one.gear && gear({ ...STOLEN, turned: seconds * 40 }, COLORS)));
};
// The party, while the candle is lit: sprinkles (little gears of every color) fountain up from
// the cake and fall round it, and while the cake is eaten, slices fly from it to the owl's beak
// and to every mouse sitting at the party.
const SPRINKLES = ['icing', 'fruit', 'glow', 'leaf', 'brass'];
// A slice of cake `u` (0 to 1) of the way through its hop from one spot to another.
const slice = (from, to, u, big) => {
  const [x, y] = [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u - 40 * Math.sin(u * Math.PI)];
  return el('path', { d: `M${x - 14 * big} ${y}l${28 * big} ${-11 * big}v${22 * big}Z`, fill: COLORS.icing, stroke: COLORS.dark, 'stroke-width': 1.5, 'stroke-linejoin': 'round' });
};
const party = (seconds, eating) => {
  const [x, top] = [CAKE.across * wide(), CAKE.y - (40 + game.mice.length * cakeShape.tierHeight) * CAKE.size]; // the candle's tip
  const sprinkles = Array.from({ length: 18 }, (_, i) => {
    const u = (seconds * 0.7 + i / 18) % 1; // how far through its flight this one is
    const out = ((i * 0.618) % 1) * 2 - 1; // each has its own way to fall, left or right
    return gear({ x: x + out * 210 * u, y: top - 330 * u + 400 * u * u, r: 11, teeth: 6, turned: seconds * 300 + i * 50, color: COLORS[SPRINKLES[i % 5]] }, COLORS);
  });
  const beak = [game.owl.x - 18, game.owl.y - FEET * size(game.owl.y) - 55];
  const guests = game.mice.filter((one) => !one.inside && !one.to).map((one) => [one.x + 20 * one.flip, one.y - 14]);
  const slices = eating && [
    [0, 0.5].map((late) => slice([x, top + 50], beak, (seconds * 1.6 + late) % 1, 1)),
    guests.map((mouth, i) => slice([x, top + 50], mouth, (seconds * 1.3 + i * 0.37) % 1, 0.6)),
  ];
  return [sprinkles, slices];
};

// A dropped gear lies flat on the ground, turning slowly and glinting, until the owl picks it up.
const drawCrumb = (seconds) => ({ x, y }) => el('g', { transform: `translate(${x} ${y}) scale(1 0.55)` },
  gear({ r: 17 + 1.5 * Math.sin(seconds * 6), teeth: 10, turned: seconds * 40, color: COLORS.icing }, COLORS));

// Like the trees, these are not redrawn for nothing: a standing mouse and a whole cake only tick
// round four times a second, however busy the owl is.
let ticked = 0;
const drawThings = (now) => {
  const all = now - ticked >= IDLE_FRAME;
  if (all) ticked = now;
  const { gears, lit } = game.cake();
  const tiers = game.mice.length; // the cake is as tall as there are thieves
  while (miceNode.childElementCount < tiers) miceNode.append(el('g'));
  while (miceNode.childElementCount > tiers) miceNode.lastChild.remove();
  if (all || crumbsNode.childElementCount !== game.crumbs.length) crumbsNode.replaceChildren(...game.crumbs.map(drawCrumb(now / 1000)));
  if (all || lit) cakeNode.replaceChildren(el('g', {}, cake.build({ ...cakeShape, tiers, glow: Number(lit) }, COLORS, { eaten: 1 - gears / tiers, flame: Number(lit) }, now / 1000)));
  if (lit) partyNode.replaceChildren(el('g', {}, party(now / 1000, gears < tiers)));
  else if (partyNode.firstChild) partyNode.replaceChildren(); // the party is over
  game.mice.forEach((one, i) => { if (all || one.to) drawMouse(one, miceNode.children[i], now / 1000); });
};

let last = 0;
const frame = (now) => {
  requestAnimationFrame(frame);
  const busy = game.busy() || thinking || game.lively() || grown !== game.mice.length - MICE;
  if (now - last < (busy ? BUSY_FRAME : IDLE_FRAME) || !svg.clientWidth) return;
  if (laidOut !== `${svg.clientWidth} ${svg.clientHeight}`) layOut(); // first picture, or the screen changed shape
  const passed = Math.min(0.1, (now - last) / 1000);
  last = now;
  const pondering = thinking && !game.busy(); // it only thinks when it has nothing else to do
  game.tick(passed);
  grow(passed);
  draw(game.owl, now / 1000, pondering);
  drawThings(now);
};
requestAnimationFrame(frame);

// The last moves the robot made up (a dance, say) are kept on this tablet, so that a tap on the
// owl does them again. What was kept goes back in by the same door as any order: tidy() in tag.ts.
const KEPT = 'kidchat-moves';
let made = []; // the moves the robot is making up now, as they arrive
const keep = (steps) => {
  try { localStorage.setItem(KEPT, JSON.stringify(steps)); } catch { /* a private window keeps nothing */ }
};
const again = () => {
  try {
    const steps = JSON.parse(localStorage.getItem(KEPT));
    if (steps?.length) game.run(steps);
  } catch { /* nothing kept */ }
};
const onOwl = (e) => {
  const box = body.getBoundingClientRect();
  return e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom;
};

// A tap reaches the world only when the chat is put away (see app.js). On a mouse it sends the owl
// to catch that mouse, on a dropped gear to pick it up, on the owl it repeats its last moves, and
// anywhere else the owl goes there.
svg.addEventListener('pointerdown', (e) => {
  const box = svg.getBoundingClientRect();
  const [x, y] = [((e.clientX - box.left) / box.width) * wide(), ((e.clientY - box.top) / box.height) * TALL];
  const near = (one) => Math.hypot(one.x - x, one.y - 12 - y) < NEAR_MOUSE;
  const [mouseAt, crumbAt] = [game.mice.findIndex((one) => !one.inside && near(one)), game.crumbs.findIndex(near)];
  if (mouseAt !== -1) game.run([{ do: 'catch', mouse: mouseAt }]);
  else if (crumbAt !== -1) game.run([{ do: 'fetch', crumb: crumbAt }]);
  else if (onOwl(e)) again();
  else goTo(x, y);
});

export const world = {
  goTo,
  /** Do a list of steps the robot made up (see Step in tag.ts), and keep them for a tap on the
   * owl. With `more`, they are added after the ones already given. True when there were some. */
  run: (steps, more = false) => {
    if (!steps?.length) return false; // an empty list changes nothing
    game.run(steps, more);
    made = more ? [...made, ...steps] : steps;
    keep(made);
    return true;
  },
  /** A tap that landed on the chat. If the owl is under it, the owl does its last moves again. */
  poke: (e) => { if (onOwl(e)) again(); },
  /** Words the child sent. Any plain orders in them ("jump", "salta") are done; the rest is
   * ignored. True when it found some. */
  hear: (said) => {
    const steps = read(said);
    if (steps.length) game.run(steps);
    return steps.length > 0;
  },
  /** A new chat: the mouse game starts over with its first three mice. */
  restart: () => game.restart(),
  think: (on) => (thinking = on),
  setName: (given) => (name = given),
};
