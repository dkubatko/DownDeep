// Everything there is in Down Deep, and every number that shapes it. No behaviour here: sim.js plays by these.
// How tight the finger draws the spread, 0 to 1: it has gone q from (x) along (ux). Toward a side there is less screen to drag over, so there it takes less to draw it all the way in
export const draws = (q, x, ux, near, far) => { const room = ((ux > 0 ? W - x : x) - 26) / Math.max(1e-3, Math.abs(ux)), to = Math.max(80, Math.min(far, room)), at = Math.min(near, to * .45); return Math.min(1, Math.max(0, (q - at) / (to - at))); };
export const COLS = 7, CELL = 48, ROWS = 9, W = 360, X0 = 12, X1 = X0 + COLS * CELL, RIG = { x: 180, y: -30 };

// ---------------------------------------------------------------- the Earth, top to bottom. Depths in metres, and true.
// Colours: see docs/ART.md. sky = the haze behind, hues = what the rock comes in, deep = bolted rock.
export const ZONES = [
  { id: 'soil', name: 'Soil', from: 0, to: 60, rows: 32, bg: '#3b2826', rock: '#cf8d5a', deep: '#5f4238', ink: '#371c14', inkDeep: '#f7ecd8', sky: ['#6b4537', '#1f1418'], glow: '#f3b27c', hues: ['#cf8d5a', '#c38250', '#d99a69'], line: 'Roots, clay and old rain.' },
  { id: 'lime', name: 'Limestone', from: 60, to: 5000, rows: 40, bg: '#143946', rock: '#e2d6b6', deep: '#47707d', ink: '#27363a', inkDeep: '#f7ecd8', sky: ['#28606f', '#0b2430'], glow: '#bfe6df', hues: ['#e2d6b6', '#d7c9a5', '#eadfc5'], line: 'An old sea floor, full of holes.' },
  { id: 'granite', name: 'Granite', from: 5000, to: 35000, rows: 42, bg: '#2d2647', rock: '#c795a8', deep: '#584d78', ink: '#34192f', inkDeep: '#f7ecd8', sky: ['#54467c', '#171429'], glow: '#e0b9cd', hues: ['#c795a8', '#bb889d', '#d2a5b4'], line: 'It has a grain. Come at it from the side.' },
  { id: 'upper', name: 'Upper mantle', from: 35000, to: 660000, rows: 42, bg: '#143c33', rock: '#a9ba66', deep: '#356655', ink: '#1f2f12', inkDeep: '#f7ecd8', sky: ['#2b6654', '#0a211d'], glow: '#d7e39c', hues: ['#a9ba66', '#9cae5b', '#b6c577'], line: 'Green all the way down. It is still growing.' },
  { id: 'lower', name: 'Lower mantle', from: 660000, to: 2891000, rows: 44, bg: '#471d20', rock: '#d8714b', deep: '#713539', ink: '#3f0f0e', inkDeep: '#f7ecd8', sky: ['#7c3131', '#220c14'], glow: '#ff9f63', hues: ['#d8714b', '#cb6442', '#e18059'], line: 'Rock that flows, and wants to come up.' },
  { id: 'outer', name: 'Outer core', from: 2891000, to: 5150000, rows: 44, bg: '#55300f', rock: '#e6ad4c', deep: '#855322', ink: '#43240a', inkDeep: '#f7ecd8', sky: ['#945a20', '#2c1609'], glow: '#ffd98f', hues: ['#e6ad4c', '#daa040', '#eebb62'], line: 'Liquid iron. Nothing here holds still.' },
  { id: 'inner', name: 'Inner core', from: 5150000, to: 6371000, rows: 44, bg: '#ecdcb9', rock: '#5b4a63', deep: '#2c2536', ink: '#f7ecd8', inkDeep: '#f7ecd8', sky: ['#f6ecd6', '#ddbf88'], glow: '#ffffff', hues: ['#5b4a63', '#52415a', '#67556f'], line: 'Solid again. As hot as the face of the sun.', light: true },
];
export const CENTRE = 6371000, UNDER = 5;                     // UNDER: rows of open ground between one layer and the next
// Past the centre: through the black hole, and outwards from the middle of the galaxy. Distances in metres from there, and true as well. HOLE: the first of these layers.
// To add a layer, add it here, its guardian to BOSSES, its strength to HP.at, its ground to GROUND, SHAPES (sim.js), PAINT (scene.js) and grain (rock.js)
export const LY = 9.4607e15, HOLE = ZONES.length;
export const SPACE = [
  { id: 'disc', name: 'Accretion disc', from: 1.2e10, to: 5 * LY, rows: 34, bg: '#101b33', rock: '#a9c1e6', deep: '#3b5587', ink: '#13203c', inkDeep: '#f0f4fb', sky: ['#1b3159', '#060a16'], open: true, glow: '#cfe0ff', hues: ['#a9c1e6', '#9ab3dc', '#b9ceee'], line: 'Rubble, circling the hole you came out of.' },
  { id: 'arms', name: 'Spiral arms', from: 5 * LY, to: 5e4 * LY, rows: 36, bg: '#32143a', rock: '#dd93b5', deep: '#6d3a74', ink: '#3a1030', inkDeep: '#fbeaf3', sky: ['#48224f', '#0e0718'], open: true, glow: '#ffb7d0', hues: ['#dd93b5', '#cf84a8', '#e8a6c3'], line: 'Dust and gas. Stars are being born in here.' },
  { id: 'halo', name: 'Dark halo', from: 5e4 * LY, to: 1e6 * LY, rows: 36, bg: '#12211f', rock: '#b7bda9', deep: '#48584f', ink: '#1c2620', inkDeep: '#eef2e4', sky: ['#1a2925', '#040808'], open: true, glow: '#d6e6cf', hues: ['#b7bda9', '#a9b09c', '#c5cab8'], line: 'Most of what is here cannot be seen.' },
];
export const LAYERS = [...ZONES, ...SPACE], LAST = LAYERS.length - 1, zoneAt = i => LAYERS[Math.min(i, LAST)], outside = i => i >= HOLE;
export const depthAt = (i, k) => { const z = zoneAt(i); return outside(i) ? z.from * Math.pow(z.to / z.from, k) : z.from + (z.to - z.from) * Math.pow(k, 1.7); };
export const metres = m => m < 1000 ? [Math.round(m) + '', 'm'] : m < 100000 ? [(m / 1000).toFixed(1), 'km'] : m < 1e9 ? [Math.round(m / 1000).toLocaleString('en-US'), 'km'] : m < 1e12 ? [Math.round(m / 1e9) + '', 'million km'] : m < 1e14 ? [(m / 1e12).toFixed(m < 1e13 ? 1 : 0), 'billion km'] : (l => [l < 10 ? l.toFixed(l < 1 ? 2 : 1) : Math.round(l).toLocaleString('en-US'), 'light years'])(m / LY);
export const say = m => metres(m).join(' ');

// Things you pass on the way. Real depths, rounded.
export const FACTS = [
  [2, 'Graves'], [12, 'Deepest crocodile burrow'], [20, 'Catacombs of Paris'],
  [105, 'Deepest metro station'], [122, 'Deepest tree roots'], [1160, 'Bats, in a zinc mine'], [1642, 'Lake Baikal’s floor'], [2212, 'Deepest cave anyone has walked'], [3600, 'Worms live here'], [4000, 'Deepest mine'],
  [10935, 'Challenger Deep, the sea’s floor'], [12262, 'Deepest hole ever drilled'], [20000, 'Rock starts to bend'],
  [160000, 'Diamonds form'], [410000, 'Olivine folds in on itself'], [620000, 'Deepest earthquakes'],
  [1000000, 'Old sea floors sink past here'], [2100000, 'Plumes start to rise'], [2700000, 'Edge of the core, 3,700 °C'],
  [3400000, 'Earth’s magnetic field is made here'], [4300000, 'Iron, thin as water'],
  [5400000, 'Iron crystals, perhaps kilometres long'], [6000000, 'You weigh a seventh here'],
  [1.8e13, 'The star S2 races past here'], [.3 * LY, 'Young stars, in orbit'],
  [6 * LY, 'A ring of gas'], [390 * LY, 'A cloud with alcohol in it'], [15000 * LY, 'The galaxy’s central bar ends'], [26700 * LY, 'The Sun, and home'],
  [52000 * LY, 'A small galaxy, being torn apart'], [160000 * LY, 'Large Magellanic Cloud'], [300000 * LY, 'The farthest star clusters'],
];

