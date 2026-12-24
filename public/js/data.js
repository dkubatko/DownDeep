// Everything there is in Down Deep, and every number that shapes it. No behaviour here: sim.js plays by these.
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
// After the centre the only way on is up the far side: the same layers in reverse, then round again.
export const zoneAt = i => { const n = i % 14; return ZONES[n < 7 ? n : 13 - n]; };
export const depthAt = (i, k) => { const lap = Math.floor(i / 14), n = i % 14, z = zoneAt(i), e = 1.7, f = n < 7 ? Math.pow(k, e) : 1 - Math.pow(1 - k, e); return lap * 2 * CENTRE + (n < 7 ? z.from + (z.to - z.from) * f : CENTRE + (CENTRE - z.to) + (z.to - z.from) * f); };
export const metres = m => m < 1000 ? [Math.round(m) + '', 'm'] : m < 100000 ? [(m / 1000).toFixed(1), 'km'] : [Math.round(m / 1000).toLocaleString('en-US'), 'km'];
export const say = m => metres(m).join(' ');

// Things you pass on the way. Real depths, rounded.
export const FACTS = [
  [2, 'Graves'], [12, 'Deepest crocodile burrow'], [20, 'Catacombs of Paris'],
  [105, 'Deepest metro station'], [122, 'Deepest tree roots'], [1160, 'Bats, in a zinc mine'], [1642, 'Lake Baikal’s floor'], [2212, 'Deepest cave anyone has walked'], [3600, 'Worms live here'], [4000, 'Deepest mine'],
  [10935, 'Challenger Deep, the sea’s floor'], [12262, 'Deepest hole ever drilled'], [20000, 'Rock starts to bend'],
  [160000, 'Diamonds form'], [410000, 'Olivine folds in on itself'], [620000, 'Deepest earthquakes'],
  [1000000, 'Old sea floors sink past here'], [2100000, 'Plumes start to rise'], [2700000, 'Edge of the core, 3,700 °C'],
  [3400000, 'Earth’s magnetic field is made here'], [4300000, 'Iron, thin as water'],
  [5400000, 'Iron crystals, perhaps kilometres long'], [6000000, 'You weigh a seventh of what you did'],
];

// ---------------------------------------------------------------- what is in the ground
export const KINDS = {
  rock: { name: 'Rock', text: 'The number is how much damage it takes to break. It stays up as long as something joins it to dark rock.' },
  deep: { name: 'Anchor', text: 'Dark rock is bolted in place and holds every rock it is joined to. Break it and they fall.' },
  gas: { name: 'Gas pocket', from: 1, text: 'Explodes when it breaks and damages the rock around it.' },
  geode: { name: 'Geode', from: 1, text: 'Tough, but breaking one fills half of your ability bar.' },
  slab: { name: 'Slab', from: 2, text: 'Its top edge blocks almost all damage. Hit the sides or the underside.' },
  grow: { name: 'Olivine', from: 3, text: 'Gets stronger every turn and spreads. Break it early.' },
  vent: { name: 'Vent', from: 4, text: 'Erupts when its dots run out and breaks a shield. Break it first.' },
  float: { name: 'Molten iron', from: 5, text: 'Drifts sideways every turn. It needs no support, so it never falls.' },
  pole: { name: 'Lodestone', from: 5, text: 'Pulls your shots toward it.' },
};

