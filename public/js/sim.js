// The ground, the shots and the rules. Pure and deterministic: no drawing, no sound, no clock of its own.
// One turn: aim -> fly (what flies depends on the gun) -> settle (acid, tremor) -> act (the ground's own turn) -> rise -> aim. The slug goes back to aim between its lobs.
import { bodyOf, touchShape, wells, bend, nearest, heart, START, TURN, BREAK, feed, reached, stoneMid } from './bosses.js';
import { COLS, CELL, ROWS, X0, X1, RIG, UNDER, GROUND, zoneAt, depthAt, GUNS, heft, foeAt, seamAt, FACTS, ROOM, HP, hpAt, heatHp, HOLE, LAST, FIRE, GUSH, SET, NEAR, FARTHEST, FLAMES, GOOD, PACES, DARK, SHOWER, STARS, PT, ACTS, FOE, DYNR, BOLTS, HAUL, HOLD } from './data.js';

export class Rng {
  constructor(s) { this.s = s >>> 0; }
  next() { let t = this.s = this.s + 0x6D2B79F5 >>> 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  int(n) { return Math.floor(this.next() * n); }
  range(a, b) { return a + (b - a) * this.next(); }
  pick(a) { return a[this.int(a.length)]; }
}
export const DT = 1 / 120;
const FOE_AT = (id, q) => { const F = FOE[id]; return Array.isArray(F) ? F[q.l - 1] : F; };
// how wide the mouth of a wormhole is
export const GATE = 17;
// SHOCK: how far a slug's shockwave reaches
export const SHOCK = 66, HOTTEST = 25; const PULSE = .8;
// what the gun itself does, whatever shape it takes: a guardian counts it by GUNS.foe
const OWN = new Set(['shot', 'shock', 'burn', 'fuse', 'wire', 'muzzle', 'flare']);
// a wedge has two whole sides. It holds on, and is held, by those alone: rock never hangs from a corner that isn't there
const LEGS = { 1: ['-1,0', '0,1'], 2: ['1,0', '0,1'], 3: ['-1,0', '0,-1'], 4: ['1,0', '0,-1'] }, SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]], whole = (r, a, b) => !r.stay && !r.hub && !r.line && !r.tie && !r.puff && (!r.tri || LEGS[r.tri].includes(a + ',' + b));   // stay: a gas pocket left by a Powder keg. It hangs by itself and holds nothing. hub: a moon, held by the rock it circles and by nothing else. line: a star in a stream. tie: one of an entangled two. puff: gas off the Red Giant
const RR = 3, STEP = 4, TIP = 1.5, clamp = (v, a, b) => v < a ? a : v > b ? b : v, TAU = Math.PI * 2, key = (c, r) => r * COLS + c;
// how each layer likes to break: [cells wide, cells tall, weight]
const SHAPES = {
  soil: [[1, 1, 4], [2, 1, 3], [1, 2, 2], [2, 2, 1]], lime: [[2, 1, 4], [3, 1, 3], [1, 1, 2], [4, 1, 1]], granite: [[2, 2, 3], [1, 1, 3], [2, 1, 2], [3, 2, 1], [1, 2, 2]],
  upper: [[1, 1, 4], [1, 2, 2], [2, 1, 2], [2, 2, 1]], lower: [[1, 2, 4], [1, 3, 2], [1, 1, 3], [2, 2, 1], [2, 1, 1]], outer: [[1, 1, 3], [2, 1, 4], [3, 1, 1]], inner: [[2, 2, 2], [3, 1, 2], [1, 3, 2], [1, 1, 3], [3, 2, 1]],
  disc: [[1, 1, 3], [2, 1, 3], [1, 2, 2]], arms: [[1, 1, 3], [2, 1, 2], [1, 2, 2], [2, 2, 2]], halo: [[2, 2, 2], [2, 1, 3], [1, 2, 3], [1, 1, 2], [3, 1, 1]],
};

// the dead man's switch: how long the pause before the blast, in the distance it would cover, and how fast it goes
const BLAST = [420, 820];
export class World {
  // stats: see run.js. heat: 0..10. from: a saved world to carry on with. at: the layer to begin in. foes, seams: which guardian and what ground each layer has this time
  constructor({ gun, stats, seed = 1, heat = 0, from, first = false, foes, seams, map, at = 0 }) {
    this.gun = GUNS[gun]; this.s = stats; this.foes = foes; this.seams = seams; this.heat = heat; this.events = []; this.rocks = new Map(); this.grid = new Map(); this.items = []; this.shots = []; this.queue = [];
    this.rng = new Rng(seed); this.luck = new Rng(seed ^ 0x5bd1e995);
    this.state = 'aim'; this.t = 0; this.rise = 0; this.top = -4; this.next = 0; this.id = 1; this.turn = 0; this.boss = null; this.starts = [{ row: 0, zone: at }]; this.gen = { zone: at, k: 0, boss: false }; this.marks = []; this.hull = stats.hull; this.deep = 0; this.tally = null; this.hits = 0; this.used = false; this.hurtBoss = false; this.by = {}; this.log = []; this.left = 0; this.ray = null; this.first = first; this.q = { blast: 0, arc: 0 }; this.tally = { hits: 0, broke: 0, fell: 0, dmg: 0 };
    this.shocks = []; this.touched = new Set(); this.into = new Map(); this.begun = false; this.at0 = {}; this.armed = {}; this.live = {}; this.fires = []; this.kegs = []; this.gates = []; this.linked = []; this.waits = 0; this.mo = 0; this.col = null; this.back = []; this.mark = null; this.paid = 0; this.past = []; this.way = new Map(); this.setAt = -99; this.metAt = 0; if (map) { map(this); return; } if (from) this.load(from); else { this.ground(); this.rng.next(); this.poles = [...this.rocks.values()].filter(r => r.kind === 'pole'); } if (this.col === null) this.seam();
  }
  emit(type, o = {}) { if (this.mute) return; o.type = type; this.events.push(o); }
  drain() { const e = this.events; this.events = []; return e; }

  // ------------------------------------------------------------ saving: only ever between turns
  dump() { const { kegs, tally, top, next, id, turn, boss, starts, gen, marks, hull, deep, hits, used, hurtBoss, items, arenaAt, dry, by, log, left, q, fellAll, foes, seams, fires, gates, waits, mo, col, hid, back, state, mark, paid, past, setAt, metAt, begun, at0, armed, live } = this, at = state === 'hole' || state === 'out' ? state : undefined; return JSON.parse(JSON.stringify({ kegs, tally: left || begun ? tally : undefined, shocks: left ? this.shocks : undefined, begun, at0, armed, live, top, next, id, turn, boss, starts, gen, marks, hull, deep, hits, used, hurtBoss, items, arenaAt, dry, by, log, left, q, fellAll, foes, seams, fires, gates, waits, mo, col, hid, back, at, mark, paid, past, setAt, metAt, way: [...this.way.values()], rocks: [...this.rocks.values()], a: this.rng.s, b: this.luck.s })); }
  load(d) { const { rocks, a, b, at, way, ...o } = JSON.parse(JSON.stringify(d)); Object.assign(this, o); this.way = new Map((way || []).map(q => [key(q[0], q[1]), q])); if (at) this.state = at; this.rng.s = a; this.luck.s = b; for (const r of rocks) { this.rocks.set(r.id, r); for (const [c, y] of r.cells) this.grid.set(key(c, y), r); if (r.shake) this.queue.push({ t: .16, f: () => this.fall(r) }); } this.poles = [...this.rocks.values()].filter(r => r.kind === 'pole'); this.items = this.items.filter(q => q.kind === 'ore'); this.by ||= {}; this.log ||= []; this.fires ||= []; this.gates ||= []; this.kegs ||= []; this.shocks ||= []; this.tally ||= { hits: 0, broke: 0, fell: 0, dmg: 0 }; this.waits ||= 0; this.back ||= []; this.mo ||= 0; this.col ??= null; this.left ||= 0; this.q ||= { blast: 0, arc: 0 }; const b0 = this.boss; if (b0) { if (!START[b0.id] || !b0.v) { const k = b0.hp / b0.max; this.meet(); this.boss.hp = Math.max(1, Math.round(this.boss.max * k)); if (this.boss.seg) this.boss.seg = this.boss.seg.map(h => h * k); this.drain(); } else this.body = bodyOf(b0); } }