// ---------------------------------------------------------------- what is in the ground. from: the first layer it is met in. in: the only layers it lives in; without one it is everywhere from there on
export const KINDS = {
  rock: { name: 'Rock', text: 'The number is the damage it takes to break. It stays up while something joins it to dark rock.' },
  deep: { name: 'Anchor', text: 'Dark rock is bolted in place and holds every rock it is joined to. Break it and they fall.' },
  gas: { name: 'Gas pocket', from: 1, text: 'Explodes when it breaks and damages the rock around it.' },
  tar: { name: 'Tar', from: 1, in: ['lime'], text: 'Every shot that hits it sinks in and is gone for the turn. Drop it, or shoot past it.' },
  geode: { name: 'Geode', from: 1, text: 'Tough, but breaking one fills a large part of your ability bar.' },
  slab: { name: 'Slab', from: 2, in: ['granite', 'inner'], text: 'Its top edge blocks almost all damage. Hit the sides or the underside.' },
  grow: { name: 'Olivine', from: 3, in: ['upper'], text: 'Gets stronger every turn and spreads. Break it early.' },
  kimber: { name: 'Kimberlite', from: 3, in: ['upper'], text: 'Hit it and it shoots straight up. It breaks what is above it: rock, or one of your shields.' },
  vent: { name: 'Vent', from: 4, in: ['lower', 'inner'], text: 'Erupts when its dots run out and breaks a shield. Break it first.' },
  float: { name: 'Molten iron', from: 5, in: ['outer'], text: 'Drifts sideways every turn. It needs no support, so it never falls.' },
  pole: { name: 'Lodestone', from: 5, in: ['outer', 'inner'], text: 'Pulls your shots toward it. Your aiming line does not show it.' },
  moon: { name: 'Moon', from: 7, in: ['disc'], text: 'Circles its dark rock, one step every turn. Break the dark rock and all its moons fly off.' },
  gate: { name: 'Wormhole', from: 7, in: ['disc'], text: 'What goes in one end comes out of the other, still flying the same way.' },
  star: { name: 'Protostar', from: 8, in: ['arms'], text: 'Leave it alone. When its dots run out it lights up and burns the rock around it.' },
  pulsar: { name: 'Pulsar', from: 8, in: ['arms'], text: 'Its beam strikes the first thing in its path, then turns a quarter. Keep rock between you and it.' },
  pair: { name: 'Entangled rock', from: 8, in: ['arms', 'halo'], text: 'Comes in twos. Break both in one turn, or the first one comes back.' },
  veil: { name: 'Dark matter', from: 9, in: ['halo'], text: 'You cannot see it until it is close or hit. Your aiming line still bounces off it.' },
  stream: { name: 'Star stream', from: 9, in: ['halo'], text: 'Winds toward the line, one step every turn. Break one star and all those behind it fall.' },
};