// ---------------------------------------------------------------- guns: six different things for one finger to do. See docs/DESIGN.md
// n shots, dmg each, w: how much one hit counts toward "every so many hits". load: what one more of its own kind is called
export const GUNS = {
  shot: { name: 'Steel shot', act: 'Drag to aim, release to fire.', text: 'Fires a stream of steel balls that bounce until they return.', n: 5, dmg: 1, r: 5, speed: 640, gap: .08, w: 1, load: ['One more ball', '1 more ball every turn.'] },
  slug: { name: 'Heavy slug', act: 'Two lobs per turn. Aim each one.', text: 'Falls hard and does not return. The longer the drop, the harder it hits and the wider the shockwave.', n: 1, lobs: 2, dmg: 7, r: 10, speed: 430, gap: .1, fall: 1350, heavy: true, wear: 7, w: 5, load: ['Bigger slugs', 'Slugs are bigger and do 25% more damage.'] },
  scatter: { name: 'Scatter', act: 'Drag far for a tight spread, near for a wide one.', text: 'Fires 14 pellets at once. Strong up close, weak at a distance.', n: 14, dmg: .95, r: 3.8, speed: 780, gap: 0, fan: [1.15, .14], wear: 4, reach: true, w: .5, load: ['More pellets', '3 more pellets every turn.'] },
  needle: { name: 'Needles', act: 'Draw the path your needles take.', text: 'Touch to aim, drag to bend the path. Needles cut every rock on it, all the way to the wall, then are pulled straight back to the gun, cutting again.', n: 5, dmg: 2.6, r: 3.4, speed: 900, gap: 0, lodge: true, w: 1.5, load: ['One more needle', '1 more needle every turn.'] },
  prism: { name: 'Light', act: 'Hold to fire the beam, move to steer it.', text: 'The beam reflects three times. Lift your finger to put it out and save the rest for this turn.', n: 0, dmg: 13, r: 2.5, burn: 1.7, corners: 3, light: true, w: 20, load: ['Longer burn', 'The beam burns 0.3 seconds longer.'] },
  comet: { name: 'Comet', act: 'Fire, then tap to turn it.', text: 'One ball that gets hotter with every hit. You can turn it once per shot.', n: 1, dmg: 3, r: 10, speed: 600, gap: .3, gain: .22, turns: 1, w: 2.5, load: ['Preheat', 'The comet starts out one hit hotter.'] },
};
// Parts: for one gun only, found after the 1st, 3rd and 5th guardian. The first three are known from the start, the rest come from its bench
export const MODS = {
  shot: {
    boulder: { name: 'Boulder', text: 'Your last ball is a boulder. It does 5 times the damage and rolls through rock it breaks.' },
    tracer: { name: 'Tracer', text: 'Your first ball marks every rock it hits. Marked rock takes 50% more damage for the rest of the turn.' },
    drum: { name: 'Drumbeat', text: 'Each hit on the same rock in a turn does 8% more damage than the last.' },
    lead: { name: 'Lead shot', text: 'About half as many balls, each doing more than twice the damage.' },
    floor: { name: 'Hard landing', text: 'A ball that hits the floor does double damage from then on.' },
    magnet: { name: 'Magnet', text: 'Balls attract nearby ore and loose balls. Each loose ball counts as two.' },
  },
  slug: {
    third: { name: 'Third lob', text: 'Fire three slugs per turn instead of two.' },
    shock: { name: 'Wide shock', text: 'The shockwave reaches farther and does double damage.' },
    crush: { name: 'Gathering', text: 'Breaking a rock no longer slows a slug down, and makes it half as strong again.' },
    sledge: { name: 'Sledgehammer', text: 'A slug that hits dark rock does the same damage to all the rock joined to it.' },
    spring: { name: 'Spring steel', text: 'Slugs bounce and land several times.' },
    depth: { name: 'Depth charge', text: 'A slug explodes where it stops.' },
  },
  scatter: {
    barrel: { name: 'Second barrel', text: 'Every shot is followed at once by a second one with half the pellets.' },
    muzzle: { name: 'Muzzle blast', text: 'Every shot also damages everything in the top three rows.' },
    rubber: { name: 'Rubber', text: 'Pellets last four more bounces, and every bounce adds 20% damage.' },
    long: { name: 'Long barrel', text: 'Pellets hit as hard far away as they do up close.' },
    flech: { name: 'Flechettes', text: 'Each pellet goes through the first rock it hits.' },
    choke: { name: 'Full choke', text: 'A tighter spread does more damage, up to 70% more.' },
  },
  needle: {
    barbs: { name: 'Barbs', text: 'Needles do double damage on the way back.' },
    whet: { name: 'Whetstone', text: 'Each rock a needle cuts makes its next cut 12% harder, until it is home.' },
    wire: { name: 'Tripwire', text: 'The row is nearly twice as wide. Wires between the needles cut the rock that passes between them.' },
    stitch: { name: 'Second stitch', text: 'Once home, the needles fly the same path again at half damage.' },
    fuse: { name: 'Fuse', text: 'When the needles are pulled back, each one explodes in the last rock it cut.' },
    core: { name: 'Core sample', text: 'A needle that hits dark rock does 60% more damage for the rest of the turn.' },
  },
  prism: {
    kindle: { name: 'Kindling', text: 'Each rock the beam breaks keeps it burning 0.3 seconds longer, up to 1.5 seconds a turn.' },
    point: { name: 'Burning point', text: 'Hold the beam on one rock and it does up to 2.5 times the damage.' },
    fork: { name: 'Fork', text: 'The beam splits at the first rock into two side beams at half strength.' },
    mirror: { name: 'Mirror', text: 'The beam reflects three more times.' },
    wide: { name: 'Wide lens', text: 'Rock next to the beam also burns, at 45% damage.' },
    glow: { name: 'Afterglow', text: 'When the beam goes out, the rock it hit keeps burning for another third of the damage.' },
  },
  comet: {
    turns: { name: 'Thrusters', text: 'Turn the comet two more times per shot.' },
    flare: { name: 'Flare', text: 'The comet explodes each time you turn it.' },
    burn: { name: 'Burn through', text: 'After four hits, the comet goes straight through the next two rocks.' },
    twin: { name: 'Twin', text: 'A second comet flies the mirrored path at 60% damage.' },
    ember: { name: 'Ember', text: 'The comet starts each turn with a third of the heat it ended the last one with.' },
    walls: { name: 'Friction', text: 'The walls and the floor heat the comet twice as much as rock does.' },
  },
};
export const FIT = [0, 2, 4];                                                    // after these guardians you fit a part, after the others you rest on a ledge
// Choices. The bar says it all: when it is full you choose, at the end of that same turn, whatever is going on. How far apart choices are is up to xpNeed alone.
// A geode is worth GEODE of a bar
export const GEODE = .5, SEE = 2;                                               // SEE: how many bounces the aiming line shows