  // ------------------------------------------------------------ the ground
  at(c, r) { return c < 0 || c >= COLS ? undefined : this.grid.get(key(c, r)); }
  y(r) { return (r - this.top) * CELL + this.rise; }
  zoneOf(row) { const l = this.lands(); let z = l[0].zone; for (const s of l) if (row >= s.row) z = s.zone; return z; }
  lands() { return this.state === 'hole' && this.starts.length > 1 ? this.starts.slice(0, -1) : this.starts; }   // what the other side looks like is not seen before you are through
  add(cells, o) {
    const r = { id: this.id++, cells, kind: 'rock', deep: false, tri: 0, hp: 1, zone: 0, flash: 0, kx: 0, ky: 0, ox: 0, age: 0, soak: 0, ...o }; r.hp = r.max = Math.max(1, Math.round(r.hp)); this.rocks.set(r.id, r); for (const [c, y] of cells) this.grid.set(key(c, y), r); this.rev = (this.rev || 0) + 1; return r;
  }
  // rows are made in slabs of six or so, a little beyond the bottom of the view
  ground() {
    while (this.next < this.top + ROWS + 6) {
      const g = this.gen, i = g.zone, z = zoneAt(i); if (this.first && !this.next) { this.lesson(); this.next = g.k = 6; continue; }
      if (g.boss) { this.arena(this.next, 2); this.next += 2; continue; }
      const left = z.rows - g.k, n = left <= 8 ? left : 6; this.slab(this.next, n, i, g.k / z.rows); this.next += n; g.k += n;
      for (const [m, s] of FACTS) { for (let r = 0; r < n; r++) if (m >= depthAt(i, (g.k - n + r) / z.rows) && m < depthAt(i, (g.k - n + r + 1) / z.rows)) this.marks.push({ row: this.next - n + r, m, s }); }
      if (g.k >= z.rows) { g.boss = true; this.arenaAt = this.next; }
    }
    for (const [k, r] of this.rocks) if (r.cells.every(c => c[1] < this.top - 2)) this.remove(r);
    this.gates = this.gates.filter(q => Math.min(q.a[1], q.b[1]) >= this.top); this.items = this.items.filter(q => q.r >= this.top - 1); this.marks = this.marks.filter(m => m.row >= this.top - 3); while (this.starts.length > 1 && this.starts[1].row < this.top - 4) this.starts.shift();
  }
  // the first six rows anyone ever sees: two small knots, then one dark rock with everything hanging from it
  lesson() {
    const M = ['.aa.bb.', '.A...B.', '.......', 'ccDee..', 'c.D.eff', '..gggf.'], P = {}; M.forEach((l, r) => [...l].forEach((q, c) => { if (q !== '.') (P[q] ||= []).push([c, r]); })); const H = { a: 3, b: 3, A: 4, B: 4, D: 9, c: 6, e: 6, f: 5, g: 6 }; for (const k in P) this.add(P[k], { hp: H[k], deep: k < 'a' }); this.items.push({ id: this.id++, kind: 'ore', c: 3, r: 2 }, { id: this.id++, kind: 'ore', c: 0, r: 2 });
  }
  // Clumps, each hung from a dark rock of its own, with open ground between them: that is what makes an anchor worth aiming at.
  // Rock that merely fills the shaft runs together into one mass held in a dozen places, and then nothing ever falls (it percolates at 59%).
  slab(r0, n, i, k) {
    const z = zoneAt(i), R = this.rng, Q = GROUND[z.id], X = seamAt(i, this.seams) || {}, S = X.shapes || SHAPES[z.id], wide = X.size || 1, is = n => X.name && X === seamAt(0, [n]), sum = S.reduce((a, s) => a + s[2], 0), made = [], base = hpAt(i, k) * heatHp(this.heat) * (Q.soft || 1) * (is('vein') ? 1.12 : 1), r1 = r0 + n, NEAR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const early = i === 0 ? clamp(.5 + k * .9, .5, 1) : 1, want = Q.cover * (i === 0 && r0 < 4 ? .8 : 1) * n * COLS; let have = 0; const path = new Set(); const has = k => X.add === k; if (z.id === 'disc' || has('moon')) have += this.orbits(r0, n, i, base, path, z.id === 'disc' ? 2 : 1);
    if (z.id === 'disc' && R.next() < .55 || has('gate')) this.fold(r0, n, path); if (z.id === 'halo' && R.next() < .5 || has('stream')) have += this.wind(r0, n, i, base, path); if (z.id === 'arms' && R.next() < .5 || z.id === 'halo' && R.next() < .6) for (let t = this.heat >= 8 ? 2 : 1; t--;) have += this.twins(r0, n, i, base, path);
    const lone = (c, r, me) => c >= 0 && c < COLS && r >= r0 && r < r1 && !this.at(c, r) && !path.has(key(c, r)) && NEAR.every(([a, b]) => { const q = this.at(c + a, r + b); return !q || me.has(q); });
    // one rock that covers this cell and touches no clump but its own
    const lay = (c, r, me) => {
      for (let t = 0; t < 5; t++) { let w = 1, h = 1; if (t < 4) { let q = R.next() * sum; for (const s of S) { q -= s[2]; if (q < 0) { [w, h] = s; break; } } } const x0 = c - R.int(w), y0 = r - R.int(h), cells = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) cells.push([x0 + x, y0 + y]); if (!cells.every(([x, y]) => lone(x, y, me))) continue;
        if (w === 2 && h === 2 && R.next() < .45) { const l = cells.filter(([x, y]) => x !== c || y !== r); cells.splice(cells.indexOf(R.pick(l)), 1); }                                            // bite a corner out of some squares
        const m = cells.length, tri = m === 1 && R.next() < (z.id === 'upper' ? .5 : .24) ? 1 + R.int(4) : 0, q = this.add(cells, { zone: i, tri, hp: base * early * (.55 + .45 * m) * R.range(.78, 1.22) }); me.add(q); made.push(q); have += m; return m;
      } return 0;
    };
    for (let t = 0; t < 70 && have < want; t++) {
      const c = R.int(COLS), r = r0 + R.int(n), me = new Set(); if (!lone(c, r, me)) continue; const size = Math.round((Q.size[0] + R.int(Q.size[1] - Q.size[0] + 1)) * wide); let m = lay(c, r, me);
      for (let j = 0; j < 16 * wide && m < size; j++) { const q = R.pick(R.pick([...me]).cells), d = R.pick(NEAR), x = q[0] + d[0], y = q[1] + d[1]; if (lone(x, y, me)) m += lay(x, y, me); }
      for (const q of me) if (q.tri) { const [x, y] = q.cells[0], S = SIDES.filter(([a, b]) => this.at(x + a, y + b)), fit = [1, 2, 3, 4].filter(k => S.every(([a, b]) => LEGS[k].includes(a + ',' + b))); q.tri = fit.length ? R.pick(fit) : 0; }      // turned so that every rock beside it has a whole side to hold
      if ((z.id === 'halo' || has('veil')) && (this.hid = !this.hid)) for (const q of me) q.veil = q.murk = true;                                       // dark matter: a whole clump of it
      if (z.id === 'outer') continue; const l = [...me], top = Math.min(...l.map(q => q.cells[0][1])), W = l.map(q => 1 + (q.cells[0][1] - top) * Q.bury); let x = R.next() * W.reduce((a, b) => a + b, 0), an = l[l.length - 1]; for (let j = 0; j < l.length; j++) { x -= W[j]; if (x < 0) { an = l[j]; break; } } an.deep = true;
    }
    if (z.id === 'outer') for (const r of made) { r.deep = false; r.kind = 'float'; r.tri = 0; r.dir = R.next() < .5 ? -1 : 1; }
    else { const more = (Q.dark || 0) + (this.heat >= 4 ? .1 : 0); for (const r of made) { if (R.next() < more) r.deep = true; if (r.deep) { r.hp = r.max = Math.max(1, Math.round(r.hp * 1.3)); r.tri = 0; } } }
    const loose = made.filter(r => !r.deep), one = r => r.cells.length === 1 && !r.tri, take = (f, kind, o = {}) => { const l = loose.filter(r => r.kind === (z.id === 'outer' ? 'float' : 'rock') && f(r)); if (!l.length) return; const r = R.pick(l); r.kind = kind; Object.assign(r, o); if (o.k) { r.hp = r.max = Math.max(1, Math.round(r.hp * o.k)); delete r.k; } return r; };
    for (let twice = this.heat >= 8 ? 2 : 1; twice--;) {
    if (i >= 1 && R.next() < .6) take(one, 'gas', { k: .7 }); if (is('damp')) for (let j = 0; j < 3; j++) take(r => r.cells.length <= 2 && !r.tri, 'gas', { k: .7 });
    if (z.id === 'lime' && R.next() < .55) take(r => r.cells.length <= 2 && !r.tri, 'tar');
    if (z.id === 'granite') { take(r => !r.tri, 'slab'); take(r => !r.tri, 'slab'); } if (z.id === 'inner' && R.next() < .8) take(r => !r.tri, 'slab');
    if (z.id === 'upper') { take(r => !r.tri, 'grow', { k: .75 }); if (R.next() < .6) take(r => one(r) && this.under(r), 'kimber'); }
    if (z.id === 'lower' && R.next() < .75 || z.id === 'inner' && R.next() < .5) take(r => !r.tri, 'vent', { pips: 4, k: 1.1 });
    if (z.id === 'arms' && R.next() < .85 || has('star')) { const l = made.filter(r => r.deep && r.kind === 'rock' && r.cells.length === 1); if (l.length) { const r = R.pick(l); r.kind = 'star'; r.pips = 5; r.hp = r.max = Math.round(r.hp * 1.5); } }
    if (z.id === 'arms' && R.next() < .5 || has('pulsar')) { const l = made.filter(r => r.cells.length === 1 && !r.tri && r.kind === 'rock' && !r.veil); if (l.length) { const r = R.pick(l); r.kind = 'pulsar'; r.spin = R.next() < .5 ? -1 : 1; r.face = r.spin > 0 ? 1 : 3; if (!r.deep) { r.deep = true; r.hp = r.max = Math.round(r.hp * 1.3); } } }
    if (z.id === 'outer' && R.next() < .8 || z.id === 'inner' && R.next() < .35) take(one, 'pole', { k: 1.4 });
    }
    if (i > 0 && R.next() < (this.dry = (this.dry || 0) + (is('pocket') ? .3 : .05))) { const g = take(r => r.cells.length <= 2 && !r.tri, 'geode', { k: 2.6 }); if (g) this.dry = 0; }
    // things left lying in the gaps
    const free = []; for (let r = r0; r < r0 + n; r++) for (let c = 0; c < COLS; c++) if (!this.at(c, r) && !path.has(key(c, r))) free.push([c, r]);
    const put = kind => { if (free.length) { const [c, r] = free.splice(R.int(free.length), 1)[0]; this.items.push({ id: this.id++, kind, c, r }); } };
    put('ore'); if (R.next() < .65) put('ore'); if (is('vein')) for (let j = 0; j < 2 + (R.next() < .5); j++) put('ore');
  }
  // the Disc: dark rocks with moons round them. path: the cells the moons go along, which nothing else may take
  orbits(r0, n, i, base, path, most = 2) {
    const R = this.rng; let have = 0; for (let t = 0, put = 0; t < 12 && put < most; t++) {
      const s = n >= 5 && R.next() < .3 ? 2 : 1; if (n < s + 2) continue; const c = 1 + R.int(COLS - s - 1), r = r0 + 1 + R.int(n - s - 1), hub = []; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) hub.push([c + x, r + y]); const L = this.ring(hub); if ([...hub, ...L].some(([x, y]) => this.at(x, y) || path.has(key(x, y)))) continue; put++;
      const h = this.add(hub, { zone: i, deep: true, orb: R.next() < .5 ? -1 : 1, hp: base * (s > 1 ? 3 : 1.5) * R.range(.9, 1.15) }), m = s > 1 ? 5 + R.int(2) : 3 + R.int(2), at = R.int(L.length); for (let j = 0; j < m; j++) { const q = L[(at + Math.round(j * L.length / m)) % L.length]; this.add([[...q]], { zone: i, kind: 'moon', hub: h.id, hp: base * R.range(.5, .75) }); } for (const q of L) path.add(key(...q)); have += hub.length + m;
    } return have;
  }
  // a wormhole: two ends, well apart, one deeper than the other. Nothing else may stand where they are, or right in front of them
  fold(r0, n, path) {
    const R = this.rng; if (n < 4) return; for (let t = 0; t < 16; t++) { const a = [R.int(COLS), r0 + R.int(2)], b = [R.int(COLS), r0 + n - 1 - R.int(2)]; if (Math.abs(a[0] - b[0]) < 3 || b[1] - a[1] < 2) continue; const own = [a, b].flatMap(([c, r]) => [[c, r], [c, r - 1], [c, r + 1]]).filter(q => q[1] >= r0 && q[1] < r0 + n); if (own.some(([c, r]) => this.at(c, r) || path.has(key(c, r)))) continue; for (const q of own) path.add(key(...q)); this.gates.push({ id: this.id++, a, b, c: this.gates.length ? (this.gates.at(-1).c + 1) % 3 : 0 }); return; }
  }
  // a stream of stars, head first along a row
  wind(r0, n, i, base, path) {
    const R = this.rng, m = 4 + R.int(2); for (let t = 0; t < 12; t++) { const d = R.next() < .5 ? -1 : 1, r = r0 + R.int(n), c = d > 0 ? m - 1 + R.int(COLS - m) : COLS - m - R.int(COLS - m), cells = Array.from({ length: m }, (_, j) => [c - d * j, r]); if (cells.some(([x, y]) => x < 0 || x >= COLS || this.at(x, y) || path.has(key(x, y)))) continue; const id = this.id++; cells.forEach((q, j) => { path.add(key(...q)); this.add([q], { zone: i, kind: 'stream', line: id, n: j, dir: d, hp: base * (j ? .5 : .8) * R.range(.9, 1.1) }); }); return m; } return 0;
  }
  // two rocks that are one: each hangs by itself, well apart from the other
  twins(r0, n, i, base, path) {
    const R = this.rng, free = (x, y) => !this.at(x, y) && !path.has(key(x, y)); for (let t = 0; t < 16; t++) { const a = [R.int(COLS), r0 + R.int(n)], b = [R.int(COLS), r0 + R.int(n)]; if (Math.abs(a[0] - b[0]) < 2 || !free(...a) || !free(...b)) continue; const tie = this.id++, hp = base * R.range(1, 1.25); for (const q of [a, b]) { path.add(key(...q)); this.add([q], { zone: i, kind: 'pair', tie, hp }); } return 2; } return 0;
  }
  mate(r) { for (const q of this.rocks.values()) if (q.tie === r.tie && q !== r) return q; return null; }
  // is there rock over this one, in its own column and not far off
  under(r) { const [c, y] = r.cells[0]; for (let k = 1; k < 4; k++) if (this.at(c, y - k)) return true; return false; }
  stream(id) { return [...this.rocks.values()].filter(r => r.line === id).sort((a, b) => a.n - b.n); }
  // where its first star goes next: along the row; where that is shut, up a row and back. Never onto the line. Null: it waits
  next2(h) { const [c, r] = h.cells[0], free = (x, y) => x >= 0 && x < COLS && y > this.top + 1 && !this.busy(x, y); return free(c + h.dir, r) ? [c + h.dir, r, h.dir] : free(c, r - 1) ? [c, r - 1, -h.dir] : free(c - h.dir, r) ? [c - h.dir, r, -h.dir] : null; }
  // is there anything in this cell that rock cannot share it with
  busy(c, r) { return !!this.at(c, r) || this.inBoss(c, r) || this.gates.some(g => g.a[0] === c && g.a[1] === r || g.b[0] === c && g.b[1] === r); }
  // the first thing in a pulsar's beam: a rock, a guardian, you, or nothing. D: up is toward the line
  beamOf(r) { const [a, b] = [[0, -1], [1, 0], [0, 1], [-1, 0]][r.face]; let [c, y] = r.cells[0]; for (;;) { c += a; y += b; if (y < this.top) return { c, y: this.top, you: true }; if (c < 0 || c >= COLS || y >= this.top + ROWS) return { c, y }; const q = this.at(c, y); if (q) return { c, y, r: q }; if (this.inBoss(c, y)) return { c, y, boss: true }; } }
  // the cells round a rock, clockwise from its top left corner
  ring(cells) { const X = cells.map(q => q[0]), Y = cells.map(q => q[1]), x0 = Math.min(...X) - 1, x1 = Math.max(...X) + 1, y0 = Math.min(...Y) - 1, y1 = Math.max(...Y) + 1, L = []; for (let x = x0; x < x1; x++) L.push([x, y0]); for (let y = y0; y < y1; y++) L.push([x1, y]); for (let x = x1; x > x0; x--) L.push([x, y1]); for (let y = y1; y > y0; y--) L.push([x0, y]); return L; }
  moons(h) { return [...this.rocks.values()].filter(q => q.hub === h.id); }
  // where a moon goes next. Null if something is in the way of any of them, or the line is next: then none of them moves, so none can jump at you
  next1(h, l = this.moons(h)) { const L = this.ring(h.cells), to = l.map(q => { const i = L.findIndex(p => p[0] === q.cells[0][0] && p[1] === q.cells[0][1]); return i < 0 ? null : L[(i + h.orb + L.length) % L.length]; }); return to.every(p => p && p[1] > this.top && (q => !q || q.hub === h.id)(this.at(...p)) && !this.inBoss(...p)) ? to : null; }
  clump(r, seen = new Set()) { const out = [r]; seen.add(r); for (let i = 0; i < out.length; i++) for (const [c, y] of out[i].cells) for (const [a, b] of SIDES) { const q = this.at(c + a, y + b); if (q && !seen.has(q) && whole(out[i], a, b) && whole(q, -a, -b)) { seen.add(q); out.push(q); } } return out; }
  arena(r0, n) {
    const i = this.gen.zone; for (let r = r0; r < r0 + n; r++) for (const c of [0, 1, 5, 6]) if (this.rng.next() < .2) this.add([[c, r]], { zone: i, deep: true, hp: this.base() * .9 }); if (this.rng.next() < .4) this.items.push({ id: this.id++, kind: 'ore', c: this.rng.int(COLS), r: r0 });
  }
  base(k = 1) { return hpAt(this.gen.zone, k) * heatHp(this.heat); }
  remove(r) { this.rev = (this.rev || 0) + 1; this.rocks.delete(r.id); for (const [c, y] of r.cells) if (this.grid.get(key(c, y)) === r) this.grid.delete(key(c, y)); }
  mid(r) { let x = 0, y = 0; for (const [c, q] of r.cells) { x += c; y += q; } const n = r.cells.length; return [X0 + (x / n + .5) * CELL, this.y(y / n) + CELL / 2]; }
  seen(r) { return r.cells.some(c => c[1] >= this.top && c[1] < this.top + ROWS); }

  // ------------------------------------------------------------ hurting things
  hurt(r, dmg, o = {}) {
    if (!this.rocks.has(r.id) || dmg <= 0) return; if (r.kind === 'kimber' && (!o.how || o.how === 'shot' || o.how === 'burn')) { if (!r.lit) { r.lit = true; this.emit('lit', { r }); this.queue.push({ t: .2, f: () => this.launch(r) }); } return; } const s = this.s, [mx, my] = this.mid(r); if (r.veil) { r.veil = false; this.emit('bare', { r }); } if (s.key && r.deep) dmg *= 1 + s.key; const dim = s.eclipse && r.deep && this.dark(); if (dim) dmg *= 1 + s.eclipse; const hot = s.hot && r.cells.some(c => c[0] === this.col); if (hot) dmg *= 1 + s.hot;
    dmg = Math.max(.1, dmg); const how = o.how || 'shot'; if (s.key && r.deep) { this.proc('key'); this.credit('key', Math.min(dmg, r.hp) * s.key / (1 + s.key)); } if (hot) { this.proc('hot'); this.credit('hot', Math.min(dmg, r.hp) * s.hot / (1 + s.hot)); } if (dim) { this.proc('eclipse'); this.credit('eclipse', Math.min(dmg, r.hp) * s.eclipse / (1 + s.eclipse)); } this.credit(o.src || how, Math.min(dmg, r.hp)); if (r.tookAt !== this.turn) { r.tookAt = this.turn; r.took = 0; } r.took += Math.min(dmg, r.hp); if (how !== 'shot' && how !== 'burn' && !ACTS[how]) this.proc(how); r.hp -= dmg; r.flash = 1; if (o.nx !== undefined) { r.kx = -o.nx; r.ky = -o.ny; } this.emit('hit', { r, dmg, x: o.x ?? mx, y: o.y ?? my, nx: o.nx || 0, ny: o.ny || 0, crit: o.crit, how: o.how || 'shot', n: this.tally?.hits || 0 });
    
    // Constellation: the first few rocks the gun hits in a turn are one figure
    if (s.link && how !== 'link') { this.link(r.id, dmg, how === 'shot' || how === 'burn'); }
    if (r.hp > 0 && s.frac && r.hp < r.max * s.frac) { this.credit('frac', r.hp); this.proc('frac'); r.took += r.hp; r.hp = 0; r.shat = true; this.emit('shatter', { r, x: mx, y: my }); }
    if (r.hp <= .001 && this.rocks.has(r.id)) { this.smash(r, o.how || 'shot'); }
  }
  // Constellation: id is a rock, or 'foe'. fresh: a hit by the gun, which may take one of the places
  link(id, dmg, fresh) {
    const L = this.linked, was = L.includes(id), there = q => q === 'foe' ? this.boss?.hp > 0 : this.rocks.has(q); if (!was) { if (!fresh || L.length >= STARS) return; const to = L.filter(there).at(-1); L.push(id); if (to !== undefined) this.emit('link', { a: to, b: id }); }
    for (const q of L) if (q !== id && there(q)) q === 'foe' ? this.hurtBossBy(dmg * this.s.link, ...heart(this.boss), 'link') : this.hurt(this.rocks.get(q), dmg * this.s.link, { how: 'link' });
  }
  // Kimberlite: up it goes, and breaks the first thing in its way. up: how many rows it has come already
  launch(r) { if (!this.rocks.has(r.id) || r.shake) return; const [c, y] = r.cells[0], [x, y0] = this.mid(r); this.emit('launch', { r, x, y: y0, y1: this.climbs(r) }); this.smash(r, 'launch'); this.flies(c, y, r.max); }
  flies(c, y, max) { const h = this.beamOf({ cells: [[c, y]], face: 0 }); this.queue.push({ t: (y - h.y) * .035 + .02, f: () => { const x = X0 + (c + .5) * CELL; if (h.you) { this.emit('rammed', { x, y: 0, you: true }); this.ouch(1, 'kimber'); return; } if (h.r && !this.rocks.has(h.r.id)) { this.flies(c, h.y, max); return; } this.emit('rammed', { x, y: this.y(h.y) + CELL }); if (h.r) { this.credit('launch', h.r.hp); this.smash(h.r, 'launch'); } else this.hurtBossBy(max * 2, x, this.y(h.y) + CELL / 2, 'launch'); } }); }
  // how far up that is, on the screen
  climbs(r) { const h = this.beamOf({ cells: r.cells, face: 0 }); return h.you ? 0 : this.y(h.y) + CELL; }
  // the first thing behind a rock, the way the hit was going. Damage goes on into it, and on again if that breaks too
  behind(r, x, y, vx, vy) { const m = Math.hypot(vx, vy) || 1; for (let d = 8; d < 210; d += 8) { const X = x + vx / m * d, Y = y + vy / m * d, q = this.at(Math.floor((X - X0) / CELL), Math.floor((Y - this.rise) / CELL) + this.top); if (q && q !== r) return this.seen(q) ? { q, X, Y } : null; if (this.boss && this.boss.hp > 0 && this.body.some(b => touchShape(b, X, Y, 4))) return { X, Y }; } return null; }
  on(r, x, y, vx, vy, d, how = 'through') { const h = this.behind(r, x, y, vx, vy); if (!h) return; this.emit('through', { x, y, x1: h.X, y1: h.Y }); if (h.q) this.hurt(h.q, d, { how, vx, vy, x: h.X, y: h.Y }); else this.hurtBossBy(d, h.X, h.Y, how); }
  // who did what: for the icons at the foot of the screen, and for the reckoning at the end
  credit(id, n) { this.by[id] = (this.by[id] || 0) + n; }
  proc(id) { this.emit('proc', { id }); }
  // something a goal counts: id is the part it opens
  feat(id, n = 1) { this.emit('feat', { id, n }); }
  // idle: not of anyone's doing in this turn, such as rock a guardian moves into. It breaks, but it is not something you dropped
  smash(r, how, idle) {
    if (!this.rocks.has(r.id)) return; const [x, y] = this.mid(r), s = this.s, base = Math.max(1, r.max); this.remove(r); this.loose = true; if (s.cave && !idle && !this.leaving && how !== 'crush') this.knock(r); if (this.ray && s.m.kindle && how === 'burn') { const more = Math.min(s.m.kindle, PT.fed - (this.ray.fed || 0)); if (more > 0) { this.ray.fed = (this.ray.fed || 0) + more; this.ray.left += more; this.ray.all = Math.max(this.ray.all, this.ray.left); this.emit('fed', { x, y }); } } const T = this.tally; if (T && !idle && how !== 'crush' && !this.leaving) this.count(r, x, y); if (T && !idle) { T.broke++; if (how === 'fall') { T.fell++; } } if (how === 'fall' && !(this.boss && this.boss.hp <= 0)) this.fellAll = (this.fellAll || 0) + 1;
    this.emit('smash', { r, x, y, how, idle, n: T?.broke || 0 }); if (!this.leaving && how !== 'crush') { const g = this.gun; if (g.heavy && r.deep) this.feat('sledge'); if (g.fan && how === 'shot') { if (this.tight) this.feat('choke'); } } if (!this.leaving && !r.stay && !r.again) this.xp(r.cells.length + (r.deep ? 1 : 0) + (r.kind === 'geode' ? 3 : 0));
    if (r.kind === 'geode') this.emit('geode', { x, y });
    // entangled: it stays away only if the other goes in the same turn
    if (r.tie && !this.leaving) { const m = this.mate(r); this.back = this.back.filter(q => q.tie !== r.tie); if (m && !idle && how !== 'crush') this.back.push({ cell: [...r.cells[0]], tie: r.tie, hp: r.max, zone: r.zone, id: m.id }); else if (!m && !idle) this.emit('untied', { x, y }); }
    if (r.line && !this.leaving && how !== 'fall') { const l = this.stream(r.line).filter(q => q.n > r.n && !q.held); l.forEach((q, i) => { q.held = q.shake = true; this.queue.push({ t: .1 + i * .07, f: () => this.fall(q) }); }); }
    if (r.kind === 'star' && how === 'star') this.queue.push({ t: .05, f: () => this.burst(x, y, 104, base * 1.5, 'star') });
    if (r.kind === 'gas') this.queue.push({ t: .07, f: () => this.burst(x, y, 82, Math.max(base * 1.3, hpAt(r.zone, 0) * heatHp(this.heat) * .7), 'gas') });
    if (r.shat && s.chain) this.queue.push({ t: .06, f: () => this.burst(x, y, 62, base * .3, 'chain') });
    if (!this.leaving && how !== 'crush') {
      if (s.cinder && how !== 'fall') this.fires.push({ cells: r.cells.map(c => [...c]), t: FIRE });
      if (s.keg && how !== 'fall' && r.kind !== 'gas' && this.luck.next() < s.keg) this.kegs.push([...r.cells[this.luck.int(r.cells.length)], r.zone]);
      // Antimatter: beside it, whatever had nearly the figure it had when the turn began. What goes this way takes nothing more with it
      if (s.anti && how !== 'fall' && how !== 'anti') { const n = this.figure(r), l = [...this.around(r)].filter(q => !q.stay && Math.abs(this.figure(q) - n) <= n * s.anti); if (l.length) { this.proc('anti'); this.emit('anti', { x, y, to: l.map(q => this.mid(q)) }); this.queue.push({ t: .1, f: () => { for (const q of l) if (this.rocks.has(q.id)) { this.credit('anti', q.hp); this.smash(q, 'anti'); } } }); } }
      const cold = Math.max(s.frost, r.cold || 0); if (cold && r.ice) { const l = [...this.around(r)].filter(q => q.ice); if (l.length) this.queue.push({ t: .07, f: () => { const L = l.filter(q => this.rocks.has(q.id)); if (L.length) this.emit('crack', { x, y, to: L.map(q => this.mid(q)) }); for (const q of L) this.hurt(q, q.max * cold, { how: s.frost ? 'frost' : 'freeze' }); } }); if (this.boss?.hp > 0) { const [q, d] = nearest(this.body, x, y); if (d < 76) this.hurtBossBy(r.max * cold, x, y, s.frost ? 'frost' : 'freeze', false, q); } }
    }
    if (how !== 'fall' && how !== 'crush' || r.shat) { const n = s.shard; if (n && this.shots.length < 130) for (let i = 0; i < n; i++) { const a = (i + this.luck.next()) / n * TAU; this.shots.push({ x, y, vx: Math.cos(a), vy: Math.sin(a), r: 3.2, dmg: this.flat() * 2.5, sp: 520, age: 0, shard: true, wear: 1, acid: s.vitriol, hits: 0, bank: 0, pierce: 0 }); } }
  }
  // Bounty: the marked rock. Full set: so many kinds in one turn, and the ground stays where it is
  count(r, x, y) {
    const s = this.s, T = this.tally; if (s.bounty && r.id === this.mark) { this.mark = null; this.paid++; this.proc('bounty'); this.emit('paid', { x, y, n: Math.round(this.paid * s.bounty * 1000) / 10 }); if (s.jackpot) this.items.push({ c: r.cells[0][0], r: r.cells[0][1], kind: 'ore' }); }
    if (s.full && this.may('full')) { const l = T.kinds ||= [], k = r.deep ? 'deep' : r.kind || 'rock'; if (!l.includes(k)) { l.push(k); if (l.length === SET) { this.setAt = this.turn; this.proc('full'); this.emit('set', { x, y }); } } }
  }
  may(id) { return id !== 'full' || this.turn - this.setAt > this.s.full; }
  // which rock is marked for the turn that comes: any in view that stands for itself
  hunt() { this.mark = null; if (!this.s.bounty) return; const l = [...this.rocks.values()].filter(r => this.seen(r) && !r.stay && !r.veil && !r.hub && r.kind !== 'kimber' && !r.cells.some(c => c[1] >= this.top + ROWS)); if (l.length) this.mark = this.luck.pick(l).id; }
  // the figure on a rock as the turn began
  figure(r) { return Math.max(0, r.hp) + (r.tookAt === this.turn ? r.took : 0); }
  // Eclipse: the turn now under way is a dark one
  dark() { return !!this.s.eclipse && this.turn > 0 && this.turn % DARK === 0; }
  // the number of the turn you are in, whether you have fired yet or not
  now() { return this.left || this.begun ? this.turn : this.turn + 1; }
  // Momentum and Last stand: they raise everything you do
  zeal() { const s = this.s; return (1 + (s.pace || 0) * this.mo) * (s.last && this.hull === 1 ? 1 + s.last : 1) * (1 + (s.bounty || 0) * this.paid) * (1 + (s.light || 0) * this.bare()); }
  // Travel light: empty slots, and with All in the shields that are gone
  bare() { const s = this.s; return s.empty + (s.nothing ? Math.max(0, s.hull - this.hull) : 0); }
  power() { return this.s.dmg * this.zeal(); }                                         // what abilities go by, the same for every gun
  flat() { return this.power() * heft(this.gen.zone); }                    // what does a fixed amount a turn keeps up with the rock this way
  bite() { return this.gun.dmg * this.s.gd * this.power() * this.might(); }              // what one shot of this gun does
  might() { return this.live.over ? 1 + this.s.acts.over?.v || 1 : 1; }                 // Overcharge: your shots, and nothing else
  burst(x, y, R, dmg, how) {
    this.emit('burst', { x, y, R, how }); if (this.s.tempest && how === 'blast') this.leap(x, y, null, 3); for (const r of [...this.rocks.values()]) { let d = 1e9; for (const [c, q] of r.cells) { const l = X0 + c * CELL, t = this.y(q); d = Math.min(d, Math.hypot(x - clamp(x, l, l + CELL), y - clamp(y, t, t + CELL))); } if (d < R && this.seen(r)) this.hurt(r, dmg * (d < R * .5 ? 1 : .7), { how }); }
    if (this.boss) { const [q, d] = nearest(this.body, x, y); if (d < R) this.hurtBossBy(dmg * .7, x, y, how, false, q); }
  }
  xp(n) { this.emit('xp', { n }); }
  // everything no longer tied to an anchor comes down
  // what would come down if this one went
  hung(x) { const held = new Set([x]); for (const r of this.rocks.values()) if (r !== x && !held.has(r) && r.hub !== x.id && this.fixed(r)) this.clump(r, held); return [...this.rocks.values()].filter(r => !held.has(r)); }
  // the cells an olivine can grow into
  room(r) { const l = []; for (const [c, y] of r.cells) for (const [a, b] of SIDES) if (c + a >= 0 && c + a < COLS && y + b > this.top + 1 && !this.busy(c + a, y + b) && !this.items.some(q => q.c === c + a && q.r === y + b)) l.push([c + a, y + b]); return l; }
  fixed(r) { const z = zoneAt(r.zone).id === 'outer'; return r.deep || r.kind === 'float' || z || r.held || !!r.hub && this.rocks.has(r.hub) || !!r.line || !!r.tie || !!r.puff; }
  collapse() {
    this.loose = false; const held = new Set(); for (const r of this.rocks.values()) if (this.fixed(r)) if (!held.has(r)) this.clump(r, held);
    const down = [...this.rocks.values()].filter(r => !held.has(r)); if (!down.length) return; down.sort((a, b) => b.cells[0][1] - a.cells[0][1]);
    down.forEach((r, i) => { r.held = true; r.shake = true; this.queue.push({ t: .16 + Math.min(i, 10) * .05, f: () => this.fall(r) }); }); this.emit('loose', { n: down.length });
  }
  // Knock-on: what is right behind a rock that broke or fell, column by column, away from the gun. Also rock still coming up under the floor (two rows of it, on every screen)
  knock(r) {
    const s = this.s, d = r.max * s.cave, hit = new Set(); let foe = null; for (const c of new Set(r.cells.map(q => q[0]))) { const bot = Math.max(...r.cells.filter(q => q[0] === c).map(q => q[1])); for (let y = bot + 1; y < this.top + ROWS + 2; y++) { const q = this.at(c, y); if (q && q !== r) { if (!q.shake) hit.add(q); break; } if (this.inBoss(c, y)) { foe ||= [X0 + (c + .5) * CELL, this.y(y) + CELL / 2]; break; } } }
    if (!hit.size && !foe) return; const [x, y] = this.mid(r); this.queue.push({ t: .14, f: () => { for (const q of hit) if (this.rocks.has(q.id)) { const [a, b] = this.mid(q); this.emit('through', { x, y, x1: a, y1: b }); if (s.slide && this.seen(q)) this.burst(a, b, 58, d, 'slide'); else this.hurt(q, d, { how: s.slide ? 'slide' : 'cave' }); } if (foe) { this.emit('through', { x, y, x1: foe[0], y1: foe[1] }); s.slide ? this.burst(...foe, 58, d, 'slide') : this.hurtBossBy(d, ...foe, 'cave'); } } });
  }
  fall(r) {
    if (!this.rocks.has(r.id)) return; const s = this.s, [x, y] = this.mid(r); this.emit('fall', { r, x, y });
    this.credit('fall', r.hp); this.smash(r, 'fall');
  }

  // ------------------------------------------------------------ firing
  // f: 0..1, how far the finger is from the gun. Only the scatter cares
  // can the next one go? Weight takes its time coming down, so a slug may follow another that is still falling
  open() { return this.state === 'aim' || this.state === 'fly' && !!this.gun.heavy && this.left > 1 && !this.mag.length && this.hull > 0 && !(this.boss && this.boss.hp <= 0) && (!!this.boss || [...this.rocks.values()].some(r => this.seen(r))); }
  fire(a, { f = .5, L = 300, h = 0 } = {}) {
    if (!this.open()) return false; if (this.state === 'fly') this.left--; a = clamp(a, .12, Math.PI - .12); const g = this.gun, s = this.s, again = this.left > 0, m = s.m; for (const id in this.armed) { this.spend(id); if (id === 'refire') this.left += again ? 1 : 0; else this.live[id] = id === 'brace' || id === 'guard' ? HOLD : 1; } const more = !again && this.armed.refire ? 1 : 0; this.armed = {}; this.state = 'fly'; this.t = 0; this.hold = 0; if (!again) { this.begin(); this.left = s.lobs + more; this.shocks = []; this.touched.clear(); this.into = new Map(); this.q.ember = this.q.hot || 0; this.q.hot = 0; } this.fired = 0; this.aim = a; this.veers = s.turns; this.tight = g.fan && f >= .66;
    const list = []; let t = 0; if (g.light) { this.ray = { left: s.burn, all: s.burn, on: true, a, want: a, tick: 0, hot: 0, old: s.ghost ? this.past.map(q => q.a) : [] }; this.mag = list; this.ammo = 0; this.emit('fire', { a, again }); return true; }
    const n = this.rounds(), fan = this.spread(f), row = g.lodge ? this.row() : null, mul = this.choked(f), volley = (n, at, o) => { for (let i = 0; i < n; i++) list.push({ t: at + i * g.gap, a: fan ? a + (n > 1 ? (i / (n - 1) - .5) * fan : 0) : a, gun: true, i, path: row ? this.path(a, L, h, row[i]) : null, mul, ...o }); return at + n * g.gap; };
    const t1 = volley(n, t); if (m.boulder) Object.assign(list[list.length - 1], { giant: true, t: t1 + .1 }); if (m.twin) volley(1, t, { a: Math.PI - a, twin: true, mul: mul * m.twin });
    if (m.muzzle) this.queue.push({ t: t + .02, f: () => { this.emit('muzzle', {}); for (const r of [...this.rocks.values()]) if (r.cells.some(c => c[1] >= this.top && c[1] < this.top + PT.rows)) this.hurt(r, this.bite() * m.muzzle, { how: 'muzzle' }); if (this.boss?.hp > 0 && this.body.some(q => (q.pts ? q.y0 : q.a ? Math.min(q.a[1], q.b[1]) - q.r : q.y - q.r) < CELL * PT.rows)) this.hurtBossBy(this.bite() * m.muzzle, ...heart(this.boss), 'muzzle'); } });
    if (s.ghost && !again) this.past.forEach((q, j) => { const fan = this.spread(q.f), k = this.choked(q.f) * s.ghost; for (let i = 0; i < n; i++) list.push({ t: i * g.gap + j * .12, a: fan ? q.a + (n > 1 ? (i / (n - 1) - .5) * fan : 0) : q.a, gun: true, ghost: true, i, path: row ? this.path(q.a, q.L, q.h, row[i]) : null, mul: k }); });
    this.past = [{ a, f, L, h }, ...this.past].slice(0, s.mirage ? 2 : 1); this.mag = list.sort((a, b) => a.t - b.t); this.ammo = n; this.emit('fire', { a, n, again, f }); return true;
  }
  // how many shots the next pull of the trigger sends out. A Second barrel is the last shot of the turn, and holds fewer
  rounds() { const s = this.s, m = s.m; return m.barrel && this.left === 1 ? Math.max(1, Math.round(s.n * m.barrel)) : s.n; }
  choked(f) { return this.s.m.choke ? 1 + this.s.m.choke * clamp(f, 0, 1) : 1; }
  // a turn begins with the first thing you do in it: a shot, or an active ability
  begin() { if (this.begun) return; this.begun = true; this.turn++; this.tally = { hits: 0, broke: 0, fell: 0, dmg: 0 }; this.linked = []; }
  shoot(m) {
    const g = this.gun, s = this.s, M = s.m, mul = m.mul ?? 1, p = this.bite() * mul, big = m.giant ? M.boulder : 1; this.emit('shot', { a: m.a, giant: m.giant }); if (m.gun && !m.ghost) this.ammo--;
    const heat = g.gain ? Math.min(HOTTEST, s.warm + (M.ember ? Math.round(this.q.ember * M.ember) : 0)) : 0;
    const [x, y] = m.path?.[0] || [RIG.x, RIG.y]; this.shots.push({ x, y, path: m.path, d: 0, vx: Math.cos(m.a), vy: Math.sin(m.a), sp: g.speed, r: m.giant ? 15 : g.r * s.size, dmg: (p + this.bite() * s.gain * heat * mul) * big, base: p * big, k: mul, heat, age: 0, dist: 0, hits: 0, laps: 0, bank: 0, pierce: s.deep + (m.i < M.pierce ? 1 : 0), tip: m.i < M.pierce, wear: g.wear ? g.wear + s.wear + (M.spring || 0) : 0, springs: M.spring || 0, giant: m.giant, twin: m.twin, split: m.ghost ? 0 : s.split || s.cluster, turned: 0, gun: true, ghost: m.ghost, fly: 0, src: m.ghost ? 'ghost' : 'gun' });
  }
  // how wide the shots fan out. The scatter's is up to your finger
  spread(f) { const g = this.gun; return g.fan ? g.fan[0] + (g.fan[1] - g.fan[0]) * clamp(f, 0, 1) : 0; }
  // needles follow a line you draw: from the gun through the place you first touched (S) to where your finger is (T). As three numbers: the way there, how far,
  // and how far the middle of it is pulled aside. Touch without moving and it is straight
  // The throw that takes a slug through this point: sideways it keeps its speed, downward it falls. There is one such throw at most; a point too high and too far to the side gets the flattest there is
  static lob(x, y, g, R = g.r) {
    const dx = clamp(x, X0 + R, X1 - R) - RIG.x, dy = Math.min(y, ROWS * CELL - R) - RIG.y, v = g.speed, k = g.fall / (2 * v * v), up = g.fall * DT / 2 / v, q = 1 + 4 * k * (dy - k * dx * dx);
    let a = q <= 1 ? 0 : Math.atan2(Math.sqrt(q) - 1, 2 * k * Math.abs(dx)); a = Math.atan2(Math.max(0, Math.sin(a) - up), Math.cos(a)); return dx < 0 ? Math.PI - a : a;
  }
  static draw([sx, sy], [tx, ty]) {
    const dx = tx - RIG.x, dy = ty - RIG.y, L = Math.hypot(dx, dy) || 1, X = sx - RIG.x, Y = sy - RIG.y, side = (dx * Y - dy * X) / L, k = clamp((dx * X + dy * Y) / L / L, .22, .78), w = clamp((Math.hypot(tx - sx, ty - sy) - 14) / 50, 0, 1); return { a: Math.atan2(dy, dx), L, h: clamp(side / (4 * k * (1 - k)) * w, -L * .5, L * .5) };
  }
  // the line itself, a point every STEP, dx beside the middle one. After T it goes on straight, as far as the walls, the floor or the line.
  // What pulls at shots bends the whole line: the middle is walked again step by step, turned a little more by each pull (off)
  path(a, L, h, dx = 0) {
    const X = Math.cos(a), Y = Math.sin(a), P = [], cx = RIG.x + X * L / 2 - Y * h * 2, cy = RIG.y + Y * L / 2 + X * h * 2, ex = RIG.x + X * L, ey = RIG.y + Y * L, R = this.gun.r, N = 48; let px, py, left = 0, tx = X, ty = Y;
    const W = this.pulls(); let rx, ry, mx, my, off = 0; const warp = (x, y, ux, uy) => { if (!W.length) return [x, y, ux, uy]; if (mx === undefined) { mx = x; my = y; } else { const l = Math.hypot(x - rx, y - ry), t = Math.atan2(uy, ux) + off, c = Math.cos(t), s = Math.sin(t); mx += c * l; my += s * l; const [p, q] = bend(W, mx, my, c, s, l); off += Math.atan2(c * q - s * p, c * p + s * q); } rx = x; ry = y; const t = Math.atan2(uy, ux) + off; return [mx, my, Math.cos(t), Math.sin(t)]; };
    let under = false, gx = 0, gy = 0; const me = {}, put = (...o) => { const [x, y, ux, uy] = warp(...o); let u = x - uy * dx + gx, v = y + ux * dx + gy, jump; const q = this.warp(me, u, v, ux, uy); if (q && this.blind) { P.push([u, v, ux, uy]); return false; } if (q) { gx += q[0] - u; gy += q[1] - v; u = q[0]; v = q[1]; jump = 1; } if (v > 6) under = true; if (P.length && (u < X0 - 2 || u > X1 + 2 || v > ROWS * CELL - R || v < 3 && uy < 0 && under)) return false; P.push(jump ? [u, v, ux, uy, 1] : [u, v, ux, uy]); return true; };
    const at = q => [(1 - q) ** 2 * RIG.x + 2 * q * (1 - q) * cx + q * q * ex, (1 - q) ** 2 * RIG.y + 2 * q * (1 - q) * cy + q * q * ey], along = q => { const u = (1 - q) * (cx - RIG.x) + q * (ex - cx), v = (1 - q) * (cy - RIG.y) + q * (ey - cy), l = Math.hypot(u, v) || 1; return [u / l, v / l]; };
    // round a tight bend the row closes up, or its inside would double back on itself
    if (dx) { let k = 0; for (let i = 0, [u, v] = along(0), [x, y] = at(0); i < N; i++) { const [m, n] = along((i + 1) / N), [X1, Y1] = at((i + 1) / N); k = Math.max(k, Math.abs(u * n - v * m) / (Math.hypot(X1 - x, Y1 - y) || 1)); [u, v, x, y] = [m, n, X1, Y1]; } dx *= Math.max(.25, Math.min(1, .75 / (k * this.row()[0] * -1 || 1e-9))); }
    [px, py] = at(0); put(px, py, ...along(0));
    for (let i = 1; i <= N; i++) { const [x, y] = at(i / N), l = Math.hypot(x - px, y - py) || 1e-6; for (left += l; left >= STEP; left -= STEP) { const q = (i - (left - STEP) / l) / N; if (!put(...at(q), ...along(q))) return P; } px = x; py = y; } [tx, ty] = along(1);
    for (let i = 1; i < 260; i++) if (!put(ex + tx * (STEP * i - left), ey + ty * (STEP * i - left), tx, ty)) break; return P;
  }
  // where the whole row is going, as far as the walls, the floor or a guardian. sure: how far every needle gets whatever happens, which is into the rock
  // that can first stop it. Past that it depends on what has broken by then, so no one can say where it will stick, and the aim does not pretend to
  lanes(a, L, h, row = this.row()) { return row.map(dx => { const P = this.path(a, L, h, dx), met = new Set(); let end = P.length, hit = null, sure = 0, thru = null, n = 0; for (let i = 1; i < P.length; i++) { if (thru && ![...thru].some(k => this.over(P[i][0], P[i][1], TIP, k))) thru = null; const t = this.touch(P[i][0], P[i][1], TIP, thru); if (!t) continue; hit ||= t.r || t.boss; if (!t.r) { end = i + 1; break; } met.add(t.r); if (t.r.kind === 'tar') { end = i + 1; break; } (thru ||= new Set()).add(t.r); if (++n > this.s.deep) sure ||= i + 1; } return { pts: P.slice(0, end), hit, met, sure: sure || end }; }); }
  // needles fly side by side: how far each is from the middle of the row
  row() { const n = this.s.n, w = Math.min((n - 1) * 13, 78) * (this.s.m.wire ? PT.wire : 1) * (this.s.m.pins ? PT.pins : 1); return Array.from({ length: n }, (_, i) => n > 1 ? (i / (n - 1) - .5) * w : 0); }
  // the comet: turned in flight toward a point. The light: pointed somewhere else, put out, lit again
  veer(x, y) { if (this.state !== 'fly' || this.veers <= 0) return false; const l = this.shots.filter(b => b.gun && !b.ghost && !b.drill && !b.gone && this.gun.gain); if (!l.length) return false; this.veers--; for (const b of l) { const X = b.twin ? X0 + X1 - x : x, dx = X - b.x, dy = y - b.y, d = Math.hypot(dx, dy) || 1; b.vx = dx / d; b.vy = dy / d; b.thru = null; b.age = Math.min(b.age, 1.5); this.emit('veer', { x: b.x, y: b.y, a: Math.atan2(dy, dx) }); if (this.s.m.flare) this.burst(b.x, b.y, 74, b.dmg * this.s.m.flare, 'flare'); if (this.s.hard) this.stoke(b, this.s.hard); } return true; }
  steer(a) { if (this.ray) this.ray.want = clamp(a, .12, Math.PI - .12); }
  burn(on) { if (this.ray) this.ray.on = on; }
  // The aim, as you see it. It knows the shot, the walls and the rock. What the ground does to a shot on its way (pulls and pushes, wormholes) it leaves out, and the Lens while it is hidden:
  // that is yours to judge. how: trace, lanes or beam
  sight(how, ...a) { this.blind = true; try { return this[how](...a); } finally { this.blind = false; } }
  // everything that bends a shot just now: a guardian's pull, and lodestones. The same for every gun
  pulls() { return this.blind ? [] : [...(this.boss && this.boss.hp > 0 ? wells(this.boss) : []), ...(this.poles || []).filter(r => this.rocks.has(r.id) && this.y(r.cells[0][1]) < ROWS * CELL).map(r => { const [x, y] = this.mid(r); return { x, y, k: 1.2, far: 120 }; })]; }
  // the light: where it goes, what it touches. Walls and rock each count as a corner
  // n: how many corners it still had
  beam(a, x = RIG.x, y = RIG.y, corners = this.s.corners, skip = null) {
    let vx = Math.cos(a), vy = Math.sin(a), n = corners, left = 1300 + 340 * Math.max(0, corners - 3), thru = skip; const me = {}, pts = [[x, y]], met = [], F = ROWS * CELL, R = this.gun.r, W = this.pulls();
    while (left > 0) {
      if (W.length) { [vx, vy] = bend(W, x, y, vx, vy, 5); const q = Math.hypot(vx, vy); vx /= q; vy /= q; if (left % 25 === 0) pts.push([x, y]); } x += vx * 5; y += vy * 5; left -= 5; { const q = this.warp(me, x, y, vx, vy); if (q && this.blind) break; if (q) { pts.push([x, y]); [x, y] = q; pts.push([x, y, 1]); thru = null; } } let nx = 0, ny = 0, wall = 1; if (x < X0 + R) { x = X0 + R; nx = 1; } else if (x > X1 - R) { x = X1 - R; nx = -1; } if (y > F - R) { y = F - R; ny = -1; } if (y < RIG.y) break;
      if (thru && !this.over(x, y, R, thru)) thru = null; const h = this.touch(x, y, R, thru); if (h) { nx = h.nx; ny = h.ny; x += nx * h.o; y += ny * h.o; wall = 0; } if (!nx && !ny) continue;
      pts.push([x, y]); met.push({ x: x - nx * R, y: y - ny * R, nx, ny, r: h?.r, boss: h?.boss, s: h?.s, wall, vx, vy }); if (n-- <= 0 || h?.r?.kind === 'tar') return { pts, met, n }; const d = vx * nx + vy * ny; if (d < 0) { vx -= 2 * d * nx; vy -= 2 * d * ny; }
    }
    pts.push([x, y]); return { pts, met, n };
  }
  // Fork: a second beam goes on through the first rock, as if it were not there
  forks(B) { if (!this.s.m.fork) return []; const q = B.met.find(m => !m.wall); if (!q?.r || q.r.kind === 'tar') return []; return [this.beam(Math.atan2(q.vy, q.vx), q.x - q.nx * -this.gun.r, q.y - q.ny * -this.gun.r, Math.max(1, B.n), q.r)]; }
  scorch(dt) {
    const q = this.ray, s = this.s, m = s.m; if (q.on) { q.left -= dt; q.tick += dt; const d = q.want - q.a, v = 5.5 * dt; q.a += clamp(d, -v, v); } if (q.left <= 0) { this.past = [{ a: q.a }, ...this.past].slice(0, s.mirage ? 2 : 1); this.ray = null; this.emit('dark', {}); return; }
    while (q.tick >= .05) { q.tick -= .05; const B = this.beam(q.a), h0 = B.met.find(h => !h.wall), k0 = h0 && (h0.r?.id ?? 'foe'), T = .05; q.hot = h0 && q.k === k0 ? q.hot + T : 0; q.k = k0; const base = this.bite() * T * (m.point ? 1 + m.point * Math.min(1, q.hot / PT.hold) : 1); const go = (l, f, src = 'gun') => { let i = 0; for (const h of l) { if (h.wall) { i++; continue; } let d = base * f * Math.pow(s.keep, i++) * this.homing(h.vy), crit = s.facet && this.luck.next() < s.facet; if (crit) { this.credit('facet', d * 2); this.proc('facet'); d *= 3; } this.hits++; this.tally.hits++; if (h.boss) { if (h.s.mul) this.hurtBossBy(d, h.x, h.y, 'burn', crit, h.s, src); if (!this.ray) return; } else if (this.rocks.has(h.r.id)) { const slab = h.r.kind === 'slab' && h.ny < -.6; if (slab) d *= .15; this.touched.add(h.r.id); if (s.acid) h.r.soak = 1; if (s.frost) h.r.ice = 1; if (m.wide) for (const n of this.around(h.r)) this.hurt(n, d * m.wide, { how: 'burn', src: 'gun' }); this.hurt(h.r, d, { x: h.x, y: h.y, nx: h.nx, ny: h.ny, vx: h.vx, vy: h.vy, crit, how: 'burn', src }); if (crit && s.diamond) this.chips(h.x, h.y, 1); if (!this.rocks.has(h.r.id)) { if (i > 3) this.feat('fork'); } } } }; this.glean(B.pts); go(B.met, 1); for (const f of this.ray ? this.forks(B) : []) if (this.ray) { this.glean(f.pts); go(f.met, m.fork); } if (!this.ray) return; if (s.ghost) for (const a of q.old) { const G = this.beam(a); this.glean(G.pts); if (s.trail) this.lay(G.pts); go(G.met, s.ghost, 'ghost'); if (!this.ray) return; } if (s.trail) this.lay(B.pts); const f = B.met.find(h => !h.wall); if (f) { if (s.volt) { let L = 0; for (let i = 1; i < B.pts.length; i++) { L += Math.hypot(B.pts[i][0] - B.pts[i - 1][0], B.pts[i][1] - B.pts[i - 1][1]); if (Math.hypot(B.pts[i][0] - f.x, B.pts[i][1] - f.y) < 6) break; } q.volt = (q.volt || 0) + this.gun.w * .3 * T * Math.min(1, L / FARTHEST); if (q.volt >= 1) { q.volt--; this.zap(f.x, f.y, f.r, s.volt * 1.3); } } this.charge(this.gun.w * T, f.x, f.y, f.r); } if (!this.ray) return; }
  }
  around(r) { const o = new Set(); for (const [c, y] of r.cells) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = this.at(c + a, y + b); if (q && q !== r) o.add(q); } return o; }

  // ------------------------------------------------------------ touching: rounded squares, joined where cells are joined; wedges; circles
  // A little squarer than it is drawn, for two reasons: blocks that meet at their corners leave no gap to slip through, and where two blocks lie flush the
  // seam is as flat as it looks. skip: what this shot is passing through, which counts as open ground
  touchCell(x, y, R, c, r, k, skip) {
    const l = X0 + c * CELL, t = this.y(r); if (k.tri) return this.touchTri(x, y, R, l, t, k.tri);
    const j = (a, b) => { const q = this.at(c + a, r + b); return q === k || !!q && !q.tri && q !== skip && !skip?.has?.(q); }, L = j(-1, 0), Q = j(1, 0), T = j(0, -1), B = j(0, 1), x0 = l + (L ? 0 : RR), x1 = l + CELL - (Q ? 0 : RR), y0 = t + (T ? 0 : RR), y1 = t + CELL - (B ? 0 : RR), px = clamp(x, x0, x1), py = clamp(y, y0, y1); let dx = x - px, dy = y - py, d = Math.hypot(dx, dy);
    if (d > 1e-6) { if (L && x < l || Q && x > l + CELL) dx = 0; if (T && y < t || B && y > t + CELL) dy = 0; d = Math.hypot(dx, dy); if (d < 1e-6) return null; const o = R + RR - d; return o > 0 ? { o, nx: dx / d, ny: dy / d } : null; }
    let m = 1e9, nx = 0, ny = -1; const side = (free, q, a, b) => { if (free && q < m) { m = q; nx = a; ny = b; } }, all = L && Q && T && B; side(!L || all, x - l, -1, 0); side(!Q || all, l + CELL - x, 1, 0); side(!T || all, y - t, 0, -1); side(!B || all, t + CELL - y, 0, 1); return { o: m + R, nx, ny };
  }
  touchTri(x, y, R, l, t, k) {
    const a = l + RR, b = l + CELL - RR, c = t + RR, d = t + CELL - RR, P = k === 1 ? [[a, d], [a, c], [b, d]] : k === 2 ? [[a, d], [b, c], [b, d]] : k === 3 ? [[a, c], [b, c], [a, d]] : [[a, c], [b, c], [b, d]];
    let best = 1e9, bx = 0, by = 0, inside = true; const cx = (P[0][0] + P[1][0] + P[2][0]) / 3, cy = (P[0][1] + P[1][1] + P[2][1]) / 3;
    for (let i = 0; i < 3; i++) { const p = P[i], q = P[(i + 1) % 3], ex = q[0] - p[0], ey = q[1] - p[1], u = clamp(((x - p[0]) * ex + (y - p[1]) * ey) / (ex * ex + ey * ey), 0, 1), px = p[0] + ex * u, py = p[1] + ey * u, D = Math.hypot(x - px, y - py); if (D < best) { best = D; bx = px; by = py; } if ((ex * (y - p[1]) - ey * (x - p[0])) * (ex * (cy - p[1]) - ey * (cx - p[0])) < 0) inside = false; }
    const D = best || 1e-6; if (inside) return { o: R + RR + best, nx: (bx - x) / D, ny: (by - y) / D }; const o = R + RR - best; return o > 0 ? { o, nx: (x - bx) / D, ny: (y - by) / D } : null;
  }
  // the deepest thing a circle is touching
  touch(x, y, R, skip) {
    let best = null; const c0 = Math.floor((x - R - X0) / CELL), c1 = Math.floor((x + R - X0) / CELL), r0 = Math.floor((y - R - this.rise) / CELL) + this.top, r1 = Math.floor((y + R - this.rise) / CELL) + this.top;
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const k = this.at(c, r); if (!k || k === skip || skip?.has?.(k)) continue; const h = this.touchCell(x, y, R, c, r, k, skip); if (h && (!best || h.o > best.o)) { best = h; h.r = k; h.c = c; } }
    const b = this.boss; if (b && b.hp > 0 && !(this.blind && b.id === 'lens' && !b.lit)) { for (const s of this.body) { const h = touchShape(s, x, y, R); if (h && (!best || h.o > best.o)) { best = h; h.boss = b; h.s = s; } } }
    return best;
  }

  // A wormhole, with both ends in reach. It goes in on one side and is out at the far side of the other end, still going the same way: [x, y], or null.
  // b: whoever is flying. It has to be clear of an end before it can go in again
  warp(b, x, y, vx, vy) {
    if (!this.gates.length) return null; const mid = q => [X0 + (q[0] + .5) * CELL, this.y(q[1]) + CELL / 2]; if (b.out) { const [p, q] = b.out; if (Math.hypot(x - X0 - (p + .5) * CELL, y - this.y(q) - CELL / 2) < GATE + 3) return null; b.out = null; }
    for (const g of this.gates) { if (Math.max(g.a[1], g.b[1]) >= this.top + ROWS) continue; for (const [p, q] of [[g.a, g.b], [g.b, g.a]]) { const [px, py] = mid(p), dx = x - px, dy = y - py; if (dx * dx + dy * dy > GATE * GATE || dx * vx + dy * vy > 0) continue; const [qx, qy] = mid(q), d = 2 * (dx * vx + dy * vy); b.out = q; return [qx + dx - d * vx, qy + dy - d * vy, g, p, q]; } } return null;
  }
  // where a shot fired this way would go; the aiming line is this, seen through `sight`. Same collisions, no consequences.
  // What goes straight through rock goes through it here too, what sticks stops, and what falls through the floor comes in again at the top
  trace(a, bounces, far = 900) {
    a = clamp(a, .12, Math.PI - .12); const g = this.gun; if (g.lodge) return this.lanes(a, 300, 0, [0])[0]; if (g.light) { const B = this.beam(a, undefined, undefined, Math.min(bounces, this.s.corners)); return { pts: B.pts, hit: B.met.find(m => !m.wall)?.r || B.met.find(m => m.boss)?.boss || null, side: this.forks(B).map(f => f.pts) }; }
    // it takes the very steps the shot will take (move, drop1, strike), or a bounce off a corner would send the two different ways
    let x = RIG.x, y = RIG.y, vx = Math.cos(a), vy = Math.sin(a), left = far, R = g.r * this.s.size, n = bounces, sp = g.speed, W = this.pulls(), M = this.s.m, pierce = M.pierce ? 1 : 0, springs = M.spring || 0, laps = this.s.back, thru = null, i = 0, N = 1, st = 0, tick = 0; const me = {}, pts = [[x, y]], on = [], F = ROWS * CELL; let hit = null; const turn = () => { pts.push([x, y]); on.push([x, y]); return n-- <= 0; };
    while (left > 0) {
      if (!i) {
        if (g.heavy) { vx *= sp; vy = vy * sp + g.fall * DT; for (const q of W) { const dx = q.x - x, dy = q.y - y, d = Math.hypot(dx, dy) || 1; if (d < q.far) { vx += (dx / d * q.k - dy / d * (q.w || 0)) * 900 * DT; vy += (dy / d * q.k + dx / d * (q.w || 0)) * 900 * DT; } } sp = Math.min(1500, Math.hypot(vx, vy)) || 1; vx /= sp; vy /= sp; N = Math.ceil(sp * DT / 6); }
        else { if (W.length) [vx, vy] = bend(W, x, y, vx, vy, sp * DT); const m = Math.hypot(vx, vy) || 1; vx /= m; vy /= m; N = Math.ceil(sp * DT / Math.min(6, Math.max(3, R))); }
        st = sp * DT / N; if ((g.heavy || W.length) && ++tick % 3 === 0) pts.push([x, y]);
      }
      i = (i + 1) % N; x += vx * st; y += vy * st; left -= st; { const q = this.warp(me, x, y, vx, vy); if (q && this.blind) break; if (q) { pts.push([x, y]); [x, y] = q; pts.push([x, y, 1]); thru = null; } }
      const side = x < X0 + R ? 1 : x > X1 - R ? -1 : 0; if (side) { x = side > 0 ? X0 + R : X1 - R; vx = side * Math.abs(vx) * (g.heavy ? .7 : 1); }
      if (y > F - R && laps > 0) { laps--; y = F - R; if (turn()) return { pts, hit, on }; y = -R - 1; vy = Math.max(.12, Math.abs(vy)); pts.push([x, y, 1]); thru = null; continue; } if (y > F - R) { y = F - R; if (g.heavy) { on.push([x, y]); return { pts: [...pts, [x, y]], hit, on, rest: true }; } vy = -Math.abs(vy); } if (!g.heavy) { if (y < RIG.y - 4 && vy < 0) break; if (side || y === F - R) { if (Math.abs(vy) < .06) vy = vy < 0 ? -.12 : .12; if (turn()) return { pts, hit, on }; } } else if (side) pts.push([x, y]);
      if (thru && ![...thru].some(k => this.over(x, y, R, k))) thru = null; const h = this.touch(x, y, R, thru); if (!h) continue; const d = vx * h.nx + vy * h.ny;
      if (g.heavy ? d >= 0 : d > .02 && h.o < R) { x += h.nx * h.o; y += h.ny * h.o; continue; } hit ||= h.r || h.boss; if (h.r?.kind === 'tar') { x += h.nx * h.o; y += h.ny * h.o; pts.push([x, y]); on.push([x, y]); return { pts, hit, on, rest: g.heavy }; } if (pierce > 0 && h.r) { pierce--; thru = (thru || new Set()).add(h.r); continue; }
      x += h.nx * h.o; y += h.ny * h.o; if (turn()) return { pts, hit, on }; if (g.heavy) { [vx, vy, sp] = this.recoil(vx, vy, sp, h.nx, h.ny, h.ny < -.3 && springs-- > 0); if (sp < 75) return { pts: [...pts, [x, y]], hit, on, rest: true }; continue; } if (d < 0) { vx -= 2 * d * h.nx; vy -= 2 * d * h.ny; } if (Math.abs(vy) < .05) vy = vy < 0 ? -.08 : .08;
    }
    pts.push([x, y]); return { pts, hit, on };
  }
  // what a slug keeps of its speed when it lands on something that holds
  recoil(vx, vy, sp, nx, ny, spring) { const into = -(vx * nx + vy * ny) * sp, e = spring ? PT.spring : .3; let X = vx * sp, Y = vy * sp; if (into > 0) { X += nx * into * (1 + e); Y += ny * into * (1 + e); } X *= .93; sp = Math.hypot(X, Y) || 1; return [X / sp, Y / sp, sp]; }
  over(x, y, R, k) { for (const [c, r] of k.cells) if (this.touchCell(x, y, R, c, r, k)) return true; return false; }

  // ------------------------------------------------------------ time
  step(dt = DT) {
    if (this.blast !== undefined) { this.sweep(dt); return; }
    this.t += dt; for (const q of this.queue) q.t -= dt; if (this.queue.length) { const due = this.queue.filter(q => q.t <= 0); if (due.length) { this.queue = this.queue.filter(q => q.t > 0); for (const q of due) q.f(); } }
    if (this.loose) this.collapse();
    switch (this.state) {
      // an active ability is at work. Then it is still your turn, unless that was the end of a guardian
      case 'use': if (this.haul) { const k = clamp(this.t / this.lasts, 0, 1), e = k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2; this.rise = this.dist * (1 - e); if (k >= 1) { this.rise = 0; this.haul = false; this.hauled(); } break; }
        for (const b of this.shots) this.move(b, dt); this.shots = this.shots.filter(b => !b.gone); if (this.queue.length || this.loose || this.shots.length || this.t < .1) break;
        this.state = 'aim'; this.t = 0; if (this.boss && this.boss.hp <= 0) { this.left = 0; this.pass(); break; } this.poles = this.poles.filter(r => this.rocks.has(r.id)); if (this.mark && !this.rocks.has(this.mark)) this.mark = null; this.emit('used'); break;
      case 'fly': while (this.mag.length && this.mag[0].t <= this.t) this.shoot(this.mag.shift()); if (this.ray) this.scorch(dt); for (const b of this.shots) { const x = b.x, y = b.y; this.move(b, dt); if (b.gun && !b.stuck) { b.fly = (b.fly || 0) + Math.min(24, Math.hypot(b.x - x, b.y - y)); if (this.s.trail) this.scald(b.x, b.y); } } this.shots = this.shots.filter(b => !b.gone); if (this.ray || this.mag.length || this.queue.length || this.loose) break;
        if (this.shots.length) { if (this.gun.lodge && this.shots.every(b => b.stuck || b.shard) && this.shots.some(b => b.stuck)) { this.hold += dt; if (this.hold > .18) this.recall(); } break; }
        if (--this.left > 0 && this.hull > 0 && !(this.boss && this.boss.hp <= 0) && (this.boss || [...this.rocks.values()].some(r => this.seen(r)))) { this.state = 'aim'; this.t = 0; this.emit('again'); break; } this.left = 0; this.state = 'settle'; this.t = 0; this.settled = 0; break;
      case 'settle': if (!this.settled && this.t > .1) { this.settled = 1; this.t = 0; this.settle(); } else if (this.settled && !this.queue.length && !this.loose && !this.shots.length && this.t > (this.wait || .12)) { this.state = 'act'; this.t = 0; this.wait = this.boss && this.boss.hp <= 0 ? 0 : this.act(); } for (const b of this.shots) this.move(b, dt); this.shots = this.shots.filter(b => !b.gone); break;
      case 'act': if (this.t >= this.wait && !this.queue.length && !this.loose && !this.shots.length) this.lift(); for (const b of this.shots) this.move(b, dt); this.shots = this.shots.filter(b => !b.gone); break;
      case 'rise': { const k = clamp(this.t / this.lasts, 0, 1), e = k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2; this.rise = this.dist * (1 - e); if (k >= 1) { this.rise = 0; this.state = 'land'; this.land(); } break; }
      case 'land': for (const b of this.shots) this.move(b, dt); this.shots = this.shots.filter(b => !b.gone); if (!this.queue.length && !this.loose && !this.shots.length) this.landed(); break;
    }
  }
  leapt(b) { const q = this.warp(b, b.x, b.y, b.vx, b.vy); if (!q) return; this.emit('warp', { x: b.x, y: b.y, x1: q[0], y1: q[1], g: q[2] }); b.x = q[0]; b.y = q[1]; b.hop = (b.hop || 0) + 1; b.thru = null; b.seek = null; }
  grab(b) { this.gather((x, y) => Math.hypot(x - b.x, y - b.y) < b.r + this.s.grab); }
  gather(near) { for (const q of this.items) { const x = X0 + (q.c + .5) * CELL, y = this.y(q.r) + CELL / 2; if (q.got || !near(x, y)) continue; q.got = true; this.emit('item', { kind: q.kind, x, y }); if (this.s.gold) this.queue.push({ t: .1, f: () => this.strikes(x, y) }); this.items = this.items.filter(z => z !== q); } }
  // Prospector: a gem breaks what is nearest to where it lay. With no rock about, a guardian takes the blow
  strikes(x, y) { const l = [...this.rocks.values()].filter(r => this.seen(r)).map(r => { const [a, b] = this.closest(r, x, y); return [r, Math.hypot(a - x, b - y)]; }).sort((a, b) => a[1] - b[1]).slice(0, this.s.gold).map(q => q[0]); this.proc('gold'); this.emit('gold', { x, y, to: l.map(r => this.mid(r)) }); for (const r of l) { this.credit('gold', r.hp); this.smash(r, 'gold'); } if (l.length < this.s.gold && this.boss?.hp > 0) this.hurtBossBy(this.flat() * 8 * (this.s.gold - l.length), ...heart(this.boss), 'gold'); }
  // the light gathers what it shines on
  glean(P) { if (this.items.length) this.gather((x, y) => { for (let i = 1; i < P.length; i++) { if (P[i][2]) continue; const [a, b] = P[i - 1], X = P[i][0] - a, Y = P[i][1] - b, u = clamp(((x - a) * X + (y - b) * Y) / (X * X + Y * Y || 1), 0, 1); if (Math.hypot(a + X * u - x, b + Y * u - y) < this.s.grab - 1) return true; } return false; }); }
  home(b) {
    b.gone = true; if (b.gun) this.emit('home', { x: b.x });
  }
  // Trapdoor: through the floor, and in again at the top
  lap(b) { b.laps++; b.dmg += b.base * (this.s.m.back || 0); this.emit('lap', { x: b.x, y: ROWS * CELL }); b.y = -b.r - 1; b.vy = Math.max(.12, Math.abs(b.vy)); b.age = Math.min(b.age, 1); b.thru = null; this.emit('back', { x: b.x, y: 0 }); }
  // what flies through a guardian hurts every part of it once
  rake(b, mul) { if (this.boss && this.boss.hp > 0) for (const q of this.body) { const id = q.part + (q.i ?? q.q ?? '') + (q.j ?? ''); if (q.mul && !b.met.has(id) && touchShape(q, b.x, b.y, 3)) { b.met.add(id); this.hurtBossBy(b.dmg * mul, b.x, b.y, 'shot', false, q, 'gun'); if (b.gone || !this.boss || this.boss.hp <= 0) return; } } }
  move(b, dt) {
    if (b.gone) return; const s = this.s, g = this.gun, F = ROWS * CELL; b.age += dt; if (b.stuck) { b.st += dt; if (this.held(b)) { if (b.to - b.d > .05) { b.d += (b.to - b.d) * Math.min(1, dt * 34); this.along(b); } return; } b.stuck = false; b.in = b.thru = null; this.hold = 0; } if (b.ret) { this.pull(b, dt); return; } if (b.path) { this.thread(b, dt); return; } if (g.heavy && b.gun && !b.drill) { this.drop1(b, dt); return; } let vx = b.vx, vy = b.vy; const tired = g.gain ? 5 : 3.2;
    if (b.age > tired && !b.shard && !b.drill) vy -= (b.age - tired) * .34 * dt;                                                          // homesick: nothing bounces for ever
    if (b.gun && !b.drill) { const W = this.pulls(); if (W.length) [vx, vy] = bend(W, b.x, b.y, vx, vy, b.sp * dt); }
    const n = Math.hypot(vx, vy) || 1; vx /= n; vy /= n; const dist = b.sp * dt; b.dist = (b.dist || 0) + dist; const parts = Math.ceil(dist / Math.min(6, Math.max(3, b.r))); b.vx = vx; b.vy = vy;
    for (let i = 0; i < parts && !b.gone; i++) {
      b.x += b.vx * dist / parts; b.y += b.vy * dist / parts; if (this.gates.length) this.leapt(b);
      if (b.age > (g.gain ? 12 : 9) && !b.drill) { b.gone = b.reel = true; this.emit('home', { x: b.x }); break; }
      const R = b.drill ? 4 : b.r; let wall = false, side = false; if (b.x < X0 + R) { b.x = X0 + R; b.vx = Math.abs(b.vx); wall = side = true; } else if (b.x > X1 - R) { b.x = X1 - R; b.vx = -Math.abs(b.vx); wall = side = true; }
      if (b.y > F - R) { if (b.drill) { b.gone = true; break; } b.y = F - R; const lap = b.gun && b.laps < s.back; b.vy = -Math.abs(b.vy); wall = true; if (lap) { this.lap(b); continue; } } if (b.y < RIG.y - 4 && b.vy < 0) { this.home(b); break; }
      if (wall) { if (side && b.gun) b.sides = 1; if (s.m.rubber && b.gun) this.stretch(b); if (Math.abs(b.vy) < .06) { b.vy = b.vy < 0 ? -.12 : .12; } if (s.m.bank && side && b.gun) b.bank = Math.min(PT.bank * s.m.bank, b.bank + s.m.bank); this.emit('wall', { x: b.x, y: b.y, b }); if (this.worn(b)) break; }
      this.grab(b);
      if (b.drill) { this.bore(b); continue; }
      if (b.thru && ![...b.thru].some(k => this.rocks.has(k.id) && this.over(b.x, b.y, b.r, k))) b.thru = null;    // what it went through stays open to it until it is out again, or it would rattle about inside
      const h = this.touch(b.x, b.y, b.r, b.thru); if (h) this.strike(b, h);
    }
  }
  // needles: along the line that was drawn, whatever pulls or pushes, until something solid stops them: rock, a guardian, a wall or the floor.
  // If what a needle hit broke, or breaks while it is stuck in there, it flies on. The tip is what counts, so where the line crosses rock, the needle hits it. It is looked at at the same points as in `lanes`, so the aim is right about it
  thread(b, dt) {
    for (let left = b.sp * dt; left > 1e-6 && !b.stuck && !b.gone;) { const go = Math.min(left, STEP * (Math.floor(b.d / STEP + 1e-6) + 1) - b.d); left -= go; b.d = Math.min(b.d + go, (b.path.length - 1) * STEP); this.along(b); this.grab(b); if (Math.abs(b.d / STEP - Math.round(b.d / STEP)) > 1e-6) continue; if (b.d >= (b.path.length - 1) * STEP) { this.lodge(b, null, true); return; } if (b.thru && ![...b.thru].some(k => this.rocks.has(k.id) && this.over(b.x, b.y, TIP, k))) b.thru = null; const h = this.touch(b.x, b.y, TIP, b.thru); if (h) this.strike(b, h); }
  }
  // where on its line it is
  along(b) { const f = b.d / STEP, i = Math.min(b.path.length - 1, Math.floor(f)), P = b.path[i], Q = b.path[Math.min(b.path.length - 1, i + 1)][4] ? P : b.path[Math.min(b.path.length - 1, i + 1)], k = f - i, X = P[2] + (Q[2] - P[2]) * k, Y = P[3] + (Q[3] - P[3]) * k, m = Math.hypot(X, Y) || 1; b.x = P[0] + (Q[0] - P[0]) * k; b.y = P[1] + (Q[1] - P[1]) * k; b.vx = X / m; b.vy = Y / m; }
  held(b) { return b.wall || (b.in !== null ? this.rocks.has(b.in) : !!this.boss && this.boss.hp > 0 && this.body.some(q => touchShape(q, b.x, b.y, b.r + 5))); }
  lodge(b, k, wall = false, sink = true) { if (k && !this.rocks.has(k.id)) return; b.stuck = true; b.st = 0; b.wall = wall; b.in = k ? k.id : null; b.to = b.d; if (!this.held(b)) { b.stuck = false; return; } if (k && sink) for (let i = 1; i < 4; i++) { const P = b.path[Math.floor(b.d / STEP) + i]; if (!P || this.at(Math.floor((P[0] - X0) / CELL), Math.floor((P[1] - this.rise) / CELL) + this.top) !== k || !this.over(P[0], P[1], 1, k)) break; b.to = Math.floor(b.d / STEP + i) * STEP; } this.emit('lodge', { x: b.x, y: b.y, b }); }
  // then all are pulled at once, and all are home at once: straight to the gun, whatever way they went out, and through everything
  recall() {
    const l = this.shots.filter(b => b.stuck), m = this.s.m, p = this.bite(); this.hold = 0; const N = this.into; if (m.pins) for (const b of l) b.pins = N; if ([...N.values()].some(q => q >= 4)) this.feat('pins'); this.emit('recall', { n: l.length }); if (m.wire) for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], d = Math.hypot(b.x - a.x, b.y - a.y), hit = new Set(); if (d < 8) continue; for (let q = 0; q <= d; q += 9) { const r = this.at(Math.floor((a.x + (b.x - a.x) * q / d - X0) / CELL), Math.floor((a.y + (b.y - a.y) * q / d) / CELL) + this.top); if (r) hit.add(r); } this.emit('wire', { x: a.x, y: a.y, x1: b.x, y1: b.y }); for (const r of hit) this.hurt(r, p * m.wire, { how: 'wire' }); if (this.boss && this.boss.hp > 0) { const X = (a.x + b.x) / 2, Y = (a.y + b.y) / 2; if (nearest(this.body, X, Y)[1] < 8) this.hurtBossBy(p * m.wire, X, Y, 'wire'); } }
    if (m.fuse) for (const b of l) this.burst(b.x, b.y, 54, b.dmg * m.fuse, 'fuse'); const far = b => Math.hypot(b.x - RIG.x, b.y - RIG.y) || 1, T = .2 + Math.max(...l.map(far)) / 1500; for (const b of l) { b.stuck = false; b.ret = true; b.met = new Set(); b.out = b.d; b.ax = b.x; b.ay = b.y; b.ox = b.vx; b.oy = b.vy; b.d = b.from = far(b); b.vx = (RIG.x - b.x) / b.from; b.vy = (RIG.y - b.y) / b.from; b.u = 0; b.T = T; }
  }
  // how much harder a needle hits on its way out of this rock
  out(b, id) { const m = this.s.m; return this.s.pull * (1 + (m.pins || 0) * (b.pins?.get(id) || 0)); }
  pull(b, dt) {
    b.u = Math.min(1, b.u + dt / b.T); const to = b.from * (1 - b.u ** 1.6), n = Math.max(1, Math.ceil((b.d - to) / 6)), dd = (b.d - to) / n; for (let i = 0; i < n; i++) { b.d = Math.max(0, b.d - dd); { const k = b.d / b.from; b.x = RIG.x + (b.ax - RIG.x) * k; b.y = RIG.y + (b.ay - RIG.y) * k; } if (b.u >= 1 && i === n - 1) { b.gone = true; this.emit('home', { x: b.x }); return; }
      const k = this.at(Math.floor((b.x - X0) / CELL), Math.floor((b.y - this.rise) / CELL) + this.top); if (k && !b.met.has(k) && this.touchCell(b.x, b.y, b.r, Math.floor((b.x - X0) / CELL), Math.floor((b.y - this.rise) / CELL) + this.top, k)) { b.met.add(k); this.land1(b, k, b.x, b.y, -b.vx, -b.vy, this.out(b, k.id)); }
      this.rake(b, this.out(b)); if (b.gone) return; }
  }
  // a slug: it has weight. Speed is what hurts, and it keeps little of it
  drop1(b, dt) {
    const g = this.gun, s = this.s, F = ROWS * CELL; let vx = b.vx * b.sp, vy = b.vy * b.sp + g.fall * dt; for (const q of this.pulls()) { const dx = q.x - b.x, dy = q.y - b.y, d = Math.hypot(dx, dy) || 1; if (d < q.far) { vx += (dx / d * q.k - dy / d * (q.w || 0)) * 900 * dt; vy += (dy / d * q.k + dx / d * (q.w || 0)) * 900 * dt; } } b.sp = Math.min(1500, Math.hypot(vx, vy)) || 1; b.vx = vx / b.sp; b.vy = vy / b.sp; const dist = b.sp * dt, n = Math.ceil(dist / 6);
    for (let i = 0; i < n && !b.gone; i++) {
      b.x += b.vx * dist / n; b.y += b.vy * dist / n; if (this.gates.length) this.leapt(b); if (b.x < X0 + b.r || b.x > X1 - b.r) { b.x = clamp(b.x, X0 + b.r, X1 - b.r); b.vx = b.x < 180 ? Math.abs(b.vx) * .7 : -Math.abs(b.vx) * .7; this.emit('wall', { x: b.x, y: b.y, b }); } if (b.y > F - b.r) { this.rest(b, true); return; }
      this.grab(b);
      if (b.thru && ![...b.thru].some(k => this.rocks.has(k.id) && this.over(b.x, b.y, b.r, k))) b.thru = null; const h = this.touch(b.x, b.y, b.r, b.thru); if (!h) continue; const into = -(b.vx * h.nx + b.vy * h.ny) * b.sp; b.x += h.nx * h.o; b.y += h.ny * h.o; if (into <= 0) continue; const F0 = clamp(.4 + into / 1000, .5, 1.7), F1 = .5 + (F0 - .5) * s.fall; let dead = false;
      if (into > 110) { this.thump(b, h, F1); dead = h.r ? !this.rocks.has(h.r.id) : false; if (b.gone) return; } if (dead) { if (!s.m.crush) b.sp *= .84; else this.gorge(b); continue; }
      [b.vx, b.vy, b.sp] = this.recoil(b.vx, b.vy, b.sp, h.nx, h.ny, h.ny < -.3 && b.springs-- > 0); if (this.worn(b)) return; if (b.sp < 75 || b.age > 6) { this.rest(b); return; }
    }
  }
  gorge(b) { b.dmg += b.base * this.s.m.crush; b.r = Math.min(24, b.r + 1.2); }
  thump(b, h, F) {
    const x = b.x - h.nx * b.r, y = b.y - h.ny * b.r, first = !b.cleft && b.src === 'gun'; b.cleft = true; if (h.boss) { b.hits++; this.hits++; this.tally.hits++; if (h.s.mul) this.hurtBossBy(b.dmg * F, x, y, 'shot', false, h.s, b.src); else this.emit('clang', { x, y }); } else this.land1(b, h.r, x, y, h.nx, h.ny, F); if (b.gone) return;
    if (F > .72) this.wave(x, y, SHOCK * this.s.ring, b.dmg * F * .35 * this.s.shock, F, h.r);
    if (first && b.split) { this.proc('split'); const k = this.s.cluster ? 2 : 1; for (let i = 0; i < k; i++) this.shots.push({ ...b, vx: (i ? -1 : 1) * (b.vx < 0 ? -1 : 1) * .75, vy: -.65, sp: 330, dmg: b.dmg * (this.s.cluster ? .8 : b.split), split: 0, hits: 1, src: 'split', r: b.r * .85 }); if (this.s.cluster) this.burst(x, y, 56, this.power() * 4, 'blast'); }
  }
  // a shockwave: everything in reach but the rock that was struck. With an Aftershock it comes again at the end of the turn
  wave(x, y, R, d, F, not) { if (this.s.m.after) this.shocks.push({ x, y, R, d: d * this.s.m.after, F, not: not?.id }); this.strikeAll({ x, y, R, d, F, not: not?.id }); }
  strikeAll(q, after) { this.emit('thump', { ...q, after }); let n = 0; for (const r of [...this.rocks.values()]) { if (r.id === q.not || !this.seen(r)) continue; const [a, c] = this.closest(r, q.x, q.y); if (Math.hypot(a - q.x, c - q.y) < q.R) { n++; this.hurt(r, q.d, { how: 'shock' }); } } if (this.boss && this.boss.hp > 0) { const [p, e] = nearest(this.body, q.x, q.y); if (e < q.R) this.hurtBossBy(q.d, q.x, q.y, 'shock', false, p); } if (n >= 5 && !after) this.feat('after'); }
  closest(r, x, y) { let D = 1e9, o = [x, y]; for (const [c, q] of r.cells) { const l = X0 + c * CELL, t = this.y(q), a = clamp(x, l, l + CELL), b = clamp(y, t, t + CELL), d = Math.hypot(a - x, b - y); if (d < D) { D = d; o = [a, b]; } } return o; }
  rest(b, floor) { b.gone = true; this.emit('rest', { x: b.x, y: b.y, floor, b }); }
  worn(b) { if (b.wear && --b.wear <= 0) { b.gone = true; this.emit('spent', { x: b.x, y: b.y, b }); return true; } return false; }
  bore(b) {
    const hit = new Set(), w = b.r; for (let x = b.x - w; x <= b.x + w; x += Math.min(24, w)) { const c = Math.floor((x - X0) / CELL), r = Math.floor((b.y - this.rise) / CELL) + this.top, k = this.at(c, r); if (k && !b.met.has(k)) hit.add(k); } for (const k of hit) { b.met.add(k); this.hurt(k, k.max * b.share, { x: b.x, y: b.y, nx: -b.vx, ny: -b.vy, how: 'drill' }); }
    if (this.boss?.hp > 0 && !b.met.has('foe')) for (const q of this.body) if (touchShape(q, b.x, b.y, 16)) { b.met.add('foe'); this.costs('drill', b.x, b.y, q); break; }
  }
  // the comet: every hit makes the next one harder. k is how much of a comet it is
  stoke(b, n = 1) { const g = this.gun; if (!g.gain || !b.gun) return; n = Math.min(n, HOTTEST - b.heat); if (n > 0) { b.dmg += this.bite() * this.s.gain * n * b.k; b.heat += n; } this.q.hot = Math.max(this.q.hot || 0, b.heat); }
  // one shot does its damage to one rock. Every gun but the light comes through here
  land1(b, k, x, y, nx, ny, mul = 1) {
    const s = this.s, m = s.m, g = this.gun; if (b.gun) this.touched.add(k.id); if (g.lodge && b.gun && !b.ret) this.into.set(k.id, (this.into.get(k.id) || 0) + 1); mul *= this.force(b); b.hits++; this.hits++; this.tally.hits++; if (g.lodge && b.gun && k.deep) this.feat('core'); const joined = m.sledge && k.deep && b.gun ? this.clump(k).filter(q => q !== k && this.seen(q)) : []; let dmg = b.dmg * (1 + b.bank) * mul, crit = !b.shard && s.facet && this.luck.next() < s.facet; const src = b.shard ? 'shard' : b.src || 'gun';
    if (crit) { this.credit('facet', dmg * 2); this.proc('facet'); dmg *= 3; } if (b.bank > 0) this.credit('bank', b.dmg * b.bank); this.heat1(b); if (m.core && k.deep && b.gun && !b.keen) { b.keen = true; b.dmg *= 1 + m.core; b.base *= 1 + m.core; }
    if (joined.length) this.emit('ring', { x, y, r: k }); if (k.kind === 'slab' && ny < -.6 && !b.giant && !b.ret) { this.emit('clang', { x, y, r: k }); this.hurt(k, dmg * (g.heavy ? .4 : .15), { x, y, nx, ny, how: 'clang', src }); } else { if (s.acid || b.acid) k.soak = 1; if (s.frost) k.ice = 1; const o = { vx: b.vx, vy: b.vy }; this.hurt(k, dmg, { x, y, nx, ny, ...o, crit, how: b.shard ? 'shard' : 'shot', src }); if (crit && s.diamond) this.chips(x + nx * 5, y + ny * 5, 1); } for (const q of joined) this.hurt(q, dmg * m.sledge, { how: 'shock' }); if (!b.shard) { this.charge(b.ghost ? g.w * s.ghost : g.w, x, y, k); if (s.volt && b.gun) this.spark(b, x, y, k, g.w); } if (g === GUNS.shot && b.gun && b.sides && !this.rocks.has(k.id)) this.feat('bank'); if (k.kind === 'tar' && !b.shard && !b.gone) { b.gone = true; this.emit('sunk', { x, y, b, r: k }); } return !this.rocks.has(k.id);
  }
  // what a shot's own state adds to one blow: that it is its first, and how far it has come
  force(b) { const s = this.s; return (b.gun ? this.homing(b.vy) : 1) * (b.gun && !b.hits && !b.ret ? s.first : 1) * (this.gun.reach && b.gun ? s.far * 1.65 + (1 - s.far) * clamp(1.65 - b.dist / 270, .3, 1.65) : 1); }
  // Ricochet: on the way back up to you
  homing(vy) { return this.s.ricochet && vy < 0 ? 1 + this.s.ricochet : 1; }
  // what a blow does to the shot itself: it gets hotter, or stronger, or weaker for having gone through
  heat1(b) { const s = this.s, m = s.m; this.stoke(b); if (!b.gun) return; if (m.burn && b.hits >= m.burn && !b.torch) { b.torch = true; b.pierce = 1e9; } if (s.warmup) b.dmg += b.base * s.warmup; if (m.rubber) this.stretch(b); }
  // Rubber: stronger for everything it has touched
  stretch(b) { b.taut = (b.taut || 0) + 1; b.dmg += b.base * this.s.m.rubber; }
  strike(b, h) {
    const s = this.s, g = this.gun, dot = b.vx * h.nx + b.vy * h.ny, first = b.hits === 0; if (dot > .02 && h.o < b.r && !b.path) { b.x += h.nx * h.o; b.y += h.ny * h.o; return; }
    const x = b.x - h.nx * b.r, y = b.y - h.ny * b.r, k = h.r; let through = false;
    if (h.boss) { let dmg = b.dmg * (1 + b.bank) * this.force(b); b.hits++; this.hits++; this.tally.hits++; let crit = !b.shard && s.facet && this.luck.next() < s.facet; if (crit) { this.credit('facet', dmg * 2); this.proc('facet'); dmg *= 3; } if (b.bank > 0) this.credit('bank', b.dmg * b.bank); this.heat1(b); if (!h.s.mul) this.emit('clang', { x, y }); else this.hurtBossBy(dmg, x, y, b.shard ? 'shard' : 'shot', crit, h.s, b.shard ? 'shard' : b.src || 'gun'); if (!b.shard) { this.charge(b.ghost ? g.w * s.ghost : g.w, x, y, null); if (s.volt && b.gun) this.spark(b, x, y, null, g.w); } if (g.lodge && b.gun) { this.lodge(b); return; } }
    else { const dead = this.land1(b, k, x, y, h.nx, h.ny); if (b.gone) return; through = b.pierce > 0 || dead && b.gun && b.giant; if (through && !dead) b.thru = new Set(b.thru || []).add(k); if (b.pierce > 0) b.pierce--; if (!through && g.lodge && b.gun) { this.lodge(b, k, false, !(k.kind === 'slab' && h.ny < -.6)); return; } }
    if (!b.shard && first && b.split) this.cleave(b, x, y, k, through ? null : h);
    if (!through) { b.x += h.nx * h.o; b.y += h.ny * h.o; const d = b.vx * h.nx + b.vy * h.ny; if (d < 0) { b.vx -= 2 * d * h.nx; b.vy -= 2 * d * h.ny; } if (Math.abs(b.vy) < .05) b.vy = b.vy < 0 ? -.08 : .08; }
    if (b.shard) b.gone = true; else this.worn(b);
  }
  // the other half comes off the rock to one side of the first, unless the first went through
  cleave(b, x, y, k, h) { const s = this.s, d = h ? Math.min(0, b.vx * h.nx + b.vy * h.ny) * 2 : 0, A = Math.atan2(b.vy - d * (h?.ny || 0), b.vx - d * (h?.nx || 0)), off = a => h ? Math.cos(a) * h.nx + Math.sin(a) * h.ny : 1; this.proc('split'); if (this.shots.length < 130) for (let i = 0; i < (s.cluster ? 2 : 1); i++) { const o = (i ? -1 : 1) * this.luck.range(.35, .8), a = off(A + o) > .1 ? A + o : A - o / 2; this.shots.push({ ...b, vx: Math.cos(a), vy: Math.sin(a), dmg: b.dmg * (s.cluster ? .8 : b.split), base: b.base * (s.cluster ? .8 : b.split), k: b.k * (s.cluster ? .8 : b.split), split: 0, thru: h ? null : b.thru, giant: false, r: this.gun.r * s.size * .85, hits: 1, src: 'split' }); } if (s.cluster) this.burst(x, y, 56, this.power() * (this.gun.w > 2 ? 4 : 1.6), 'blast'); }
  // Burning trail: the squares of air a shot passed through. They burn out at the end of the turn, or with Wildfire after FIRE turns
  scald(x, y) { const c = Math.floor((x - X0) / CELL), r = Math.floor((y - this.rise) / CELL) + this.top; if (c < 0 || c >= COLS || r < this.top || r >= this.top + ROWS || this.at(c, r)) return; const k = key(c, r), q = this.way.get(k); if (q) { q[2] = this.s.wild ? FIRE : 1; return; } const l = [c, r, this.s.wild ? FIRE : 1]; this.way.set(k, l); this.emit('lay', { c, r }); }
  lay(P) { for (let i = 1; i < P.length; i++) { if (P[i][2]) continue; const [a, b] = P[i - 1], X = P[i][0] - a, Y = P[i][1] - b, n = Math.max(1, Math.ceil(Math.hypot(X, Y) / 16)); for (let j = 0; j <= n; j++) this.scald(a + X * j / n, b + Y * j / n); } }
  // Static: what flew far carries lightning to the nearest rock, or to a guardian if that is nearer
  spark(b, x, y, k, w) { const L = b.fly || 0; b.fly = 0; if (L < NEAR) return; this.zap(x, y, k, this.s.volt * w * (b.ghost ? this.s.ghost : 1) * Math.min(1, L / FARTHEST)); }
  zap(x, y, k, d) {
    d *= this.power(); const n = this.s.thunder ? 3 : 1, l = [...this.rocks.values()].filter(r => r !== k && this.seen(r) && !r.stay).map(r => { const [a, b] = this.closest(r, x, y); return [r, Math.hypot(a - x, b - y)]; }), B = this.boss?.hp > 0 ? this.boss : null; if (B) l.push([B, k ? nearest(this.body, x, y)[1] : 1e6]); l.sort((a, b) => a[1] - b[1]); l.length = Math.min(l.length, n); if (!l.length) return; const at = l.map(q => q[0] === B ? k ? [nearest(this.body, x, y)[0].x, nearest(this.body, x, y)[0].y] : heart(B) : this.mid(q[0])).map((p, i) => Number.isFinite(p[0] + p[1]) ? p : heart(B)); this.proc('volt'); this.emit('zap', { x, y, to: at });
    l.forEach(([q], i) => q === B ? this.hurtBossBy(d, ...at[i], 'volt') : this.hurt(q, d, { how: 'volt' }));
  }
  chips(x, y, n) { if (this.shots.length < 130) for (let i = 0; i < n; i++) { const a = this.luck.next() * TAU; this.shots.push({ x, y, vx: Math.cos(a), vy: Math.sin(a), r: 3.2, dmg: this.flat() * 2.5, sp: 520, age: 0, shard: true, wear: 1, hits: 0, bank: 0, pierce: 0, thru: null }); } }
  // "every so many hits": a heavy hit counts for more
  charge(n, x, y, k) { const s = this.s, q = this.q, p = this.power(); if (s.blast) { q.blast += n; while (q.blast >= s.blast) { q.blast -= s.blast; this.burst(x, y, 64, p * 2.4, 'blast'); } } if (s.arc) { q.arc += n; while (q.arc >= s.arc) { q.arc -= s.arc; this.leap(x, y, k, s.storm ? 6 : 3); } } }
  leap(x, y, k, n) { const p = this.power() * this.s.arcs, l = [...this.rocks.values()].filter(r => r !== k && this.seen(r)).map(r => [r, ...this.mid(r)]).sort((a, b) => Math.hypot(a[1] - x, a[2] - y) - Math.hypot(b[1] - x, b[2] - y)).slice(0, n); if (l.length) this.emit('arc', { x, y, to: l.map(q => [q[1], q[2]]) }); for (const q of l) { if (this.s.storm) q[0].ice = 1; this.hurt(q[0], p, { how: 'arc' }); } if (this.boss && this.boss.hp > 0 && l.length < 3) { const [a, c] = heart(this.boss); this.emit('arc', { x, y, to: [[a, c]] }); this.hurtBossBy(p, a, c, 'arc'); } }

  // ------------------------------------------------------------ between shots
  settle() {
    const s = this.s, p = this.flat(), T = this.tally; this.wait = .12; this.emit('turn', T); { const g = this.gun, n = this.touched.size; if (g === GUNS.shot && T.broke >= 10) this.feat('back'); if (g.fan && n >= 8) this.feat('rubber'); if (g.light && n >= 8) this.feat('wide'); if (g.gain) { this.feat('ember', T.hits); if (T.broke >= 8) this.feat('twin'); } } const live = () => [...this.rocks.values()].filter(r => this.seen(r));
    if (s.echo) { const l = live().filter(r => r.tookAt === this.turn).sort((a, b) => b.took - a.took)[0], B = this.boss, m = B && B.hp > 0 && B.hitAt === this.turn ? B.hit : 0; if (l && l.took > m) { const [x, y] = this.mid(l); this.wait = .3; this.emit('echo', { x, y, r: l }); this.hurt(l, l.took * s.echo, { how: 'echo' }); } else if (m) { const [x, y] = heart(B); this.wait = .3; this.emit('echo', { x, y }); this.hurtBossBy(m * s.echo, x, y, 'echo'); } }
    if (s.acid) { const wet = live().filter(r => r.soak); if (wet.length) { this.emit('acid', { n: wet.length }); this.wait = .3; const more = new Set(wet); if (s.vitriol) for (const r of wet) for (const [c, y] of r.cells) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = this.at(c + a, y + b); if (q) more.add(q); } for (const r of more) { r.soak = 1; this.hurt(r, p * s.acid, { how: 'acid' }); } } if (this.boss && this.boss.hp > 0 && (this.boss.soak ||= this.boss.touch === this.turn)) this.hurtBossBy(p * s.acid * .7, ...heart(this.boss), 'acid'); }
    if (this.shocks.length) { const l = this.shocks; this.shocks = []; l.forEach((q, i) => this.queue.push({ t: .1 + i * .13, f: () => this.strikeAll(q, 1) })); this.wait = .35 + l.length * .13; }
    if (s.cinder && this.fires.length) { const lit = this.fires, burnt = new Map(), at = []; let boss = 0; for (const q of lit) { const by = new Set(); let b = false; for (const [c, y] of q.cells) for (const [i, j] of SIDES) { const r = this.at(c + i, y + j); if (r && this.seen(r)) { by.add(r); at.push([c, y, i, j]); } else if (this.inBoss(c + i, y + j)) { b = true; at.push([c, y, i, j]); } } for (const r of by) burnt.set(r, (burnt.get(r) || 0) + 1); boss += b; q.t--; } if (burnt.size || boss) { this.wait = Math.max(this.wait, .3); this.emit('burnt', { l: [...burnt.keys()], at }); for (const [r, n] of burnt) this.hurt(r, p * s.cinder * n, { how: 'cinder' }); if (boss && this.boss?.hp > 0) this.hurtBossBy(p * s.cinder * boss, ...heart(this.boss), 'cinder'); } this.fires = this.fires.filter(q => q.t > 0); }
    if (this.way.size) {
      const on = new Map(), at = []; let foe = 0; for (const [k, q] of this.way) { const [c, y] = q; if (!this.at(c, y)) for (const [i, j] of SIDES) { const r = this.at(c + i, y + j); if (r && this.seen(r) && !r.stay) { on.set(r, (on.get(r) || 0) + 1); at.push([c, y, i, j]); } else if (this.inBoss(c + i, y + j)) { foe++; at.push([c, y, i, j]); } } if (--q[2] <= 0) this.way.delete(k); }
      if (s.trail && (on.size || foe)) { this.wait = Math.max(this.wait, .34); this.emit('scorched', { l: [...on.keys()], at }); if (s.steam) for (const r of on.keys()) if (r.ice) { const [x, y] = this.mid(r); this.queue.push({ t: .1, f: () => { this.emit('steam', { x, y }); this.burst(x, y, 66, p * s.trail, 'steam'); } }); } for (const [r, n] of on) this.hurt(r, p * s.trail * Math.min(FLAMES, n), { how: 'trail' }); if (foe && this.boss?.hp > 0) this.hurtBossBy(p * s.trail * Math.min(FLAMES, foe), ...heart(this.boss), 'trail'); }
    }
    if (s.geyser && this.turn % GUSH === 0) { this.queue.push({ t: .14, f: () => this.gush(p * s.geyser) }); this.wait = Math.max(this.wait, .55); }
    if (s.under && this.turn % s.under === 0) { this.queue.push({ t: .1, f: () => { const r = this.weakest(); if (!r) return; this.proc('under'); this.emit('under', { r }); r.shake = true; this.queue.push({ t: .24, f: () => this.fall(r) }); } }); this.wait = Math.max(this.wait, .4); }
    if (s.meteor && this.turn % SHOWER === 0) { this.queue.push({ t: .12, f: () => this.shower(p * s.meteor) }); this.wait = Math.max(this.wait, .95); }
    // pockets a Powder keg left last turn: whatever nobody hit goes off now
    { const l = live().filter(r => r.stay); l.forEach((r, i) => this.queue.push({ t: .12 + i * .07, f: () => this.smash(r, 'keg') })); if (l.length) this.wait = Math.max(this.wait, .4); }
    if (s.quake) { this.queue.push({ t: .12, f: () => { this.emit('quake'); for (const r of live()) this.hurt(r, p * s.quake, { how: 'quake' }); if (this.boss && this.boss.hp > 0) this.hurtBossBy(p * s.quake, ...heart(this.boss), 'quake'); } }); this.wait = Math.max(this.wait, .4); }
  }
  // Meteors: one each for the strongest there are. A guardian is always one of them, and takes those that find no rock
  shower(d) {
    const l = [...this.rocks.values()].filter(r => this.seen(r) && !r.stay).sort((a, b) => b.hp - a.hp || a.id - b.id), B = this.boss?.hp > 0 ? this.boss : null, to = []; if (B) to.push(B); for (const r of l) if (to.length < 3) to.push(r); while (B && to.length < 3) to.push(B); if (!to.length) return; this.proc('meteor');
    to.forEach((q, i) => { const at = q === B ? heart(B) : this.mid(q); this.queue.push({ t: i * .13, f: () => this.emit('meteor', { x: at[0], y: at[1] }) }); this.queue.push({ t: .34 + i * .13, f: () => { const [x, y] = q === B ? heart(B) : this.mid(q); this.emit('struck', { x, y }); if (q === B) { if (B.hp > 0 && this.boss === B) this.hurtBossBy(d, x, y, 'meteor'); } else this.hurt(q, d, { how: 'meteor', x, y }); } }); });
  }
  // Singularity: the nearest of the rock goes in
  pitfall(n, x, y) {
    const B = this.boss, { l, foe, part } = this.targets('hole', x, y); this.proc('hole'); this.emit('pit', { x, y, l: l.map(r => r.id) });
    this.queue.push({ t: .5, f: () => { for (const r of l) if (this.rocks.has(r.id)) { this.credit('hole', r.hp); this.smash(r, 'hole'); } if (foe && this.boss === B && B.hp > 0) this.costs('hole', x, y, part, Math.max(1, n - l.length)); } });
  }
  // the dark rock an Undercut brings down: also what the aim marks on the turn it is due
  weakest() { let w = null; for (const r of this.rocks.values()) if (r.deep && !r.shake && this.seen(r) && (!w || r.hp < w.hp || r.hp === w.hp && r.id < w.id)) w = r; return w; }
  // the column with the most rock in it, or with Upheaval three of them. A guardian counts for as much of it as it fills
  gush(d) {
    const N = []; for (let c = 0; c < COLS; c++) { let n = 0; for (let r = this.top; r < this.top + ROWS; r++) if (this.at(c, r) || this.inBoss(c, r)) n++; if (n) N.push([n, c]); } N.sort((a, b) => b[0] - a[0] || a[1] - b[1]); N.slice(0, this.s.upheaval ? 3 : 1).forEach(([, c], i) => i ? this.queue.push({ t: i * .12, f: () => this.spout(c, d) }) : this.spout(c, d));
  }
  spout(best, d) {
    const l = new Set(); let boss = false; for (let r = this.top; r < this.top + ROWS; r++) { const q = this.at(best, r); if (q) l.add(q); else if (this.inBoss(best, r)) boss = true; } const x = X0 + (best + .5) * CELL; this.emit('geyser', { x }); this.proc('geyser'); for (const r of l) this.hurt(r, d, { how: 'geyser' }); if (boss && this.boss?.hp > 0) this.hurtBossBy(d, x, heart(this.boss)[1], 'geyser');
  }
  // Hot seam: the column that glows until the next turn is over. One with rock or a guardian in it, and never the same twice running
  seam() { if (!this.s.hot) return; const l = []; for (let c = 0; c < COLS; c++) if (c !== this.col) for (let r = this.top; r < this.top + ROWS - 1; r++) if (this.at(c, r) || this.inBoss(c, r)) { l.push(c); break; } this.col = l.length ? this.luck.pick(l) : (this.col ?? this.luck.int(COLS)); }
  // is there something this ability does on the turn now being aimed? For the chips at the foot
  due(id) { const s = this.s, n = this.now(); return id === 'under' ? n % s.under === 0 : id === 'geyser' || id === 'upheaval' ? n % GUSH === 0 : id === 'eclipse' ? n % DARK === 0 : id === 'meteor' ? n % SHOWER === 0 : id === 'time' ? this.waits < s.time && !this.still() && this.nigh(1) : id === 'last' ? this.hull === 1 : id === 'nothing' || id === 'light' ? this.bare() > 0 : id === 'full' ? n - this.setAt > s.full : id === 'soon' ? !!this.boss && n - this.metAt <= s.soon : id === 'pace' || id === 'perpetual' ? this.mo > 0 : false; }
  // ------------------------------------------------------------ active abilities
  // Brace: the ground will not rise at the end of this turn. live says how many turns each still lasts, this one included
  still() { return !!(this.armed.brace || this.live.brace); }
  // how many turns until it can be used again. 0: ready
  wait4(id) { const q = this.s.acts[id]; return !q ? 1e9 : this.at0[id] === undefined ? 0 : Math.max(0, this.at0[id] + q.cd - this.now()); }
  ready4(id) { return !this.live[id] && this.wait4(id) === 0; }
  spend(id) { this.at0[id] = this.now(); this.credit(id, 0); this.proc(id); }
  // what it would hit from there: rocks, and whether the guardian is among it. The picture you see while you carry it, and what it then does, are this same list
  targets(id, x, y) {
    const live = [...this.rocks.values()].filter(r => this.seen(r)), B = this.boss?.hp > 0 ? this.boss : null, near = l => l.map(r => { const [a, b] = this.closest(r, x, y); return [r, Math.hypot(a - x, b - y)]; }), [part, d] = B && x !== undefined ? nearest(this.body, x, y) : [null, 1e9], c = clamp(Math.floor((x - X0) / CELL), 0, COLS - 1);
    if (id === 'dyn') return { l: near(live).filter(q => q[1] < DYNR).map(q => q[0]), foe: d < DYNR, part };
    if (id === 'hole') return { l: near(live.filter(r => !r.stay)).filter(q => q[1] < CELL * 2.2).sort((a, b) => a[1] - b[1]).slice(0, this.s.acts.hole.v).map(q => q[0]), foe: d < CELL * 2.2, part };
    if (id === 'drill') { let hit = null; if (B) for (let Y = -12, X = X0 + (c + .5) * CELL; Y < ROWS * CELL && !hit; Y += 4) hit = this.body.find(q => touchShape(q, X, Y, 16)) || null; return { l: live.filter(r => r.cells.some(q => q[0] === c)), foe: !!hit, part: hit, c }; }
    if (id === 'bolt') return { l: live.filter(r => !r.stay).sort((a, b) => b.hp - a.hp || a.id - b.id).slice(0, BOLTS), foe: !!B, part: B && nearest(this.body, ...heart(B))[0] };
    return { l: id === 'freeze' ? live : [], foe: false };
  }
  // Auto: what is worth using now, and where. Those that happen at once come first, and each is asked for again when the one before is done, so it sees what that has left; then those for the coming shot.
  // They go where there is most to hit: the fullest column, the thickest spot. All of them, on the turn they are ready.
  // wait: only what is worth it now, the rest is kept, as somebody would who plays by hand. That is how the bots play
  wish(wait = false) {
    const A = this.s.acts; if (this.state !== 'aim' || this.left) return null;
    const live = [...this.rocks.values()].filter(r => this.seen(r)), low = Math.min(9, ...live.map(r => Math.min(...r.cells.map(c => c[1])) - this.top)), B = this.boss?.hp > 0, can = id => this.ready4(id) && !this.armed[id];
    // how much there is to hit from there: big, dark and near the line count for more, and what is nearly broken for less
    const sum = (id, x, y) => { const T = this.targets(id, x, y), v = id === 'hole' ? 1 : A[id].v; let n = T.foe ? 5 : 0, far = 0; for (const r of T.l) { n += Math.sqrt(r.cells.length) * (r.deep ? 1.6 : 1) * (Math.min(...r.cells.map(c => c[1])) - this.top < 4 ? 1.4 : 1) * (.3 + .7 * Math.min(1, r.hp / (r.max * v))); if (id !== 'drill') { const [a, b] = this.mid(r); far += Math.hypot(a - x, b - y); } } return n - far * 4e-4; };
    for (const id in A) if (ACTS[id].how !== 'turn' && can(id)) {
      if (ACTS[id].how === 'now') { if (wait && !(id === 'winch' ? low <= 1 : id === 'freeze' ? live.length >= 9 : B || live.length >= BOLTS)) continue; return { id, x: (X0 + X1) / 2, y: ROWS * CELL / 2 }; }
      let at = null, best = !wait ? -1e9 : id === 'drill' ? 3 : 4; if (id === 'drill') { for (let c = 0; c < COLS; c++) { const x = X0 + (c + .5) * CELL, n = sum(id, x, 100); if (n >= best) { best = n; at = { id, x, y: 100 }; } } } else for (let x = X0 + CELL / 2; x < X1; x += CELL / 2) for (let y = CELL / 2; y < (ROWS - 1) * CELL; y += CELL / 2) { const n = sum(id, x, y); if (n >= best) { best = n; at = { id, x, y }; } }
      if (at) return at;
    }
    for (const id in A) if (ACTS[id].how === 'turn' && can(id) && (!wait || (id === 'brace' ? low <= 1 || B : id === 'guard' ? low <= 0 && !this.still() || B && this.hull <= 2 : B || live.length >= 6))) return { id }; return null;
  }
  // Those for the shot about to be fired only wait here, and can be taken back. The others happen now: x, y is where they were dropped. False if it cannot be
  use(id, x, y) {
    const q = this.s.acts[id], A = ACTS[id]; if (!q || this.state !== 'aim' || !this.ready4(id)) return false; if (A.how === 'turn') { if (this.armed[id]) delete this.armed[id]; else this.armed[id] = 1; this.emit('armed', { id, on: !!this.armed[id] }); return true; }
    this.spend(id); this.begin(); this.state = 'use'; this.t = 0; this.emit('use', { id, x, y }); const B = this.boss?.hp > 0 ? this.boss : null;
    if (id === 'dyn') this.queue.push({ t: .5, f: () => { this.emit('boom', { x, y, R: DYNR }); const T = this.targets(id, x, y); for (const r of T.l) this.hurt(r, r.max * q.v, { how: 'dyn' }); if (T.foe) this.costs('dyn', x, y, T.part); } });
    if (id === 'drill') this.shots.push({ x: X0 + (clamp(Math.floor((x - X0) / CELL), 0, COLS - 1) + .5) * CELL, y: -12, vx: 0, vy: 1, sp: 760, r: 10, share: q.v, dmg: 0, age: 0, drill: true, hits: 0, bank: 0, pierce: 0, met: new Set() });
    if (id === 'bolt') { const { l } = this.targets(id), to = B ? [B, ...l] : l; to.forEach((r, i) => this.queue.push({ t: .1 + i * .1, f: () => { if (r === B ? this.boss !== B || B.hp <= 0 : !this.rocks.has(r.id)) return; const [a, b] = r === B ? heart(B) : this.mid(r); this.emit('bolt', { x: a, y: b }); if (r === B) this.costs('bolt', a, b, nearest(this.body, a, b)[0]); else this.hurt(r, r.max * q.v, { how: 'bolt', x: a, y: b }); } })); }
    if (id === 'freeze') { const { l } = this.targets(id); for (const r of l) { r.ice = 1; r.cold = Math.max(r.cold || 0, q.v); } this.emit('frozen', { l: l.map(r => r.id) }); this.queue.push({ t: .45, f() {} }); }
    if (id === 'hole') this.queue.push({ t: .05, f: () => this.pitfall(q.v, x, y) });
    if (id === 'winch') { this.top -= HAUL; this.dist = -HAUL * CELL; this.rise = this.dist; this.lasts = .7; this.haul = true; }
    return true;
  }
  // a guardian loses a share of its full strength. Nothing it wears makes that more or less, as the words say
  costs(id, x, y, part, n = 1) { const B = this.boss; if (B?.hp > 0) this.hurtBossBy(B.max * FOE_AT(id, this.s.acts[id]) * n, x, y, id, false, part); }
  // the ground is down where it was: what ended up inside a guardian is crushed, and what comes with a new place is worked out again
  hauled() { if (this.boss?.hp > 0) this.clearBoss(); this.emit('hauled'); }
  // the ground's own turn, then it comes up
  lift() {
    this.fires = this.fires.filter(q => q.cells.some(([c, r]) => r > this.top && SIDES.some(([a, b]) => this.at(c + a, r + b) || this.inBoss(c + a, r + b))));          // with nothing left beside it a fire goes out
    const T = this.tally; if (this.s.pace) { const good = T.broke >= GOOD || this.boss && this.boss.hitAt === this.turn, was = this.mo; this.mo = good ? Math.min(PACES, this.mo + 1) : this.s.perpetual ? this.mo : 0; if (this.mo !== was) this.emit('pace', { n: this.mo }); }
    for (const [c, r, zone] of this.kegs) if (r > this.top + 1 && !this.busy(c, r) && !this.items.some(q => q.c === c && q.r === r)) { this.proc('keg'); this.emit('sprout', { r: this.add([[c, r]], { zone, kind: 'gas', stay: true, hp: 1 }) }); } this.kegs = [];
    if (this.boss && this.boss.hp <= 0 && this.hull > 0) { this.pass(); return; }
    const set = this.setAt === this.turn, held = !!this.live.brace;
    let n = held || set ? 0 : 1; if (held) this.emit('brake'); const rows = [...this.rocks.values()].map(r => Math.min(...r.cells.map(c => c[1]))), high = Math.min(...rows, 1e9), room = ROOM[Math.min(this.gen.zone, 6)];
    // held means held, as long as there is rock in reach to shoot at
    if (!this.boss && !((held || set) && high - this.top < ROWS - 2)) { while (n < 6 && high - (this.top + n) > room) n++; const g = this.arenaAt; if (g !== undefined && this.top + n >= g - 3) { n = Math.max(n, g - 3 - this.top); } }
    // Time dilation: rock that would be over the line now waits, so many times a layer
    if (n && this.s.time && this.waits < this.s.time && this.nigh(n)) { n = 0; this.waits++; this.proc('time'); this.emit('wait', { left: this.s.time - this.waits }); }
    this.go(n);
  }
  // would rock be over the line if the ground came up n rows
  nigh(n) { for (const r of this.rocks.values()) if (r.cells.some(c => c[1] < this.top + n)) return true; return false; }
  go(n, past) { this.top += n; this.dist = n * CELL; this.rise = this.dist; this.lasts = n ? .26 + n * .06 : .1; this.state = 'rise'; this.t = 0; this.ground(); this.emit('rise', { n, past }); }
  land() {
    // anything over the line breaks against you
    const over = [...this.rocks.values()].filter(r => r.cells.some(c => c[1] < this.top)); if (over.length) { this.ouch(1, 'rock'); for (const r of [...over, ...over.flatMap(q => q.line ? this.stream(q.line).filter(s => !over.includes(s)) : [])]) { r.hp = 0; this.smash(r, 'crush'); } }
    for (const r of this.rocks.values()) if (r.veil && r.cells.some(c => c[1] < this.top + 3)) { r.veil = false; this.emit('bare', { r }); }                // near enough for your lamp
    const z = this.gen, i = this.here(); if (z.boss && !this.boss && this.top >= this.arenaAt - 3 && ![...this.rocks.values()].some(r => r.cells.some(c => c[1] < this.arenaAt))) this.meet(); else if (z.boss && !this.boss && this.top >= this.arenaAt) this.meet();
    const B = this.boss; if (B && B.hp > 0) this.clearBoss(); if (B && B.hp > 0 && reached(B, this.body)) { if (this.s.time && this.waits < this.s.time) { this.waits++; this.proc('time'); this.emit('wait', { left: this.s.time - this.waits }); } else this.ouch(1, 'boss'); this.body = bodyOf(B); this.clearBoss(); }
    if (this.blast === undefined) this.landed();
  }
  // down, and yours again
  landed() {
    // whatever lost its hold on the way down falls first, and what that sets off lands: nothing moves while you aim
    if (this.loose) this.collapse(); if (this.hull > 0 && (this.queue.length || this.loose || this.shots.length)) { this.state = 'land'; return; }
    if (this.boss && this.boss.hp <= 0 && this.hull > 0) { this.pass(); return; }
    this.poles = [...this.rocks.values()].filter(r => r.kind === 'pole'); this.gates = this.gates.filter(q => Math.min(q.a[1], q.b[1]) >= this.top && !this.inBoss(...q.a) && !this.inBoss(...q.b)); this.seam(); this.hunt();
    { const q = this.diary(), low = Math.min(...[...this.rocks.values()].map(r => Math.min(...r.cells.map(c => c[1])) - this.top), 9); if (this.boss) q.b++; else { q.t++; if (low <= 1) q.close++; q.low += Math.min(low, 6); } }
    this.begun = false; this.live = Object.fromEntries(Object.entries(this.live).filter(q => q[1] > 1).map(([id, n]) => [id, n - 1])); const d = this.depth(); if (d > this.deep) this.deep = d; this.state = this.hull > 0 ? 'aim' : 'dead'; this.t = 0; this.emit(this.hull > 0 ? 'ready' : 'dead');
  }
  diary() { const z = this.gen.zone; let q = this.log[this.log.length - 1]; if (!q || q.z !== z) this.log.push(q = { z, t: 0, b: 0, close: 0, low: 0, hurt: [] }); return q; }
  // the layer the drill is in, as far as it has come: after a crossing that is the new one from the first shot on
  here() { return this.zoneOf(this.top + 2.5 - this.rise / CELL); }
  depth() { const s = [...this.starts].reverse().find(s => this.top + 2 >= s.row) || this.starts[0]; return depthAt(s.zone, clamp((this.top + 1 - s.row) / zoneAt(s.zone).rows, 0, this.boss ? .995 : 1)); }
  ouch(n, how) {
    if (this.blast !== undefined || this.hull <= 0) return; if (this.live.guard) { this.emit('guarded', { how }); return; } this.diary().hurt.push(how); this.hull -= n; if (this.boss) this.hurtBoss = true; this.emit('ouch', { how, hull: this.hull }); if (this.s.rip && this.boss?.hp > 0) { const [x, y] = heart(this.boss); this.emit('riposte', { x, y }); this.hurtBossBy(this.boss.max * this.s.rip / (this.s.bane || 1), x, y, 'rip'); }
    if (this.hull <= 0 && (this.used | 0) < this.s.wind) { this.used = (this.used | 0) + 1; this.hull = 1; this.blast = -BLAST[0]; this.emit('wind'); }
  }
  // the dead man's switch: everything holds its breath, then a blast goes down the shaft and breaks what it passes. Nothing else moves, and nothing can hurt you, until it is through
  sweep(dt) {
    const F = ROWS * CELL, was = this.blast, y = this.blast += dt * BLAST[1]; if (y <= 0) return; for (const r of [...this.rocks.values()]) if (this.seen(r) && Math.min(...r.cells.map(c => c[1] - this.top)) * CELL < y) this.smash(r, 'fall', true);
    if (this.boss) { const h = heart(this.boss), at = clamp(h[1], 1, F); if (Math.max(0, was) < at && y >= at) this.hurtBossBy(this.boss.max * .15, ...h, 'wind'); }
    if (y < F + CELL) return; this.blast = undefined; this.emit('wound'); if (this.state === 'land') this.landed();
  }
  // the ground's own turn, one thing after another so that each can be seen. Returns how long it takes.
  act() {
    const R = this.luck, live = [...this.rocks.values()].filter(r => this.seen(r)), then = (d, f) => { this.queue.push({ t, f }); t += d; }; let t = .05;
    // a pulsar strikes, then swings round. It goes first: nothing has moved since you saw where it points
    for (const r of live.filter(r => r.kind === 'pulsar')) then(.42, () => { if (!this.rocks.has(r.id)) return; const [x, y] = this.mid(r), h = this.beamOf(r); this.emit('pulse', { r, x, y, x1: X0 + (h.c + .5) * CELL, y1: h.you ? 0 : this.y(h.y) + CELL / 2, you: h.you }); if (h.you) this.ouch(1, 'pulsar'); else if (h.r) this.hurt(h.r, r.max * PULSE, { how: 'pulse' }); else if (h.boss) this.hurtBossBy(r.max * PULSE, X0 + (h.c + .5) * CELL, this.y(h.y) + CELL / 2, 'pulse'); r.face = (r.face + r.spin + 4) % 4; });
    if (this.back.length) { const l = this.back; this.back = []; then(.34, () => { for (const q of l) if (this.rocks.has(q.id) && !this.busy(...q.cell)) this.emit('sprout', { r: this.add([q.cell], { zone: q.zone, kind: 'pair', tie: q.tie, hp: q.hp, again: true }), tie: q.id }); }); }
    const green = live.filter(r => r.kind === 'grow'); if (green.length) then(.42, () => { for (const r of green) if (this.rocks.has(r.id)) {
      const was = r.hp; r.hp = Math.min(r.max * 2, r.hp + r.max * .18); this.emit('grow', { r, n: r.hp - was }); if (this.turn % 3 !== r.id % 3) continue; const free = this.room(r); if (free.length) { const q = this.add([R.pick(free)], { zone: r.zone, hp: r.max * .45 }); this.emit('sprout', { r: q, by: r }); } } });
    const vents = live.filter(r => r.kind === 'vent'), hot = vents.filter(r => r.pips <= 1); if (vents.length) then(.2, () => { for (const r of vents) if (!hot.includes(r) && this.rocks.has(r.id)) { r.pips--; this.emit('tick', { r }); } }); for (const r of hot) then(.85, () => { if (!this.rocks.has(r.id)) return; r.pips = 4; const [x, y] = this.mid(r); this.emit('erupt', { x, y, r }); this.ouch(1, 'vent'); });
    const drift = live.filter(r => r.kind === 'float' || r.dir && !r.line); if (drift.length) then(.24, () => { drift.sort((a, b) => (a.dir > 0 ? -1 : 1) * a.cells[0][0] - (b.dir > 0 ? -1 : 1) * b.cells[0][0]); for (const r of drift) { if (!this.rocks.has(r.id)) continue; const can = d => r.cells.every(([c, y]) => c + d >= 0 && c + d < COLS && (!this.at(c + d, y) || this.at(c + d, y) === r) && !this.inBoss(c + d, y)); if (!can(r.dir)) r.dir *= -1; else this.slide(r, r.dir); } });
    const hubs = live.filter(r => r.orb); if (hubs.length) then(.3, () => { for (const h of hubs) { if (!this.rocks.has(h.id)) continue; const l = this.moons(h), to = this.next1(h, l); if (!to) continue; for (const q of l) this.grid.delete(key(...q.cells[0])); l.forEach((q, i) => { const [c, r] = q.cells[0]; q.slid = to[i][0] - c; q.slidY = to[i][1] - r; q.cells = [[...to[i]]]; this.grid.set(key(...to[i]), q); this.emit('slide', { r: q }); }); this.rev++; } });
    const stars = live.filter(r => r.kind === 'star'), ripe = stars.filter(r => r.pips <= 1); if (stars.length) then(.2, () => { for (const r of stars) if (!ripe.includes(r) && this.rocks.has(r.id)) { r.pips--; this.emit('tick', { r }); } }); for (const r of ripe) then(.7, () => { if (!this.rocks.has(r.id)) return; const [x, y] = this.mid(r); this.emit('ignite', { x, y, r }); this.smash(r, 'star'); });
    const heads = live.filter(r => r.kind === 'stream' && this.stream(r.line)[0] === r); if (heads.length) then(.26, () => { for (const h of heads) { if (!this.rocks.has(h.id)) continue; const l = this.stream(h.line), to = this.next2(h); if (!to) { h.dir *= -1; continue; } let [c, r, d] = to; h.dir = d; for (const q of l) { const [x, y] = q.cells[0]; this.grid.delete(key(x, y)); q.slid = c - x; q.slidY = r - y; q.cells = [[c, r]]; this.grid.set(key(c, r), q); this.emit('slide', { r: q }); [c, r] = [x, y]; } this.rev++; } });
    // Brace holds a guardian as it holds the ground. Stagger: hurt badly enough it misses its move, but not twice running
    if (this.boss) { const B = this.boss, s = this.s, held = !!this.live.brace, reel = !held && !!s.stun && !B.reeled && B.hitAt === this.turn && B.hit >= B.max * s.stun; B.reeled = reel; if (reel) { then(.45, () => { this.proc('stun'); this.emit('stun', { b: B }); }); return t; } if (held) return t > .06 ? t : 0; then(this.heat >= 10 && this.turn % 3 === 0 ? .7 : 0, () => this.bossTurn()); if (this.heat >= 10 && this.turn % 3 === 0) then(0, () => this.bossTurn()); } return t > .06 ? t : 0;
  }
  slide(r, d) { this.rev++; for (const [c, y] of r.cells) this.grid.delete(key(c, y)); for (const q of r.cells) q[0] += d; for (const [c, y] of r.cells) this.grid.set(key(c, y), r); r.slid = d; r.slidY = 0; this.emit('slide', { r, d }); }
  inBoss(c, r) { if (!this.boss || !this.body) return false; const x = X0 + (c + .5) * CELL, y = (r - this.top + .5) * CELL; return this.body.some(s => touchShape(s, x, y, 23)); }

  // ------------------------------------------------------------ guardians
  meet() {
    const d = foeAt(this.gen.zone, this.foes), hp = Math.round(this.base() * HP.boss * d.hp * (this.heat >= 7 ? 1.25 : 1)); const b = this.boss = { v: 2, id: d.id, name: d.name, hp, max: hp, x: 180, y: 330, r: d.r, a: Math.PI / 2, spin: 0, turn: 0, phase: 0, dir: this.luck.next() < .5 ? -1 : 1 }; this.hurtBoss = false; this.metAt = this.turn; START[d.id](b, this); this.body = bodyOf(b);
    this.emit('boss', { b }); this.clearBoss(); if (d.id === 'garnet') { feed(b, this); this.settleBoss(); }
  }
  // whatever rock it moves into is crushed. Below the Fault there is only the Fault. The Lens gives nothing away: what lay where it is goes when it shows
  clearBoss() { const b = this.boss; if (b.id === 'lens' && !b.lit) return; for (const r of [...this.rocks.values()]) if (r.cells.some(([c, y]) => this.inBoss(c, y))) b.id === 'fault' && r.cells.every(([, y]) => (y - this.top) * CELL > b.y - 30) ? this.remove(r) : this.smash(r, 'fall', true); this.items = this.items.filter(q => !this.inBoss(q.c, q.r)); }
  settleBoss() { const b = this.boss; if (b.id === 'garnet') b.fed = [...this.rocks.values()].filter(r => r.kind === 'grow' && this.seen(r)).length; this.body = bodyOf(b); }
  hurtBossBy(d, x, y, how, crit, part, src) {
    const b = this.boss; if (!b || b.hp <= 0) return; const direct = how === 'shot' || how === 'shard' || how === 'burn'; if (direct) b.touch = this.turn; if (OWN.has(how)) d *= this.gun.foe || 1; const flat = !!ACTS[how] && how !== 'freeze'; if (how !== 'wind' && !flat) d *= this.s.bane || 1; if (b.id === 'garnet') this.settleBoss(); part ||= nearest(this.body, x, y)[0]; let mul = part.mul; if (!direct && b.id !== 'levi') mul = part.part === 'core' && b.plate?.every(h => h > 0) ? .5 : Math.max(mul, .5); let broke = null;
    if (b.gap && direct) { let a = Math.atan2(y - b.y, x - b.x) - b.a; a = Math.atan2(Math.sin(a), Math.cos(a)); mul = Math.abs(a) > b.gap / 2 ? .3 : 2.2; } if (how === 'rip' || flat) mul = 1; d *= mul; if (this.dark()) { this.proc('eclipse'); this.credit('eclipse', d * this.s.eclipse); d *= 1 + this.s.eclipse; } if (this.s.hot && Math.floor((x - X0) / CELL) === this.col) { this.proc('hot'); this.credit('hot', d * this.s.hot); d *= 1 + this.s.hot; } const weak = mul < .6;
    if (part.part === 'root') { const h = b.roots[part.i].hp; if (h[part.j] === undefined) return; h[part.j] -= d; this.credit(src || how, Math.min(d, b.cut)); this.emit('bosshit', { x, y, dmg: d, how, b, part }); if (h[part.j] > 0) return; const n = h.length - part.j; this.emit('cut', { b, i: part.i, j: part.j, n, x, y }); h.length = part.j; d = b.max * .05; }
    else if (part.part === 'seg') { const i = part.i; if (b.seg[i] === undefined) return; d = Math.min(d, b.seg[i]); b.seg[i] -= d; if (b.seg[i] <= .001) { const [X, Y] = [part.x, part.y]; b.seg.splice(i, 1); b.full.splice(i, 1); b.shed++; this.emit('snap', { b, x: X, y: Y, i }); } }
    else if (part.part === 'shell') { if (!(b.plate[part.i] > 0)) return; d = Math.min(d, b.plate[part.i]); b.plate[part.i] -= d; this.credit(src || how, d); this.emit('bosshit', { x, y, dmg: d, how, b, part }); if (b.plate[part.i] <= .001) { b.plate[part.i] = 0; this.emit('piece', { b, i: part.i, x: (part.a[0] + part.b[0]) / 2, y: (part.a[1] + part.b[1]) / 2 }); this.body = bodyOf(b); } return; }
    else if (part.part === 'piece') { const q = b.bits[part.i]; if (!(q?.hp > 0)) return; d = Math.min(d, q.hp); q.hp -= d; if (q.hp <= .001) { q.hp = 0; broke = part.i; } }
    if (b.hitAt !== this.turn) { b.hitAt = this.turn; b.hit = 0; } b.hit += d; b.hp -= d; if (b.id === 'lens') { if (!b.lit) this.queue.push({ t: .02, f: () => { if (this.boss === b) this.clearBoss(); } }); b.lit = 1; b.seen = [b.x, b.y]; } if (b.id === 'giant') this.body = bodyOf(b); if (b.took !== undefined) b.took += d; this.credit(src || how, d); if (!direct && !ACTS[how]) this.proc(how); if (crit && this.s.diamond) this.chips(x, y, 1); this.emit(weak && direct ? 'clang' : 'bosshit', { x, y, dmg: d, crit, how, b, part, weak }); if (this.tally) this.tally.dmg += d; if (part.part === 'root' || part.part === 'seg') this.body = bodyOf(b);
    if (this.s.link && how !== 'link') this.link('foe', d, how === 'shot' || how === 'burn'); if (broke !== null) this.apart(broke, part);
    if (b.hp <= .001 || b.seg && !b.seg.length || b.bits && !b.bits.some(q => q.hp > 0)) { b.hp = 0; this.emit('bossdown', { b, body: this.body, clean: !this.hurtBoss }); for (const s of this.shots) if (s.gun) { if (this.gun.heavy) s.gone = true; else if (!s.path) s.age = Math.max(s.age, this.gun.gain ? 8 : 6); } this.mag = []; this.ray = null; this.left = 0; }
    else if (b.id === 'centre') { const f = b.hp / b.max, ph = f < .34 ? 2 : f < .67 ? 1 : 0; if (ph > b.phase) { b.phase = ph; if (ph === 1) { b.gap = 0; b.pips = 4; b.took = 0; b.need = b.max * .12; } else { b.gap = 0; delete b.pips; delete b.took; b.plates = 4; b.pull = 1; } this.body = bodyOf(b); this.emit('phase', { b }); } }
  }
  // a piece of it is gone, and maybe others with it
  apart(i, s) {
    const b = this.boss, at = i => b.id === 'arch' ? [stoneMid(i)[0], b.y + stoneMid(i)[1]] : [s.x, s.y]; let [x, y] = at(i); this.emit('piece', { b, i, x, y, r: s.r }); for (const j of BREAK[b.id]?.(b, i) || []) { const q = b.bits[j]; b.hp -= q.hp; this.credit('fall', q.hp); if (this.tally) this.tally.dmg += q.hp; q.hp = 0; [x, y] = at(j); this.emit('piece', { b, i: j, x, y, fell: true }); } this.body = bodyOf(b);
  }
  drop(c, r, o) { if (c < 0 || c >= COLS || r <= this.top || this.busy(c, r)) return null; const q = this.add([[c, r]], { zone: this.gen.zone, hp: this.base() * .8, ...o }); this.emit('sprout', { r: q, boss: true }); return q; }
  bossTurn() { const b = this.boss; if (b.hp <= 0) return; b.turn++; const t = TURN[b.id](b, this); this.settleBoss(); this.clearBoss(); this.settleBoss(); this.queue.push({ t, f() {} }); }
  // a guardian is down: fall through to the next layer
  pass() {
    const i = this.gen.zone; this.boss = null; this.leaving = true; for (const r of [...this.rocks.values()]) this.smash(r, 'fall', true); this.leaving = false; this.queue.length = 0; this.items = []; this.way.clear(); this.mark = null; this.rocks.clear(); this.grid.clear(); this.loose = false; this.shots = this.shots.filter(b => !b.shard);
    const row = this.top + UNDER + 3; this.gen = { zone: i + 1, k: 0, boss: false }; this.arenaAt = undefined; this.fires = []; this.kegs = []; this.gates = []; this.waits = 0; if (i === LAST) { this.gen = { zone: i, k: zoneAt(i).rows, boss: true }; this.deep = Math.max(this.deep, zoneAt(i).to); this.state = 'out'; this.emit('layer', { zone: i, clean: !this.hurtBoss, out: true }); this.emit('out'); return; }
    this.starts.push({ row, zone: i + 1 }); this.next = row; if (this.s.mend) this.mend(1); this.emit('layer', { zone: i + 1, clean: !this.hurtBoss, last: i === HOLE - 1 }); if (i === HOLE - 1) { this.state = 'hole'; this.emit('hole'); return; } this.go(UNDER + 1, true);
  }
  // the Centre is gone, and what it leaves is a hole. Nothing moves until you go through: then everything of the Earth is behind you
  cross() { if (this.state !== 'hole') return; this.starts = this.starts.slice(-1); this.marks = []; this.emit('crossed'); this.go(UNDER + 1, true); }
  mend(n) { const was = this.hull; this.hull = Math.min(this.s.hull, this.hull + n); if (this.hull > was) this.emit('mended', { n: this.hull - was }); }
  refit(s) { const more = s.hull - this.s.hull; this.s = s; for (const id in this.armed) if (!s.acts[id]) delete this.armed[id]; if (this.col === null) this.seam(); if (s.bounty && this.mark === null && this.state === 'aim' && !this.left) this.hunt(); if (!s.pace) this.mo = 0; if (more > 0) this.hull += more; }
}