// ---------------------------------------------------------------- guns: six different things for one finger to do. See docs/DESIGN.md
// foe: what a hit by the gun itself counts for on a guardian: they are single and big, which suits some guns far better than others.
// n shots, dmg each, w: how much one hit counts toward "every so many hits". past: how many layers you must have been through to find it
export const GUNS = {
  shot: { name: 'Steel shot', act: 'Drag to aim, release to fire.', text: 'Fires a stream of steel balls that bounce until they return.', past: 0, n: 5, dmg: 1, r: 5, speed: 640, gap: .08, w: 1, foe: 1.3 },
  slug: { name: 'Heavy slug', act: 'Two lobs per turn. Aim each one, even while the first still falls.', text: 'Falls hard and does not return. The longer the drop, the harder it hits.', past: 1, n: 1, lobs: 2, dmg: 5.2, r: 10, speed: 430, gap: .1, fall: 1350, heavy: true, foe: 1.3, wear: 7, w: 5 },
  scatter: { name: 'Scatter', act: 'Drag far for a tight spread, near for a wide one.', text: 'Fires 14 pellets at once. Strong up close, weak at a distance.', past: 2, n: 14, dmg: 1, r: 3.8, speed: 780, gap: 0, fan: [1.15, .14], wear: 4, reach: true, w: .5, foe: 1.3 },
  needle: { name: 'Needles', act: 'Draw the path your needles take.', text: 'Touch to aim, drag to bend the path. Needles go through two rocks and stick in the next one that holds, then are pulled straight back to the gun, cutting again.', past: 3, n: 5, dmg: 2.3, r: 3.4, speed: 900, gap: 0, pierce: 2, lodge: true, w: 1.5, foe: .85 },
  prism: { name: 'Light', act: 'Hold to fire the beam, move to steer it.', text: 'The beam reflects three times. Lift your finger to put it out and save the rest for this turn.', past: 4, n: 0, dmg: 12, r: 2.5, burn: 1.7, corners: 3, light: true, w: 20 },
  comet: { name: 'Comet', act: 'Fire, then tap to turn it.', text: 'One ball that gets hotter with every hit, up to 25 times. You can turn it once per shot.', past: 5, n: 1, dmg: 3.9, r: 10, speed: 600, gap: .3, gain: .23, turns: 1, w: 2.5, foe: 1.6 },
};
// ---------------------------------------------------------------- skills: what makes a gun better at what it always does, whatever parts are on it
// Playing a gun earns it experience: every rock 1, every guardian XPBOSS, the same for all of them. Every level is one point, and there are as many levels as points
export const XPBOSS = 20, LEVELS = [60, 80, 105, 140, 185, 245, 320, 425, 560, 740, 975, 1290, 1700, 2250, 2950];
export const gunLevel = xp => { let l = 0; while (l < LEVELS.length && xp >= LEVELS[l]) xp -= LEVELS[l++]; return { l, xp: l < LEVELS.length ? xp : 0, need: LEVELS[l] }; };
// Six to a gun, in this order: the first, left and right of it, one below each, and the last. One point in a skill opens the one below it
export const LINKS = [[], [0], [0], [1], [2], [3, 4]];
const pct = v => Math.round(v * 100) + '%', some = (v, one, many) => v === 1 ? '1 more ' + one : `${v} more ${many || one + 's'}`, bounces = v => ['three', 'four'][v - 1];
// k: the number in stats() it adds to. v: what each level makes it
export const TREE = {
  shot: [
    { k: 'n', icon: 'balls', name: 'More balls', v: [1, 2, 3], text: v => `Fires ${some(v, 'ball')} every turn.` },
    { k: 'gd', icon: 'harder', name: 'Harder steel', v: [.25, .5, .75], text: v => `Balls do ${pct(v)} more damage.` },
    { k: 'see', icon: 'sight', name: 'Longer sight', v: [1, 2], text: v => `The aiming line shows ${bounces(v)} bounces, not two.` },
    { k: 'first', icon: 'first', name: 'First strike', v: [.35, .7, 1], text: v => `The first hit of every ball does ${pct(v)} more damage.` },
    { k: 'warmup', icon: 'warm', name: 'Warming up', v: [.07, .14, .2], text: v => `Every hit makes a ball ${pct(v)} stronger until it comes home.` },
    { k: 'n', icon: 'full', name: 'Full magazine', v: [3], text: v => `Fires ${some(v, 'ball')} every turn.` },
  ],
  slug: [
    { k: 'gd', icon: 'harder', name: 'Heavier slug', v: [.25, .5, .75], text: v => `Slugs do ${pct(v)} more damage.` },
    { k: 'ring', icon: 'wide', name: 'Wider shock', v: [.12, .24, .36], text: v => `The shockwave reaches ${pct(v)} farther.` },
    { k: 'see', icon: 'sight', name: 'Longer sight', v: [1, 2], text: v => `The aiming line shows ${v === 1 ? 'the landing after the first' : 'two landings after the first'}.` },
    { k: 'shock', icon: 'shock', name: 'Harder shock', v: [.25, .5, .75], text: v => `The shockwave does ${pct(v)} more damage.` },
    { k: 'fall', icon: 'fall', name: 'Longer fall', v: [.25, .5, .75], text: v => `The height a slug falls from adds ${pct(v)} more damage.` },
    { k: 'lobs', icon: 'full', name: 'Third lob', v: [1], text: () => 'Fires three slugs every turn, not two.' },
  ],
  scatter: [
    { k: 'n', icon: 'balls', name: 'More pellets', v: [1, 2, 3], text: v => `Fires ${some(v, 'pellet')} every turn.` },
    { k: 'far', icon: 'far', name: 'Longer reach', v: [.34, .67, 1], text: v => v === 1 ? 'Pellets are as strong far away as they are up close.' : `Pellets lose ${v < .5 ? 'a third' : 'two thirds'} less strength on the way.` },
    { k: 'see', icon: 'sight', name: 'Longer sight', v: [1, 2], text: v => `The aim shows where the spread goes after ${v === 1 ? 'its first bounce' : 'two bounces'}.` },
    { k: 'gd', icon: 'harder', name: 'Harder pellets', v: [.2, .4, .6], text: v => `Pellets do ${pct(v)} more damage.` },
    { k: 'wear', icon: 'bounce', name: 'Livelier pellets', v: [1, 2, 4], text: v => `Pellets last ${some(v, 'bounce')}.` },
    { k: 'n', icon: 'full', name: 'Packed shell', v: [4], text: v => `Fires ${some(v, 'pellet')} every turn.` },
  ],
  needle: [
    { k: 'n', icon: 'pins', name: 'More needles', v: [1, 2, 3], text: v => `Fires ${some(v, 'needle')} every turn.` },
    { k: 'deep', icon: 'deep', name: 'Deeper', v: [1, 2], text: v => `Needles go through ${some(v, 'rock')} before they stick.` },
    { k: 'gd', icon: 'harder', name: 'Sharper', v: [.15, .3, .45], text: v => `Needles do ${pct(v)} more damage.` },
    { k: 'pull', icon: 'pull', name: 'Stronger pull', v: [.2, .4, .6], text: v => `Needles do ${pct(v)} more damage on the way back.` },
    { k: 'first', icon: 'first', name: 'Fresh point', v: [.25, .5, .75], text: v => `The first rock a needle hits takes ${pct(v)} more damage.` },
    { k: 'n', icon: 'full', name: 'Full quiver', v: [1], text: v => `Fires ${some(v, 'needle')} every turn.` },
  ],
  prism: [
    { k: 'burn', icon: 'lamp', name: 'Longer burn', v: [.3, .6, .9], text: v => `The beam burns ${v} seconds longer.` },
    { k: 'corners', icon: 'mirror', name: 'More mirrors', v: [1, 2, 3], text: v => `The beam reflects ${v === 1 ? 'once' : v === 2 ? 'twice' : 'three times'} more.` },
    { k: 'gd', icon: 'harder', name: 'Hotter', v: [.15, .3, .45], text: v => `The beam does ${pct(v)} more damage.` },
    { k: 'keep', icon: 'clear', name: 'Clearer beam', v: [.05, .1, .15], text: v => `The beam loses ${18 - v * 100}% of its strength at every reflection, not 18%.` },
    { k: 'see', icon: 'sight', name: 'Longer sight', v: [1, 2], text: v => `The aiming line shows ${bounces(v)} reflections, not two.` },
    { k: 'burn', icon: 'full', name: 'Full lamp', v: [.75], text: v => `The beam burns ${v} seconds longer.` },
  ],
  comet: [
    { k: 'warm', icon: 'warm', name: 'Hotter start', v: [1, 2, 3], text: v => `The comet starts as hot as it is after ${v === 1 ? 'one hit' : v + ' hits'}.` },
    { k: 'turns', icon: 'turn', name: 'Thrusters', v: [1, 2], text: v => `Turn the comet ${v === 1 ? 'once' : 'twice'} more per shot.` },
    { k: 'gain', icon: 'heat', name: 'Quick to heat', v: [.1, .2, .3], text: v => `Every hit heats the comet ${pct(v)} more.` },
    { k: 'hard', icon: 'hard', name: 'Hard turn', v: [2, 3, 4], text: v => `Every turn heats the comet as much as ${v === 1 ? 'a hit' : v + ' hits'}.` },
    { k: 'gd', icon: 'harder', name: 'Heavier core', v: [.1, .2, .3], text: v => `The comet does ${pct(v)} more damage.` },
    { k: 'turns', icon: 'full', name: 'Last turn', v: [1], text: () => 'Turn the comet once more per shot.' },
  ],
};
export const POINTS = 15;
// what a gun's skills add up to: { n: 3, gd: .2, ... }
export const skills = (gun, tree = []) => { const o = {}; TREE[gun].forEach((q, i) => { if (tree[i]) o[q.k] = (o[q.k] || 0) + q.v[Math.min(tree[i], q.v.length) - 1]; }); return o; };
export const spent = (tree = []) => tree.reduce((a, n) => a + n, 0), reachable = (tree, i) => !LINKS[i].length || LINKS[i].some(j => tree[j] > 0);
// Choices. The bar says it all: when it is full you choose, at the end of that same turn, whatever is going on. How far apart choices are is up to xpNeed alone.
// A geode is worth GEODE of a bar, by how many Rich geodes you have
export const GEODE = [.5, .75, 1], SEE = 2;                                     // SEE: how many bounces the aiming line shows