// ---------------------------------------------------------------- abilities: v holds the number for each level, `not` the guns it is no use to
// Damage here is always in units of your power, the same whatever you fire. What works by hits grows with your gun by itself. What does a fixed amount once
// a turn would fade to nothing on the way down, so it grows with depth instead: k is what one point of it is worth right now, and the card shows the sum
export const heft = z => 1 + .6 * z;
// h(v, gun): "every so many hits", fair to slow guns
const dm = x => x < 10 ? +x.toFixed(1) : Math.round(x), pc = x => Math.round(x * 100) + '%', nth = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
const every = (v, g) => { const G = GUNS[g] || GUNS.shot; if (G.light) return `Every ${(v / G.w).toFixed(1)} seconds`; if (G.w > 1) return G.w >= v ? 'Every hit' : `${Math.round(G.w / v * 100)}% of hits`; const n = Math.max(1, Math.round(v / G.w)); return n === 1 ? 'Every hit' : n === 2 ? 'Every other hit' : `Every ${nth(n)} hit`; };
const many = (v, g) => /%/.test(every(v, g)), round = { slug: 'slug', prism: 'the beam', needle: 'needle', comet: 'comet', scatter: 'pellet', shot: 'ball' }, it = g => round[g] || 'ball';
export const ABIL = {
  blast: { name: 'Charge', v: [15, 11, 8], text: (v, g) => g === 'prism' ? `${every(v, g)}, the beam sets off an explosion that damages nearby rock.` : `${every(v, g)} explode${many(v, g) ? '' : 's'} and damage${many(v, g) ? '' : 's'} nearby rock.` },
  split: { name: 'Cleave', v: [.6, .8, 1], not: ['needle', 'prism'], text: (v, g) => `${g === 'comet' ? 'The comet' : 'Each ' + it(g)} splits in two on its first hit. The extra ${it(g)} does ${pc(v)} damage.` },
  shard: { name: 'Shrapnel', v: [2, 3, 5], text: (v, g, k = 1) => `Every rock you break throws out ${v} shards that do ${dm(2.5 * k)} damage each. Grows with depth.` },
  drill: { name: 'Drill bit', v: [2, 4, 7], text: (v, g, k = 1) => `Each turn starts with a drill that does ${dm(v * k)} damage to everything in its path. Grows with depth.` },
  key: { name: 'Keystone', v: [.4, .75, 1.2], text: v => `Dark rock takes ${pc(v)} more damage.` },
  acid: { name: 'Acid', v: [1.5, 2.5, 4], text: (v, g, k = 1) => `Rock you hit takes ${dm(v * k)} damage at the end of every turn until it breaks. Grows with depth.` },
  cave: { name: 'Cave-in', v: [.4, .7, 1.1], text: v => `Falling rock damages what it lands on, for ${pc(v)} of its own full strength.` },
  arc: { name: 'Arc', v: [13, 10, 7], text: (v, g) => g === 'prism' ? `${every(v, g)}, lightning jumps to three more rocks.` : `${every(v, g)} send${many(v, g) ? '' : 's'} lightning to three more rocks.` },
  bank: { name: 'Bank shot', v: [.25, .45, .7], not: ['slug', 'needle', 'scatter', 'comet'], text: (v, g) => g === 'prism' ? `Each time the beam reflects off a wall, it does ${pc(v)} more damage.` : `Each bounce off a side wall adds ${pc(v)} damage, up to ${pc(3.5)}.` },
  echo: { name: 'Echo', v: [.3, .5, .75], not: ['prism'], text: v => `The rock that took the most damage takes ${pc(v)} of it again at the end of the turn.` },
  facet: { name: 'Facet', v: [.08, .14, .2], text: (v, g) => g === 'prism' ? `The beam does triple damage ${pc(v)} of the time.` : `${pc(v)} of hits do triple damage.` },
  lode: { name: 'Lodestone', v: [1, 1.8, 2.8], not: ['slug', 'scatter', 'needle', 'prism'], text: (v, g) => `${g === 'comet' ? 'The comet curves' : it(g)[0].toUpperCase() + it(g).slice(1) + 's curve'} ${v > 2 ? 'very strongly ' : v > 1 ? 'strongly ' : ''}toward the nearest rock.` },
  frac: { name: 'Fracture', v: [.15, .25, .35], text: v => `Rock shatters as soon as it drops below ${pc(v)} strength.` },
  pierce: { name: 'Tungsten tip', v: [4, 3, 2], not: ['slug', 'scatter', 'needle', 'prism', 'comet'], text: v => `${v > 2 ? `Every ${nth(v)}` : 'Every other'} ball goes straight through the first rock it hits.` },
  brake: { name: 'Brake', v: [7, 6, 5], text: v => `Every ${v}th turn, the ground does not rise.` },
  quake: { name: 'Tremor', v: [.5, .9, 1.5], text: (v, g, k = 1) => `Each turn ends with a tremor that does ${dm(v * k)} damage to all rock in view. Grows with depth.` },
  back: { name: 'Backstop', v: [2, 4, 7], not: ['slug', 'scatter', 'needle', 'prism'], text: (v, g) => g === 'comet' ? `When the comet returns, it is sent back down ${['once', 'twice', 'three times'][[2, 4, 7].indexOf(v)]}.` : `The first ${v} balls to return are sent back down.` },
};
// What anyone can be offered beside abilities. They take no slot. `more` is a load: what it is depends on the gun
export const PARTS = {
  more: { name: 'Load', max: 3, text: (l, g) => g.load[1] },
  dense: { name: 'Harder hits', max: 4, text: () => 'All damage goes up 12%.' },
  hull: { name: 'Extra shield', max: 3, text: () => 'You carry one more shield for this run.' },
  rich: { name: 'Good seam', max: 2, text: () => 'Ore is worth 40% more for this run.' },
};
// Two abilities, each at level 2 or more, become one and hand you back a slot. Known once you are past the Leviathan
export const ALLOYS = {
  cluster: { of: ['split', 'blast'], name: 'Cluster', text: 'Every first hit explodes and splits in three.' },
  tempest: { of: ['arc', 'blast'], name: 'Tempest', text: 'Every explosion sends lightning to three more rocks.' },
  storm: { of: ['arc', 'lode'], name: 'Storm', text: 'Shots seek rock, and lightning strikes six rocks at once, twice as often.' },
  vitriol: { of: ['acid', 'shard'], name: 'Vitriol', text: 'Broken rock throws out four acid shards. Acid bites half again as hard and spreads.' },
  diamond: { of: ['pierce', 'facet'], name: 'Diamond', text: 'Shots go through three rocks and do triple damage to each.' },
  perpetual: { of: ['bank', 'back'], name: 'Perpetual', text: 'Every ball that returns is sent down once more, and each side wall adds 50% damage.' },
  auger: { of: ['drill', 'quake'], name: 'Auger', text: 'The drill is three columns wide, hits harder and shakes everything it passes.' },
  slide: { of: ['cave', 'key'], name: 'Landslide', text: 'Dark rock takes double damage. Falling rock explodes where it lands.' },
  shatter: { of: ['frac', 'acid'], name: 'Chain break', text: 'Rock shatters below 35% strength and damages the rock around it. Acid keeps eating at full strength.' },
};
export const SLOTS = 3, SLOTMAX = 6;
// Three sorts of upgrade: an ability fills a slot, a part belongs to the gun you hold, a boost is plain gain. Shown by shape (docs/ART.md)
export const kind = id => ALLOYS[id] ? 'alloy' : PARTS[id] ? 'boost' : ABIL[id] ? 'ability' : 'part', KIND = { ability: 'Ability', alloy: 'Alloy', boost: 'Boost', part: 'Gun part', gun: 'Gun' };
export const NEW = ['blast', 'split', 'shard', 'drill'];                          // run one. The rest come from goals

// ---------------------------------------------------------------- what you keep. tier: how many guardians you must have passed before it is for sale
export const SHOP = {
  slot: { name: 'Bigger bag', text: l => `Carry ${SLOTS + l + 1} abilities, not ${SLOTS + l}.`, cost: [60, 240, 650], tier: 0 },
  hull: { name: 'Second skin', text: () => 'Start with one more shield.', cost: [100, 420], tier: 0 },
  prime: { name: 'Running start', text: l => `Start each run with your ability bar ${['a third', 'two thirds', 'almost'][l] || 'almost'} full.`, cost: [30, 90, 220], tier: 0 },
  temper: { name: 'Tempering', text: () => 'All damage goes up 10%, with every gun.', cost: [40, 90, 180, 340, 600], tier: 0 },
  reroll: { name: 'Second look', text: () => 'Swap your cards once more per run.', cost: [70, 200, 450], tier: 1 },
  start: { name: 'Packed bag', text: () => 'Start each run with an ability of your choice.', cost: [160], tier: 1 },
  mend: { name: 'Welder', text: () => 'Repair one shield after every guardian.', cost: [300], tier: 1 },
  assay: { name: 'Assay', text: () => 'Ore is worth 12% more.', cost: [80, 220, 480], tier: 1 },
  four: { name: 'Fourth card', text: () => 'Choose from four cards, not three.', cost: [700], tier: 3 },
  wind: { name: 'Dead man’s switch', text: () => 'Once per run, losing your last shield blasts the shaft clear and you carry on.', cost: [900], tier: 3 },
};
// one gun's own track. load: one more of its own; temper: 15% harder; part: one more part can turn up
export const BENCH = ['load', 'part', 'temper', 'load', 'part', 'temper', 'load', 'part', 'temper', 'load'], BENCHCOST = [35, 60, 95, 150, 220, 310, 430, 580, 760, 1000];