// ---------------------------------------------------------------- abilities: v holds the number for each level, `not` the guns it is no use to
// Damage here is always in units of your power, the same whatever you fire. What works by hits grows with your gun by itself. What does a fixed amount once
// a turn would fade to nothing on the way down, so it grows with depth instead. A number means nothing by itself, so the words measure it by a hit of the gun you hold.
// text(v, gun, k, p): p is how many of your hits one point of damage is, k the same with the depth in it (worth)
// gun: it belongs to that gun, and is only ever offered with it. Four to a gun: two come with it, two have a goal that counts what you do with that gun
export const heft = z => 1 + .6 * z;
// h(v, gun): "every so many hits", fair to slow guns
const pc = x => Math.round(x * 100) + '%', nth = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
const every = (v, g) => { const G = GUNS[g] || GUNS.shot; if (G.light) return `Every ${(v / G.w).toFixed(1)} seconds`; if (G.w > 1) return G.w >= v ? 'Every hit' : `${Math.round(G.w / v * 100)}% of hits`; const n = Math.max(1, Math.round(v / G.w)); return n === 1 ? 'Every hit' : n === 2 ? 'Every other hit' : `Every ${nth(n)} hit`; };
const many = (v, g) => /%/.test(every(v, g)), round = { slug: 'slug', prism: 'the beam', needle: 'needle', comet: 'comet', scatter: 'pellet', shot: 'ball' }, it = g => round[g] || 'ball';
export const worth = (gun, gd = 1, zone = 0) => { const p = 1 / (GUNS[gun].dmg * gd); return [heft(zone) * p, p]; };
// so much damage, in hits of your own
const BITS = [[.1, 'a tenth'], [.2, 'a fifth'], [.25, 'a quarter'], [.33, 'a third'], [.5, 'half'], [.67, 'two thirds'], [.75, 'three quarters']], NUMS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], near = (x, l) => l.reduce((a, b) => Math.abs(Math.log(b[0] / x)) < Math.abs(Math.log(a[0] / x)) ? b : a);
export const hits = (x, g) => {
  const beam = g === 'prism'; if (x < .87) { const w = near(x, BITS)[1]; return beam ? `${w === 'half' ? 'half a' : w + ' of a'} second of beam` : w === 'half' ? 'half a hit' : w + ' of a hit'; }
  const h = x < 4 ? Math.round(x * 2) / 2 : Math.round(x), n = Math.floor(h), w = (NUMS[n] || n) + (h > n ? ' and a half' : ''); return beam ? `${w} second${h > 1 ? 's' : ''} of beam` : `${w} of your hits`;
};
const per = (v, l) => l[v - 1];
export const FIRE = 3, GUSH = 3, GOOD = 4, PACES = 5, DARK = 4, SHOWER = 4, STARS = 3;                               // Cinders burn so long, the Geyser comes so often, a good turn is so many rocks, and Momentum counts so many of them. Every so many turns it goes dark, and Meteors fall. STARS: rocks to a Constellation.
export const SET = 3, NEAR = 130, FARTHEST = 420, FLAMES = 4;       // Full set: so many kinds of rock. Static: a shot that flew at least NEAR carries lightning, all of it from FARTHEST on. A trail burns a rock from so many sides at most
export const TWIN = .6;                                                           // Cleave gives a gun with a single shot another whole gun: it does this much of what the card would say
export const ABIL = {
  blast: { name: 'Charge', v: [15, 11, 8], text: (v, g) => g === 'prism' ? `${every(v, g)}, the beam sets off an explosion that damages nearby rock.` : `${every(v, g)} explode${many(v, g) ? '' : 's'} and damage${many(v, g) ? '' : 's'} nearby rock.` },
  split: { name: 'Cleave', v: [.6, .8, 1], not: ['needle', 'prism'], text: (v, g) => `${g === 'comet' ? 'The comet' : 'Each ' + it(g)} splits in two on its first hit. The extra ${it(g)} does ${pc(g === 'comet' ? v * TWIN : v)} damage.` },
  shard: { name: 'Shrapnel', v: [2, 3, 5], text: (v, g, k) => `Every rock you break throws out ${v} shards, each as strong as ${hits(2.5 * k, g)}.` },
  key: { name: 'Keystone', v: [.4, .75, 1.2], text: v => `Dark rock, which holds up the rock around it, takes ${pc(v)} more damage.` },
  acid: { name: 'Acid', v: [1.5, 2.5, 4], text: (v, g, k) => `What you hit corrodes after every turn, as strong as ${hits(v * k, g)}.` },
  cave: { name: 'Knock-on', v: [.15, .25, .4], text: v => `When rock breaks or falls, the rock behind it takes ${pc(v)} of its full strength.` },
  arc: { name: 'Arc', v: [13, 10, 7], text: (v, g) => g === 'prism' ? `${every(v, g)}, lightning jumps to three more rocks.` : `${every(v, g)} send${many(v, g) ? '' : 's'} lightning to three more rocks.` },
  echo: { name: 'Echo', v: [.25, .4, .55], not: ['prism'], text: v => `Whatever took the most damage takes ${pc(v)} of it again at the end of the turn.` },
  facet: { name: 'Facet', v: [.07, .12, .17], text: (v, g) => g === 'prism' ? `The beam does triple damage ${pc(v)} of the time.` : `${pc(v)} of hits find a flaw in the rock, and do triple damage.` },
  frac: { name: 'Fracture', v: [.15, .25, .35], text: v => `Rock shatters as soon as it drops below ${pc(v)} strength.` },
  hot: { name: 'Hot seam', v: [.5, .8, 1.2], text: v => `One column glows every turn. Everything in it takes ${pc(v)} more damage.` },
  under: { name: 'Undercut', v: [5, 4, 3], text: v => `Every ${nth(v)} turn, the weakest dark rock in view breaks loose and falls.` },
  frost: { name: 'Frost', v: [.2, .35, .5], text: v => `Rock you hit freezes. When it breaks, frozen rock it touches loses ${pc(v)} of its full strength.` },
  cinder: { name: 'Cinders', v: [4, 7, 11], text: (v, g, k) => `Broken rock burns rock beside it for 3 turns, as strong as ${hits(v * k, g)}.` },
  keg: { name: 'Powder keg', v: [.25, .4, .6], text: v => `${pc(v)} of broken rock leaves a gas pocket. It explodes when hit, or a turn later.` },
  geyser: { name: 'Geyser', v: [6, 11, 18], text: (v, g, k) => `Every ${nth(GUSH)} turn, the fullest column erupts, as strong as ${hits(v * k, g)}.` },
  gold: { name: 'Prospector', v: [1, 2, 3], text: v => `Each gem you pick up breaks the ${v > 1 ? `${v === 2 ? 'two' : 'three'} nearest rocks` : 'nearest rock'}.` },
  pace: { name: 'Momentum', v: [.06, .1, .16], text: v => `Every turn in a row with ${GOOD} rocks broken or a guardian hit adds ${pc(v)} damage, up to ${pc(v * PACES)}.` },
  last: { name: 'Last stand', v: [1.2, 1.8, 2.5], text: v => `On your last shield, all damage goes up ${pc(v)}.` },
  // what your shots do on their way, not where they hit
  trail: { name: 'Burning trail', v: [.7, 1.2, 1.9], text: (v, g, k) => `Fire trails ${g === 'prism' ? 'the beam' : 'your shots'} and burns the rock beside it, as strong as ${hits(v * k, g)}.` },
  volt: { name: 'Static', v: [1.8, 2.8, 4.4], text: (v, g, k, p) => g === 'prism' ? 'A long beam builds up a charge, which strikes the nearest rock as lightning.' : `Shots that flew far send lightning to the nearest rock, as strong as ${hits(v * (GUNS[g] || GUNS.shot).w * p, g)}.` },
  ghost: { name: 'Afterimage', v: [.15, .25, .4], text: v => `Your last shot is fired again along with the new one, for ${pc(v)} of its damage.` },
  bounty: { name: 'Bounty', v: [.005, .0075, .01], text: v => `Break the rock that is marked each turn, and damage goes up ${+(v * 100).toFixed(2)}% for this run.` },
  full: { name: 'Full set', v: [4, 3, 2], text: v => `Break 3 kinds of rock in one turn to stop the ground. Ready again after ${v} turns.` },
  light: { name: 'Travel light', v: [.06, .1, .15], text: v => `All damage goes up ${pc(v)} for every empty ability slot.` },
  // for guardians
  rip: { name: 'Riposte', v: [.12, .18, .25], text: v => `Every shield you lose in a fight with a guardian costs it ${pc(v)} of its full strength.` },
  soon: { name: 'Deadline', v: [6, 7, 8], text: v => `Beat a guardian within ${v} turns, and take one more of its rewards.` },
  stun: { name: 'Stagger', v: [.1, .08, .06], text: v => `A guardian that loses ${pc(v)} strength in one turn misses a move. Never two in a row.` },
  // from past the black hole: their goals are all out there
  eclipse: { name: 'Eclipse', v: [.8, 1.4, 2.2], text: v => `Every ${nth(DARK)} turn goes dark. Dark rock and guardians then take ${pc(v)} more damage.` },
  link: { name: 'Constellation', v: [.2, .3, .45], text: v => `The first three things you hit each turn share ${pc(v)} of the damage any of them takes.` },
  meteor: { name: 'Meteors', v: [8, 14, 22], text: (v, g, k) => `Every ${nth(SHOWER)} turn, meteors hit the 3 strongest things, as strong as ${hits(v * k, g)}.` },
  anti: { name: 'Antimatter', v: [.15, .25, .4], text: v => `A broken rock breaks every rock beside it of about its strength, within ${pc(v)}.` },
  time: { name: 'Time dilation', v: [1, 2, 3], text: v => `${['Once', 'Twice', 'Three times'][v - 1]} a layer, time stops when rock or a guardian is about to cross the line.` },
  quake: { name: 'Tremor', v: [.7, 1.2, 2], text: (v, g, k) => `After every turn a tremor hits everything in view, as strong as ${hits(v * k, g)}.` },
  ricochet: { name: 'Ricochet', v: [.6, 1, 1.6], not: ['slug', 'needle'], text: (v, g) => `${g === 'prism' ? 'The beam does' : 'Shots do'} ${v === 1 ? 'double' : pc(v) + ' more'} damage on the way back up to you.` },
  // steel shot
  boulder: { gun: 'shot', name: 'Boulder', v: [3, 4, 6], text: v => `Your last ball is a boulder. It does ${per([3, 4, 6].indexOf(v) + 1, ['triple', 'four times the', 'six times the'])} damage, and rolls through rock it breaks.` },
  pierce: { gun: 'shot', name: 'Tungsten tip', v: [2, 4, 7], text: v => `Your first ${NUMS[v]} balls go straight through the first rock they hit.` },
  bank: { gun: 'shot', name: 'Bank shot', v: [.3, .45, .7], text: v => `Every side wall a ball bounces off makes it ${pc(v)} stronger. Three walls at most.`, goal: { text: 'Break 200 rocks off a side wall', n: 200 } },
  back: { gun: 'shot', name: 'Trapdoor', v: [1, 1.75, 3], text: v => `Balls fall through the floor once, and come in again at the top with ${v === 1 ? 'double' : pc(v) + ' more'} damage.`, goal: { text: 'Break 10 rocks in one turn, 30 times', n: 30 } },
  // heavy slug
  crush: { gun: 'slug', name: 'Gathering', v: [.25, .4, .6], text: v => `Every rock a slug breaks makes it ${pc(v)} stronger, and no longer slows it down.` },
  spring: { gun: 'slug', name: 'Spring steel', v: [1, 2, 3], text: v => `A slug springs back up off rock that holds, and lands again. ${per(v, ['Once', 'Twice', 'Three times'])} per lob.` },
  after: { gun: 'slug', name: 'Aftershock', v: [.5, .8, 1.2], text: v => `Every shockwave strikes again at the end of the turn, at ${pc(v)} of its strength.`, goal: { text: 'Hit 5 rocks with one shockwave, 40 times', n: 40 } },
  sledge: { gun: 'slug', name: 'Sledgehammer', v: [.5, .75, 1.1], text: v => `Hitting dark rock also hurts all the rock joined to it, for ${pc(v)} of the damage.`, goal: { text: 'Break 200 dark rocks', n: 200 } },
  // scatter
  barrel: { gun: 'scatter', name: 'Second barrel', v: [.35, .5, .7], text: v => `You get a second shot every turn, with ${pc(v)} of the pellets. Aim it wherever you like.` },
  muzzle: { gun: 'scatter', name: 'Muzzle blast', v: [2.5, 4, 6], text: (v, g) => `Each shot first blasts the top three rows, as strong as ${hits(v, g)}.` },
  rubber: { gun: 'scatter', name: 'Rubber', v: [.2, .3, .45], text: v => `Everything a pellet hits, walls too, makes it ${pc(v)} stronger.`, goal: { text: 'Hit 8 rocks with one shot, 40 times', n: 40 } },
  choke: { gun: 'scatter', name: 'Full choke', v: [.35, .55, .8], text: v => `The tighter you aim, the harder pellets hit: up to ${pc(v)} more damage.`, goal: { text: 'Break 150 rocks with a tight spread', n: 150 } },
  // needles
  wire: { gun: 'needle', name: 'Tripwire', v: [1, 2, 3], text: (v, g) => `The row is twice as wide, with wires between the needles as strong as ${hits(v, g)}.` },
  fuse: { gun: 'needle', name: 'Fuse', v: [.6, 1, 1.5], text: (v, g) => `Every needle explodes where it sticks, as strong as ${hits(v, g)}.` },
  pins: { gun: 'needle', name: 'Pincushion', v: [.25, .4, .6], text: v => `The row is half as wide. Every needle in a rock makes pulling them out hurt ${pc(v)} more.`, goal: { text: 'Put 4 needles into one rock, 40 times', n: 40 } },
  core: { gun: 'needle', name: 'Core sample', v: [.5, .9, 1.4], text: v => `Once a needle has hit dark rock, it does ${pc(v)} more damage for the rest of the turn.`, goal: { text: 'Hit dark rock 800 times', n: 800 } },
  // light
  kindle: { gun: 'prism', name: 'Kindling', v: [.25, .4, .6], text: v => `Every rock the beam breaks adds ${v} seconds to it, up to ${PT.fed} more a turn.` },
  point: { gun: 'prism', name: 'Burning point', v: [.7, 1.2, 1.8], text: v => `Hold the beam on one rock and it grows stronger, by up to ${pc(v)} within a second.` },
  fork: { gun: 'prism', name: 'Fork', v: [.35, .5, .7], text: v => `Where the beam hits its first rock, a second one goes straight on through, at ${pc(v)} strength.`, goal: { text: 'Break 100 rocks after the third reflection', n: 100 } },
  wide: { gun: 'prism', name: 'Wide lens', v: [.25, .4, .6], text: v => `Rock next to what the beam hits takes ${pc(v)} of the damage too.`, goal: { text: 'Burn 8 rocks in one turn, 40 times', n: 40 } },
  // comet
  flare: { gun: 'comet', name: 'Flare', v: [.7, 1.1, 1.6], text: v => `Turning the comet makes it explode for ${pc(v)} of a hit. The hotter, the harder.` },
  burn: { gun: 'comet', name: 'Burn through', v: [9, 7, 5], text: v => `From its ${nth(v)} hit on, the comet goes straight through rock instead of bouncing off it.` },
  twin: { gun: 'comet', name: 'Twin', v: [.35, .5, .7], text: v => `A second comet flies the mirrored way, with ${pc(v)} of the damage.`, goal: { text: 'Break 8 rocks in one turn, 25 times', n: 25 } },
  ember: { gun: 'comet', name: 'Ember', v: [.25, .35, .5], text: v => `The comet starts with ${pc(v)} of the heat it had when it came home last turn.`, goal: { text: 'Hit 30 times in one turn', n: 30, top: true } },
};
// PT: the rest of their numbers. bank: so many walls count. spring: what a spring gives back of the speed. rows: how far a Muzzle blast reaches. hold: how long the beam takes to its strongest. fed: the most a Kindling adds
export const PT = { bank: 3, spring: .78, rows: 3, wire: 2, pins: .5, hold: 1, fed: 3 };
export const GUNABIL = Object.fromEntries(Object.keys(GUNS).map(g => [g, Object.keys(ABIL).filter(id => ABIL[id].gun === g)])), isFree = id => !ABIL[id].goal;
// ---------------------------------------------------------------- active abilities: you decide when. They come from guardians, have slots of their own, and need some turns before they can be used again
// how: 'spot' and 'column' are dragged to where they go; 'now' happens at once; 'turn' is for the shot about to be fired, and can be taken back until then.
// cd: turns until it is ready again. What they do is a share of a thing's own full strength, so it is worth the same at any depth. FOE: that share, of a guardian
export const FOE = { dyn: [.12, .16, .2], drill: [.12, .16, .2], bolt: [.15, .2, .25], hole: .02 }, DYNR = 100, BOLTS = 6, HAUL = 3, HOLD = 2;
const costs = (id, v) => `${+(FOE[id][ACTS[id].v.indexOf(v)] * 100).toFixed(1)}%`;
export const ACTS = {
  dyn: { name: 'Dynamite', how: 'spot', v: [.6, .8, 1], cd: [12, 12, 12], text: v => `Drag it onto a spot. Rock around it loses ${v === 1 ? 'all' : pc(v)} of its full strength, a guardian ${costs('dyn', v)}.` },
  drill: { name: 'Drill', how: 'column', v: [.6, .8, 1], cd: [10, 10, 10], text: v => `Drag it over a column. Rock in it loses ${v === 1 ? 'all' : pc(v)} of its full strength, a guardian ${costs('drill', v)}.` },
  brace: { name: 'Brace', how: 'turn', v: [HOLD, HOLD, HOLD], cd: [14, 12, 10], text: () => `For ${NUMS[HOLD]} turns the ground does not rise, and a guardian stands still.` },
  winch: { name: 'Winch', how: 'now', v: [HAUL, HAUL, HAUL], cd: [16, 14, 12], text: () => `Pulls the ground back down ${NUMS[HAUL]} rows, with everything in it.` },
  over: { name: 'Overcharge', how: 'turn', v: [2, 2.5, 3], cd: [12, 12, 12], text: (v, g) => `${g === 'prism' ? 'The beam does' : 'Your shots do'} ${v === 3 ? 'four times the' : v === 2 ? 'triple' : 'three and a half times the'} damage this turn.` },
  bolt: { name: 'Thunderbolt', how: 'now', v: [.7, .85, 1], cd: [12, 12, 12], text: v => `Strikes the ${NUMS[BOLTS]} strongest rocks for ${v === 1 ? 'all' : pc(v)} of their strength, a guardian for ${costs('bolt', v)}.` },
  freeze: { name: 'Cold snap', how: 'now', v: [.5, .7, .9], cd: [14, 14, 14], text: v => `Freezes all rock. What breaks takes ${pc(v)} off the frozen rock beside it.` },
  refire: { name: 'Second go', how: 'turn', v: [1, 1, 1], cd: [12, 10, 8], text: () => 'You fire once more this turn. Aim it wherever you like.' },
  guard: { name: 'Bulwark', how: 'turn', v: [HOLD, HOLD, HOLD], cd: [16, 14, 12], text: () => `Nothing can break your shields for ${NUMS[HOLD]} turns.` },
  hole: { name: 'Singularity', how: 'spot', v: [6, 8, 10], cd: [12, 12, 12], text: v => `Drag it onto a spot. A black hole opens there and swallows the ${NUMS[v]} nearest rocks.` },
};
export const BELT = 1, BELTMAX = 3, STARTACTS = ['dyn', 'brace', 'drill', 'winch'];
// What anyone can be offered beside abilities. They take no slot
export const PARTS = {
  dense: { name: 'Harder hits', max: 4, text: () => 'All damage goes up 12% for the rest of this run.' },
  hull: { name: 'Extra shield', max: 3, text: () => 'You carry one more shield for this run.' },
  rich: { name: 'Good seam', max: 2, text: () => 'Gems are worth 40% more for this run.' },
};
// Two abilities, both at level 2 or more, make an alloy: both of them at full level in one slot, and one thing more that neither does alone. That one thing is its text. Known once you are past the Leviathan
export const RIPE = 2, ALLOYS = {
  cluster: { of: ['split', 'blast'], name: 'Cluster', text: 'Shots explode as they split in three.' },
  tempest: { of: ['arc', 'blast'], name: 'Tempest', text: 'Every explosion sends out lightning.' },
  storm: { of: ['arc', 'frost'], name: 'Storm', text: 'Lightning strikes six rocks, and freezes them.' },
  thunder: { of: ['volt', 'arc'], name: 'Thunder', text: 'Lightning from Static strikes three rocks, not one.' },
  wildfire: { of: ['trail', 'cinder'], name: 'Wildfire', text: 'The trail behind your shots burns for three turns.' },
  steam: { of: ['trail', 'frost'], name: 'Steam', text: 'Where the trail touches frozen rock, steam bursts out and hurts everything near.' },
  vitriol: { of: ['acid', 'shard'], name: 'Vitriol', text: 'Acid spreads to every rock beside it.' },
  shatter: { of: ['frac', 'acid'], name: 'Chain break', text: 'Rock that shatters bursts, and hurts the rock around it.' },
  slide: { of: ['cave', 'key'], name: 'Landslide', text: 'What Knock-on passes on bursts, and hurts everything around the rock behind.' },
  diamond: { of: ['facet', 'shard'], name: 'Diamond', text: 'Every triple hit throws out a shard.' },
  mirage: { of: ['ghost', 'echo'], name: 'Mirage', text: 'Your last two shots are fired again, not one.' },
  jackpot: { of: ['bounty', 'gold'], name: 'Jackpot', text: 'The marked rock leaves a gem.' },
  nothing: { of: ['light', 'last'], name: 'All in', text: 'Every broken shield counts as an empty slot.' },
  upheaval: { of: ['quake', 'geyser'], name: 'Upheaval', text: 'The geyser erupts in three columns, not one.' },
  perpetual: { of: ['pace', 'full'], name: 'Perpetual', text: 'Momentum never runs out.' },
};
export const SLOTS = 3, SLOTMAX = 6;
// Sorts of upgrade: a passive ability fills a slot and works by itself, an active one waits for you, a boost is plain gain. Shown by shape (docs/ART.md)
export const kind = id => ALLOYS[id] ? 'alloy' : PARTS[id] ? 'boost' : ACTS[id] ? 'active' : 'ability', KIND = { ability: 'Ability', active: 'Active ability', alloy: 'Alloy', boost: 'Boost', gun: 'Gun' }, any = id => ABIL[id] || ACTS[id] || ALLOYS[id] || PARTS[id];
// What each works on: a card, a tip and every list say so. Whatever is not named here works on guardians too (check.js tries them all)
// what came from past the black hole looks it, wherever it is offered
export const COSMIC = ['eclipse', 'link', 'meteor', 'anti', 'hole', 'time'];
export const ROCKONLY = ['key', 'frac', 'under', 'anti', 'full', 'sledge', 'core', 'crush', 'winch', 'freeze'], FOEONLY = ['stun', 'rip', 'soon'], reach = id => ABIL[id] || ALLOYS[id] || ACTS[id] ? ROCKONLY.includes(id) ? 'Rock only' : FOEONLY.includes(id) ? 'Guardians only' : 'Guardians too' : '';
export const NEW = ['blast', 'split', 'shard', 'acid'];                          // run one. The rest have goals: UNLOCK