// ---------------------------------------------------------------- goals, in the order they are shown. Three open at a time; at(stats) counts toward n
const past = k => s => s.zone >= k ? 1 : 0;
export const GOALS = [
  { id: 'g1', text: 'Finish a run', n: 1, at: s => s.runs, abil: 'key' },
  { id: 'g2', text: 'Break 60 rocks', n: 60, at: s => s.rocks, abil: 'acid' },
  { id: 'g3', text: 'Get through the Soil', n: 1, at: past(1), gun: 'slug' },
  { id: 'g4', text: 'Drop 8 rocks in one turn', n: 8, at: s => s.fallTurn, abil: 'cave' },
  { id: 'g5', text: 'Finish 4 runs', n: 4, at: s => s.runs, abil: 'arc' },
  { id: 'g6', text: 'Get through the Limestone', n: 1, at: past(2), gun: 'scatter' },
  { id: 'g7', text: 'Break 2 geodes', n: 2, at: s => s.geodes, abil: 'echo' },
  { id: 'g8', text: 'Break 600 rocks', n: 600, at: s => s.rocks, abil: 'bank' },
  { id: 'g9', text: 'Hit 60 times in one turn', n: 60, at: s => s.hitTurn, abil: 'facet' },
  { id: 'g10', text: 'Make an alloy', n: 1, at: s => s.alloys, abil: 'lode' },
  { id: 'g11', text: 'Get through the Granite', n: 1, at: past(3), gun: 'needle' },
  { id: 'g12', text: 'Break 20 slabs', n: 20, at: s => s.slabs, abil: 'frac' },
  { id: 'g13', text: 'Get past a guardian unhurt', n: 1, at: s => s.clean, abil: 'pierce' },
  { id: 'g14', text: 'Finish 15 runs', n: 15, at: s => s.runs, abil: 'brake' },
  { id: 'g15', text: 'Get through the Upper mantle', n: 1, at: past(4), gun: 'prism' },
  { id: 'g16', text: 'Make 3 different alloys', n: 3, at: s => s.alloys, abil: 'quake' },
  { id: 'g17', text: 'Break 4,000 rocks', n: 4000, at: s => s.rocks, abil: 'back' },
  { id: 'g18', text: 'Get through the Lower mantle', n: 1, at: past(5), gun: 'comet' },
  { id: 'g19', text: 'Get through the Outer core', n: 1, at: past(6), ore: 500 },
  { id: 'g20', text: 'Touch the centre of the Earth', n: 1, at: s => s.wins, ore: 1000 },
  { id: 'g21', text: 'Make 7 different alloys', n: 7, at: s => s.alloys, ore: 600 },
  { id: 'g22', text: 'Touch the centre with 3 guns', n: 3, at: s => s.gunWins, ore: 1500 },
  { id: 'g23', text: 'Touch the centre at Pressure 3', n: 3, at: s => s.press, ore: 1500 },
  { id: 'g24', text: 'Break 40,000 rocks', n: 40000, at: s => s.rocks, ore: 2000 },
  { id: 'g25', text: 'Touch the centre with all 6 guns', n: 6, at: s => s.gunWins, ore: 4000 },
  { id: 'g26', text: 'Touch the centre at Pressure 10', n: 10, at: s => s.press, ore: 6000 },
];