// ---------------------------------------------------------------- what you keep: the workshop. About you, never about one gun. All of it can be seen from the start
export const SHOP = {
  slot: { name: 'Bigger bag', text: l => `Carry ${SLOTS + l + 1} passive abilities`, more: 'Every passive ability takes a slot. When all are taken, you have to give one up to fit another.', cost: [60, 240, 650] },
  belt: { name: 'Tool belt', text: l => `Carry ${l + 2} active abilities`, more: 'Active abilities come from guardians, and you choose when to use them. They have slots of their own.', cost: [300, 1200] },
  prime: { name: 'Running start', text: l => `Ability bar starts ${['1/3', '2/3', 'almost'][l] || 'almost'} full`, more: 'Each time the bar fills you choose an ability, so your first one comes sooner.', cost: [30, 90, 220] },
  temper: { name: 'Tempering', text: () => '+10% damage, any gun', more: 'Each level adds another 10%.', cost: [40, 90, 180, 340, 600] },
  bane: { name: 'Cold chisel', text: () => '+15% damage to guardians', more: 'A guardian waits at the end of every layer. Each level adds another 15%.', cost: [120, 320, 700] },
  hull: { name: 'Second skin', text: () => 'Start with 1 more shield', more: 'You lose a shield when rock reaches your line. With the last one, the run is over.', cost: [100, 420] },
  reach: { name: 'Wider catch', text: l => `Pick up gems ${['farther away', 'farther still', 'even farther'][l]}`, more: 'A shot picks up the gems it passes. With each level it can pass farther away.', cost: [60, 180, 400] },
  reroll: { name: 'Second look', text: () => '1 more card swap per run', more: 'When you do not like the cards you are offered, you can swap them for new ones.', cost: [70, 200, 450] },
  assay: { name: 'Assay', text: () => 'Gems are worth 12% more', more: 'Each level adds another 12% to the gems you bring home.', cost: [80, 220, 480] },
  start: { name: 'Packed bag', text: () => 'Choose a starting ability', more: 'You choose it from cards before your first shot, in every run.', cost: [160] },
  notes: { name: 'Good notes', text: l => `Guns level up ${(l + 1) * 10}% faster`, more: 'Guns gain experience as you dig. Each level is a point for their skills.', cost: [150, 400, 900] },
  geode: { name: 'Rich geodes', text: l => `Geodes fill ${['3/4 of the', 'the whole'][l]} bar`, more: 'Break a geode and your ability bar jumps ahead. Without this it fills half.', cost: [250, 700] },
  mend: { name: 'Welder', text: () => 'Repair 1 shield per guardian', more: 'Each time you get past a guardian, you get back a shield you have lost.', cost: [300] },
  ledge: { name: 'Better repair', text: () => 'Health reward: 3 shields', more: 'After a guardian you can take Health instead of an ability. Without this it repairs two shields.', cost: [350] },
  ban: { name: 'Left at home', text: l => l ? 'Never be offered one more' : 'Never be offered one ability', more: 'You choose which on the Abilities page, and can change it at any time.', cost: [400, 900, 1600] },
  four: { name: 'Fourth card', text: () => 'Choose from 4 cards', more: 'You see one more card each time you choose an ability.', cost: [700] },
  wind: { name: 'Dead man’s switch', text: () => 'Survive death once per run', more: 'When your last shield goes, a blast clears the shaft and you carry on with one shield.', cost: [900] },
  // far: what works past the Centre and nowhere else
  map: { far: 1, name: 'Star map', text: l => `Black hole: pick ${9 + l} abilities`, more: 'A run that starts at the black hole begins with abilities of your choice. Without this, there are eight.', cost: [1500, 3000] },
  third: { far: 1, name: 'Third skin', text: () => '1 more shield past the Centre', more: 'It does nothing on the way down to the Centre.', cost: [3000] },
  disc: { far: 1, name: 'Star forged', text: () => '+10% damage past the Centre', more: 'It adds to Tempering, and does nothing on the way down to the Centre.', cost: [2500, 3500] },
  hands: { far: 1, name: 'Two hands', text: () => '2 rewards past the Centre', more: 'After each guardian out there you take two of the rewards you are offered, not one.', cost: [3500] },
  again: { far: 1, needs: 'wind', name: 'Second switch', text: () => 'Survive past the Centre too', more: 'The Dead man’s switch then saves you once more, past the Centre.', cost: [4000] },
};
export const CATCH = [14, 34, 58, 86], BANLEAST = 6, FIRSTWIN = 1000, FIRSTOUT = 2000, PAY = [50, 25], PACK = { abil: 8, dense: 2, level: 17 }, SHELF = [['Abilities', ['slot', 'belt', 'start', 'prime', 'four', 'reroll', 'ban', 'map', 'hands']], ['Shields', ['hull', 'mend', 'ledge', 'wind', 'third', 'again']], ['Strength', ['temper', 'bane', 'disc']], ['Finds', ['assay', 'reach', 'geode', 'notes']]];                 // PACK: what you choose at the start when you begin at the black hole, and how far on you are. PAY: gems on the ledge, and how many more for every layer. CATCH: how near a shot must pass to pick something up. BANLEAST: abilities that must be left to be offered