// ---------------------------------------------------------------- guardians. Bodies and behaviour are in bosses.js
// The first you ever meet in each layer, top to bottom
export const BOSSES = [
  { id: 'root', name: 'Taproot', text: 'Its roots climb toward the line. Cut them low and everything above falls off.', r: 57, hp: .5 },
  { id: 'levi', name: 'The Leviathan', text: 'Break it link by link before the skull reaches the line.', r: 60, hp: 1 },
  { id: 'fault', name: 'The Fault', text: 'Solid rock with one gap, and the gap moves. Shoot through it to reach the core.', r: 60, hp: .85 },
  { id: 'garnet', name: 'The Garnet', text: 'The green crystals feed and shield it. Break them first.', r: 60, hp: .7 },
  { id: 'plume', name: 'The Plume', text: 'It erupts after four turns. Do enough damage to calm it.', r: 60, hp: 1 },
  { id: 'dynamo', name: 'The Dynamo', text: 'Only the lit pole takes damage, and it pushes your shots aside.', r: 60, hp: 1 },
  { id: 'centre', name: 'The Centre', text: 'Its plates block your shots, and its pull bends them.', r: 72, hp: 1.65 },
];
// and the ones that may be there instead, once you have been through that layer
export const RIVALS = [
  { id: 'warren', name: 'The Warren', text: 'Every open burrow pushes earth up at you. Close them one at a time.', r: 60, hp: .55 },
  { id: 'nautilus', name: 'The Nautilus', text: 'Its shell stops most damage. Hit the soft mouth, on the side it moves toward.', r: 60, hp: .75 },
  { id: 'arch', name: 'The Arch', text: 'Each stone leans on the next. Break the stones on both sides of one, and it falls.', r: 60, hp: 1.05 },
  { id: 'egg', name: 'The Thunderegg', text: 'Break a hole in the shell and hit the crystal inside. The shell turns, and slowly closes.', r: 60, hp: .62 },
  { id: 'swell', name: 'The Swell', text: 'Break it and it splits in two. The smaller ones rise faster.', r: 60, hp: .72 },
  { id: 'eddy', name: 'The Eddy', text: 'It carries your shots round with it, the other way every turn. The iron moons block them.', r: 60, hp: .78 },
];
export const FOES = [...BOSSES, ...RIVALS], foe = id => FOES.find(b => b.id === id);
// who waits at the end of a layer. On the way up the far side it is the one you did not meet on the way down
export const foeAt = (zone, foes) => { const n = zone % 14, z = n < 7 ? n : 13 - n, a = BOSSES[z], b = RIVALS[z]; if (!b) return a; const second = foes?.[z] === b.id; return n < 7 === second ? b : a; };

// Pressure: after the first win with a gun. Every step keeps the ones before it. Each gun climbs on its own
export const HEAT = [null, 'Rock is 12% harder.', 'Guardians rise faster.', 'One shield fewer.', 'More of the rock is dark.', 'A ledge repairs one shield, not two.', 'Rock is 28% harder.', 'Guardians are a quarter tougher.', 'Special rocks appear twice as often.', 'Abilities come 20% slower.', 'Guardians move twice every third turn.'], HEATS = 10;
export const heatHp = h => h >= 6 ? 1.28 : h >= 1 ? 1.12 : 1;

// ---------------------------------------------------------------- balance
// Strength of an ordinary rock where each layer begins; it climbs evenly between. After the centre it goes on at the rate of the last step
export const HP = { at: [4.2, 11, 28, 54, 108, 205, 360, 600], boss: 17 }, ROOM = [3, 3, 2, 2, 2, 2, 2];   // ROOM: rows of clear ground you are let fall to, layer by layer
// What the ground is made of, layer by layer. cover: the share of it that is rock. size: cells to a clump. bury: how far the rock that holds a clump
// tends to sit behind the rest of it. dark: the odds of any other rock being fixed as well. Keep cover well under .55, or clumps run together
export const GROUND = {
  soil: { cover: .42, size: [3, 6], bury: .2 }, lime: { cover: .44, size: [4, 8], bury: .4 }, granite: { cover: .47, size: [5, 9], bury: .6 }, upper: { cover: .45, size: [4, 8], bury: .8 },
  lower: { cover: .47, size: [4, 9], bury: 1 }, outer: { cover: .42, size: [2, 5], bury: 0 }, inner: { cover: .49, size: [5, 10], bury: 1, dark: .06 },
};
// Once you have been through a layer it may be different ground the next time. Never the same twice in one run
export const SEAMS = {
  vein: { name: 'Ore vein', line: 'More than twice the crystals, in harder rock.' },
  damp: { name: 'Firedamp', line: 'Gas pockets everywhere.' },
  pocket: { name: 'Crystal cave', line: 'Far more geodes.' },
  hang: { name: 'Hanging rock', line: 'Bigger clumps, each still held by one anchor.', not: 5, size: 1.75 },
  cols: { name: 'Columns', line: 'Tall rock with narrow gaps.', not: 5, shapes: [[1, 1, 1], [1, 2, 3], [1, 3, 4], [1, 4, 1]] },
  beds: { name: 'Beds', line: 'Wide, flat rock. The way through is round the ends.', not: 5, shapes: [[1, 1, 1], [2, 1, 2], [3, 1, 4], [4, 1, 2]] },
};
export const seamAt = (zone, seams) => { const n = zone % 14; return SEAMS[seams?.[n < 7 ? n : 13 - n]]; };
export const hpAt = (i, k) => { const A = HP.at, n = A.length - 1, g = i + k, q = Math.min(n - 1, Math.floor(g)); return A[q] * Math.pow(A[q + 1] / A[q], g - q); };
export const xpNeed = l => 41 + l * 22;