// ---------------------------------------------------------------- what opens the other abilities. see: what you must have met to be told how. at(stats) counts toward n
const down = id => s => s.beat.includes(id) ? 1 : 0;
export const UNLOCK = {
  ricochet: { text: 'Break 100 rocks', n: 100, at: s => s.rocks },
  cave: { text: 'Drop 8 rocks in one turn', n: 8, at: s => s.fallTurn },
  pace: { text: 'Break 4 rocks a turn, 6 turns in a row', n: 6, at: s => s.streak },
  key: { text: 'Break 100 dark rocks', n: 100, at: s => s.dark },
  gold: { text: 'Pick up 60 gems on the way', n: 60, at: s => s.gems },
  arc: { text: 'Set off 15 gas pockets', n: 15, at: s => s.gas, see: 'gas' },
  under: { text: 'Drop 450 rocks', n: 450, at: s => s.fell },
  echo: { text: 'Break 5 geodes', n: 5, at: s => s.geodes, see: 'geode' },
  frost: { text: 'Beat the Nautilus', n: 1, at: down('nautilus'), see: 'boss-nautilus' },
  last: { text: 'Beat a guardian on your last shield', n: 1, at: s => s.brink, see: 'boss' },
  frac: { text: 'Break 40 slabs', n: 40, at: s => s.slabs, see: 'slab' },
  quake: { text: 'Beat the Fault', n: 1, at: down('fault'), see: 'boss-fault' },
  keg: { text: 'Set off 50 gas pockets', n: 50, at: s => s.gas, see: 'gas' },
  facet: { text: 'Beat the Thunderegg', n: 1, at: down('egg'), see: 'boss-egg' },
  hot: { text: 'Beat the Garnet', n: 1, at: down('garnet'), see: 'boss-garnet' },
  cinder: { text: 'Break 15 vents', n: 15, at: s => s.vents, see: 'vent' },
  stun: { text: 'Beat 3 guardians without losing a shield', n: 3, at: s => s.clean, see: 'boss' },
  volt: { text: 'Hit 40 times in one turn', n: 40, at: s => s.hitTurn },
  trail: { text: 'Break 400 rocks', n: 400, at: s => s.rocks },
  bounty: { text: 'Pick up 150 gems on the way', n: 150, at: s => s.gems },
  ghost: { text: 'Break 4 rocks a turn, 10 turns in a row', n: 10, at: s => s.streak },
  light: { text: 'Beat 10 guardians', n: 10, at: s => s.bosses, see: 'boss' },
  soon: { text: 'Beat 20 guardians', n: 20, at: s => s.bosses, see: 'boss' },
  rip: { text: 'Beat 4 guardians on your last shield', n: 4, at: s => s.brink, see: 'boss' },
  full: { text: 'Break 20 geodes', n: 20, at: s => s.geodes, see: 'geode' },
  geyser: { text: 'Beat the Swell', n: 1, at: down('swell'), see: 'boss-swell' },
  eclipse: { text: 'Beat the Binary', n: 1, at: down('binary'), see: 'boss-binary' },
  link: { text: 'Break 60 moons', n: 60, at: s => s.moons, see: 'moon' },
  meteor: { text: 'Leave 30 protostars until they light up', n: 30, at: s => s.lit, see: 'star' },
  anti: { text: 'Break 40 rocks of dark matter', n: 40, at: s => s.murk, see: 'veil' },
  time: { text: 'Get out of the galaxy', n: 1, at: s => s.outs, see: 'boss-lens' },
  // the active ones
  over: { text: 'Beat the Plume', n: 1, at: down('plume'), see: 'boss-plume' },
  refire: { text: 'Break 4 rocks a turn, 8 turns in a row', n: 8, at: s => s.streak },
  bolt: { text: 'Set off 30 gas pockets', n: 30, at: s => s.gas, see: 'gas' },
  freeze: { text: 'Break 80 slabs', n: 80, at: s => s.slabs, see: 'slab' },
  guard: { text: 'Beat 5 guardians', n: 5, at: s => s.bosses, see: 'boss' },
  hole: { text: 'Beat the Lens', n: 1, at: down('lens'), see: 'boss-lens' },
};

// ---------------------------------------------------------------- looks. What they look like is in looks.js; here is what they are called, what opens each and what it costs then.
// A metal is for one gun, and opens as that gun is played. Shots and trails fit them all. see: as with abilities, what you must have met to be told
export const LOOKS = {
  metal: {
    steel: { name: 'Steel and brass' }, blued: { name: 'Blued steel', level: 4, cost: 400 }, copper: { name: 'Old copper', level: 8, cost: 900 }, obsidian: { name: 'Obsidian and gold', level: 12, cost: 1800 },
    meteor: { name: 'Meteorite iron', level: 15, cost: 3000 }, horizon: { name: 'Event horizon', out: 1, cost: 4000 },
  },
  shot: {
    plain: { name: 'Plain' }, pearl: { name: 'Pearl', text: 'Break 10 geodes', n: 10, at: s => s.geodes, see: 'geode', cost: 300 }, ice: { name: 'Ice', text: 'Break 5,000 rocks', n: 5000, at: s => s.rocks, cost: 600 },
    onyx: { name: 'Onyx', text: 'Beat the Centre', n: 1, at: down('centre'), see: 'boss-centre', cost: 900 }, moon: { name: 'Moon', text: 'Break 60 moons', n: 60, at: s => s.moons, see: 'moon', cost: 1200 },
    ringed: { name: 'Ringed planet', text: 'Beat the Binary', n: 1, at: down('binary'), see: 'boss-binary', cost: 1800 }, corona: { name: 'Corona', text: 'Beat the Lens', n: 1, at: down('lens'), see: 'boss-lens', cost: 2500 },
  },
  trail: {
    plain: { name: 'Plain' }, dust: { name: 'Dust', text: 'Drop 1,000 rocks', n: 1000, at: s => s.fell, cost: 300 }, ember: { name: 'Embers', text: 'Break 40 vents', n: 40, at: s => s.vents, see: 'vent', cost: 600 },
    frost: { name: 'Frost', text: 'Beat the Nautilus', n: 1, at: down('nautilus'), see: 'boss-nautilus', cost: 900 }, star: { name: 'Stardust', text: 'Leave 30 protostars until they light up', n: 30, at: s => s.lit, see: 'star', cost: 1200 },
    aurora: { name: 'Aurora', text: 'Beat the Red Giant', n: 1, at: down('giant'), see: 'boss-giant', cost: 1800 }, shift: { name: 'Redshift', text: 'Get out of the galaxy', n: 1, at: s => s.outs, see: 'boss-lens', cost: 2500 },
  },
};

// ---------------------------------------------------------------- guardians. Bodies and behaviour are in bosses.js
// The first you ever meet in each layer, top to bottom
export const BOSSES = [
  { id: 'root', name: 'Taproot', text: 'Its roots climb toward the line. Cut them low and everything above falls off.', r: 57, hp: .6 },
  { id: 'levi', name: 'The Leviathan', text: 'Break it link by link before the skull reaches the line.', r: 60, hp: 1 },
  { id: 'fault', name: 'The Fault', text: 'Solid rock with one gap, and the gap moves. Shoot through it to reach the core.', r: 60, hp: .85 },
  { id: 'garnet', name: 'The Garnet', text: 'The green crystals feed and shield it. Break them first.', r: 60, hp: .55 },
  { id: 'plume', name: 'The Plume', text: 'It erupts after four turns. Do enough damage to calm it.', r: 60, hp: 1.1 },
  { id: 'dynamo', name: 'The Dynamo', text: 'Only the lit pole takes damage. It pushes your shots aside and gathers iron in front of it.', r: 60, hp: .85 },
  { id: 'centre', name: 'The Centre', text: 'It changes twice. First a shell with one gap, then eruptions, then a pull that bends your shots.', r: 72, say: ['Its shell has one gap, which turns every turn. Shoot into it.', 'It erupts after four turns. Do enough damage to calm it.', 'It pulls your shots in one turn and pushes them away the next. The plates round it block them.'], hp: 1.1 },
  { id: 'binary', name: 'The Binary', text: 'Put one star out, and four turns later the other lights it again. Put out both.', r: 36, hp: 1.15 },
  { id: 'giant', name: 'The Red Giant', text: 'A third of what you knock off hangs beside it as gas. Break it next turn, or it falls back in.', r: 86, hp: .95 },
  { id: 'lens', name: 'The Lens', text: 'You cannot see it, but your shots bend toward it. A hit makes it show, until it slips away again.', r: 40, hp: 1.15 },
];
// and the ones that may be there instead, once you have been through that layer
export const RIVALS = [
  { id: 'warren', name: 'The Warren', text: 'Every open burrow pushes earth up at you. Close them one at a time.', r: 60, hp: .75 },
  { id: 'nautilus', name: 'The Nautilus', text: 'Its shell stops most damage. Hit the soft mouth, on the side it swims toward.', r: 60, hp: .75 },
  { id: 'arch', name: 'The Arch', text: 'The lit stone takes double damage. A stone with nothing on either side of it falls.', r: 60, hp: 1.25 },
  { id: 'egg', name: 'The Thunderegg', text: 'Break a hole in the shell and hit the crystal inside. The shell turns, and slowly closes.', r: 60, hp: .52 },
  { id: 'swell', name: 'The Swell', text: 'Break it and it splits in two. The smaller ones rise faster.', r: 60, hp: .85 },
  { id: 'eddy', name: 'The Eddy', text: 'It carries your shots round with it, the other way every turn. The iron moons block them.', r: 60, hp: .7 },
];
export const FOES = [...BOSSES, ...RIVALS], foe = id => FOES.find(b => b.id === id);
// what to know about the one in front of you, as it is now
export const about = b => foe(b.id).say?.[b.phase || 0] || foe(b.id).text;
// who waits at the end of a layer
export const foeAt = (zone, foes) => { const z = Math.min(zone, LAST), a = BOSSES[z], b = RIVALS[z]; return b && foes?.[z] === b.id ? b : a; };

// Pressure: set before a run, once you have been through the Centre. Every step keeps the ones before it. One ladder, whatever gun you climb it with
export const HEAT = [null, 'Rock is 12% harder.', 'Guardians rise faster.', 'One shield fewer.', 'More of the rock is dark.', 'Choosing Health repairs one shield fewer.', 'Rock is 28% harder.', 'Guardians are a quarter tougher.', 'Special rocks appear twice as often.', 'Abilities come 20% slower.', 'Guardians move twice every third turn.'], HEATS = 10;
export const heatHp = h => h >= 6 ? 1.28 : h >= 1 ? 1.12 : 1;

// ---------------------------------------------------------------- balance
// Strength of an ordinary rock where each layer begins; it climbs evenly between
export const HP = { at: [4.2, 11, 25.5, 49, 97, 188, 325, 620, 850, 1550, 2800], boss: 17 }, ROOM = [3, 3, 2, 2, 2, 2, 2];   // ROOM: rows of clear ground you are let fall to, layer by layer
// What the ground is made of, layer by layer. cover: the share of it that is rock. size: cells to a clump. bury: how far the rock that holds a clump
// tends to sit behind the rest of it. dark: the odds of any other rock being fixed as well. Keep cover well under .55, or clumps run together. soft: weaker than its depth, for those who begin there
export const GROUND = {
  soil: { cover: .42, size: [3, 6], bury: .2 }, lime: { cover: .44, size: [4, 8], bury: .4 }, granite: { cover: .47, size: [5, 9], bury: .6 }, upper: { cover: .45, size: [4, 8], bury: .8 },
  lower: { cover: .47, size: [4, 9], bury: 1 }, outer: { cover: .42, size: [2, 5], bury: 0 }, inner: { cover: .49, size: [5, 10], bury: 1, dark: .06 },
  disc: { cover: .38, size: [2, 5], bury: .3, soft: .9 }, arms: { cover: .45, size: [4, 8], bury: .6 }, halo: { cover: .45, size: [4, 9], bury: .5 },
};
// Once you have been through a layer it may be different ground the next time. Never the same twice in one run. not: the layers it does not suit
const FLOATS = [5];
export const SEAMS = {
  vein: { name: 'Gem vein', line: 'More than twice the gems, in harder rock.' },
  damp: { name: 'Firedamp', line: 'Gas pockets everywhere.' },
  pocket: { name: 'Crystal cave', line: 'Far more geodes.' },
  hang: { name: 'Hanging rock', line: 'Bigger clumps, each still held by one anchor.', not: FLOATS, size: 1.75 },
  cols: { name: 'Columns', line: 'Tall rock with narrow gaps.', not: FLOATS, shapes: [[1, 1, 1], [1, 2, 3], [1, 3, 4], [1, 4, 1]] },
  beds: { name: 'Beds', line: 'Wide, flat rock. The way through is round the ends.', not: FLOATS, shapes: [[1, 1, 1], [2, 1, 2], [3, 1, 4], [4, 1, 2]] },
};
// Past the black hole the ground is of other kinds: each brings something that belongs to one layer into the others. add: what, and how often to a stretch
export const FARSEAMS = {
  warp: { name: 'Folded space', line: 'Wormholes everywhere.', add: 'gate' },
  swarm: { name: 'Moon swarm', line: 'Dark rock with moons of its own.', add: 'moon', not: [7] },
  nursery: { name: 'Star nursery', line: 'Protostars everywhere.', add: 'star', not: [8] },
  field: { name: 'Pulsar field', line: 'Pulsars, one to every stretch.', add: 'pulsar', not: [8] },
  murk: { name: 'Dark cloud', line: 'Some of the rock cannot be seen.', add: 'veil', not: [9] },
  shoal: { name: 'Star streams', line: 'Streams wind through every stretch.', add: 'stream', not: [9] },
};
export const seamAt = (zone, seams) => SEAMS[seams?.[zone]] || FARSEAMS[seams?.[zone]];
// the special rock you may meet in a layer: its own first, then what this run's ground brings, then what is everywhere
export const kindsAt = (zone, seams) => { const id = zoneAt(zone).id, add = seamAt(zone, seams)?.add, L = Object.keys(KINDS); return [...L.filter(k => KINDS[k].in?.includes(id)), ...L.filter(k => k === add && !KINDS[k].in.includes(id)), ...L.filter(k => KINDS[k].from <= zone && !KINDS[k].in)]; };
export const hpAt = (i, k) => { const A = HP.at, n = A.length - 1, g = i + k, q = Math.min(n - 1, Math.floor(g)); return A[q] * Math.pow(A[q + 1] / A[q], g - q); };
export const xpNeed = l => 41 + l * 22;
