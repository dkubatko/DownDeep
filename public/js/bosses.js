// Guardians: where their bodies are, what each part takes, and what they do with a turn. Pure, like sim.js. Drawing is in guardians.js.
// Two live in every layer but the last, and a run meets one of them. The Centre is always the Centre.
// Those made of pieces keep them in b.bits, each with strength of its own; b.hp is what is left of all of them.
import { COLS, CELL, ROWS, X0, X1 } from './data.js';
const F = ROWS * CELL, TAU = Math.PI * 2, { hypot, sin, cos, PI, min, max, floor, round, abs } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// ------------------------------------------------------------------ shapes
// circle {x,y,r} · capsule {a,b,r} · polygon {pts}. mul: how much of a hit gets through. part: which piece it is
export function touchShape(s, x, y, R) {
  if (s.pts) {
    if (x < s.x0 - R || x > s.x1 + R || y < s.y0 - R || y > s.y1 + R) return null; const P = s.pts; let best = 1e9, bx = 0, by = 0, ins = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const p = P[j], q = P[i], ex = q[0] - p[0], ey = q[1] - p[1], u = clamp(((x - p[0]) * ex + (y - p[1]) * ey) / (ex * ex + ey * ey || 1), 0, 1), px = p[0] + ex * u, py = p[1] + ey * u, D = hypot(x - px, y - py); if (D < best) { best = D; bx = px; by = py; } if (p[1] > y !== q[1] > y && x < (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1]) + p[0]) ins = !ins; }
    const D = best || 1e-6; if (ins) return { o: R + best, nx: (bx - x) / D, ny: (by - y) / D }; const o = R - best; return o > 0 ? { o, nx: (x - bx) / D, ny: (y - by) / D } : null;
  }
  let cx = s.x, cy = s.y; if (s.a) { const [ax, ay] = s.a, ex = s.b[0] - ax, ey = s.b[1] - ay, u = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1), 0, 1); cx = ax + ex * u; cy = ay + ey * u; }
  const d = hypot(x - cx, y - cy), o = R + s.r - d; return o > 0 ? { o, nx: (x - cx) / (d || 1), ny: (y - cy) / (d || 1) } : null;
}
const poly = (pts, o) => { const X = pts.map(p => p[0]), Y = pts.map(p => p[1]); return { pts, x0: min(...X), x1: max(...X), y0: min(...Y), y1: max(...Y), ...o }; };
const at = (pts, x, y, k = 1) => pts.map(([a, b]) => [x + a * k, y + b]);
const topOf = s => s.pts ? s.y0 : s.a ? min(s.a[1], s.b[1]) - s.r : s.y - s.r;

// ------------------------------------------------------------------ outlines, shared with the drawing
export const TUBER = [[-20, -58], [18, -60], [44, -42], [57, -12], [50, 22], [28, 52], [6, 78], [-8, 78], [-30, 50], [-52, 18], [-57, -14], [-44, -44]];
export const GEM = [[0, -92], [44, -50], [52, 30], [0, 84], [-52, 30], [-44, -50]];
export const CAP = [[-100, 4], [-94, -20], [-66, -44], [-26, -57], [26, -57], [66, -44], [94, -20], [100, 4], [70, 20], [36, 20], [31, 70], [40, 260], [-40, 260], [-31, 70], [-36, 20], [-70, 20]];
export const TOWER = [[-36, -44], [-22, -60], [22, -60], [36, -44], [36, 84], [-36, 84]];
// the top of a slab of granite, measured from its broken edge: [distance, height]
export const CRAG = [[0, 0], [14, -9], [40, -4], [58, -21], [86, -12], [112, -26], [150, -10], [176, -18], [214, -5], [250, -16], [320, -8]];
export const GAP = 33;
export const slabOf = (b, side) => { const e = b.gx + side * GAP, w = side < 0 ? X0 - 2 : X1 + 2, top = []; for (let i = 0; i < CRAG.length; i++) { const x = e + side * CRAG[i][0]; if (side < 0 ? x <= w : x >= w) { top.push([w, b.y + CRAG[i][1]]); break; } top.push([x, b.y + CRAG[i][1] + (side > 0 ? 5 : 0)]); } return [...top, [w, F + 80], [e + side * 5, F + 80], [e + side * 7, b.y + 60], [e, b.y + 30]]; };
// a root: node j of root i, up from the shoulder of the tuber
const RX = [[-38, 56], [2, 176], [38, 304]];
export const rootNode = (b, i, j) => { const k = min(1, j / 2.4), [s, t] = RX[i]; return [(b.x + s) * (1 - k) + t * k + sin(j * 1.7 + i * 2.2) * 15 * min(1, j / 2), b.y - 44 - j * 40]; };
export const rootW = (n, j) => 6 + 8 * (1 - j / max(4, n + 1));
// the leviathan's road: along a row, round the bend, back along the next
const XA = 62, XB = 298, UP = 32, RUN = XB - XA, BEND = PI * UP, LAP = RUN + BEND; export const LINK = 35;
export const road = d => { const k = d < 0 ? 0 : floor(d / LAP), m = d - k * LAP, dir = k % 2 ? -1 : 1, y = 392 - k * UP * 2, from = dir > 0 ? XA : XB; if (m <= RUN) return [from + dir * m, y, dir > 0 ? 0 : PI]; const a = (m - RUN) / UP; return [from + dir * RUN + dir * sin(a) * UP, y - UP + cos(a) * UP, dir > 0 ? -a : PI + a]; };
export const HOME = 300, STRIDE = 128;

// ------------------------------------------------------------------ the second of each layer
export const HOLES = [72, 180, 288], HOLE = 39;                         // the Warren: where its chambers are, and how big
export const SHELL = 50, MOUTH = [41, -19, 25];                        // the Nautilus: its shell, and its mouth, measured toward the way it swims
// the Arch: seven stones from foot to foot, each cut to fit the next
export const stoneOf = i => { const P = [], a0 = PI - (i - .47) * PI / 6, a1 = PI - (i + .47) * PI / 6, foot = a => a < 0 || a > PI, at = (a, rx, ry) => foot(a) ? [180 + (a > PI ? -rx : rx), 30] : [180 + cos(a) * rx, -sin(a) * ry]; for (let k = 0; k <= 3; k++) P.push(at(a0 + (a1 - a0) * k / 3, 150, 122)); for (let k = 3; k >= 0; k--) P.push(at(a0 + (a1 - a0) * k / 3, 94, 68)); return P; };
export const stoneMid = i => { const a = PI - i * PI / 6; return [180 + cos(a) * 122, -sin(a) * 95 + (i % 6 ? 0 : 6)]; };
export const PLATES = 6, SHELLR = 63, plateAt = (b, i, k = 0) => { const a = b.spin + (i + k) / PLATES * TAU; return [b.x + cos(a) * SHELLR, b.y + sin(a) * SHELLR]; };      // the Thunderegg
export const MOONR = 90, moonAt = (b, i) => { const a = b.spin + i / 3 * TAU; return [b.x + cos(a) * MOONR, b.y + sin(a) * MOONR]; };                                   // the Eddy
export const STARS = 80, starAt = (b, i) => { const a = b.spin + i * PI; return [b.x + cos(a) * STARS, b.y + sin(a) * STARS * .5]; };                                 // the Binary: two stars, seen a little from the side
export const REGROW = 1 / 3, giantR = b => 30 + 58 * Math.sqrt(max(0, b.hp / b.max));                                                                                                   // the Red Giant is as big as it is strong
const SWELL = [54, 38, 26], alive = (b, f) => b.bits.map((q, i) => q.hp > 0 ? { ...f(q, i), mul: 1, part: 'piece', i } : null).filter(Boolean);

// ------------------------------------------------------------------ where everything is right now
const BODY = {
  warren(b) { return alive(b, (q, i) => ({ x: HOLES[i], y: b.y, r: HOLE })); },
  nautilus(b) { return [{ x: b.x, y: b.y, r: SHELL, mul: .3, part: 'core' }, { x: b.x + b.dir * MOUTH[0], y: b.y + MOUTH[1], r: MOUTH[2], mul: b.shut ? .3 : 2, part: 'mouth' }]; },
  arch(b) { return alive(b, (q, i) => poly(at(stoneOf(i), 0, b.y))).map(s => s.i === b.load ? { ...s, mul: 2 } : s); },
  egg(b) { const S = [{ x: b.x, y: b.y, r: 28, mul: 1, part: 'core' }]; b.plate.forEach((h, i) => { if (h > 0) S.push({ a: plateAt(b, i, -.42), b: plateAt(b, i, .42), r: 10, mul: 1, part: 'shell', i }); }); return S; },
  swell(b) { return alive(b, q => ({ x: q.x, y: q.y, r: q.r })); },
  eddy(b) { const S = [{ x: b.x, y: b.y, r: 43, mul: 1, part: 'core' }]; for (let i = 0; i < 3; i++) { const [x, y] = moonAt(b, i); S.push({ x, y, r: 15, mul: 0, part: 'plate', i }); } return S; },
  root(b) { const S = [poly(at(TUBER, b.x, b.y), { mul: 1, part: 'core' })]; b.roots.forEach((r, i) => { for (let j = 0; j < r.hp.length; j++) S.push({ a: rootNode(b, i, j), b: rootNode(b, i, j + 1), r: rootW(r.hp.length, j), mul: 1, part: 'root', i, j }); }); return S; },
  levi(b) { return b.seg.map((h, i) => { const [x, y] = road(b.s - i * LINK); return { x, y, r: i ? 17 : 22, mul: i || b.seg.length < 2 ? 1 : .5, part: 'seg', i }; }).filter(s => s.x > X0 - 6); },
  fault(b) { return [poly(slabOf(b, -1), { mul: .3, part: 'slab' }), poly(slabOf(b, 1), { mul: .3, part: 'slab' }), { a: [b.gx - GAP, b.y + 104], b: [b.gx + GAP, b.y + 104], r: 12, mul: 2, part: 'vein' }]; },
  garnet(b) { return [poly(at(GEM, b.x, b.y), { mul: b.fed ? .5 : 1, part: 'core' })]; },
  plume(b) { return [poly(at(CAP, b.x, b.y), { mul: 1, part: 'core' })]; },
  dynamo(b) { return [-1, 1].map(q => poly(at(TOWER, 180 + q * 118, b.y), { mul: q === b.live ? 1.25 : .25, part: 'pole', q })); },
  binary(b) { return alive(b, (q, i) => { const [x, y] = starAt(b, i); return { x, y, r: 36 }; }); },
  giant(b) { return [{ x: b.x, y: b.y, r: giantR(b), mul: 1, part: 'core' }]; },
  lens(b) { return [{ x: b.x, y: b.y, r: 40, mul: 1, part: 'core' }]; },
  centre(b) { const S = [{ x: b.x, y: b.y, r: b.r, mul: 1, part: 'core' }]; for (let i = 0; i < (b.plates || 0); i++) { const a = b.spin + i / b.plates * TAU; S.push({ x: b.x + cos(a) * (b.r + 30), y: b.y + sin(a) * (b.r + 30), r: 13, mul: 0, part: 'plate' }); } return S; },
};
export const bodyOf = b => BODY[b.id](b);
// what bends a shot: k > 0 draws it in, k < 0 throws it off, w carries it round
export const wells = b => b.id === 'dynamo' ? [-1, 1].map(q => ({ x: 180 + q * 118, y: b.y, k: q === b.live ? -.95 : .7, far: 170 })) : b.id === 'eddy' ? [{ x: b.x, y: b.y, k: .22, w: b.dir * 1.15, far: 205 }] : b.pull ? [{ x: b.x, y: b.y, k: b.pull, far: 210 }] : [];
export function bend(W, x, y, vx, vy, dist) { for (const q of W) { const dx = q.x - x, dy = q.y - y, d = hypot(dx, dy) || 1; if (d < q.far) { const f = dist * .0066 * (1 - d / (q.far * 1.1)), k = q.k * f, w = (q.w || 0) * f; vx += dx / d * k - dy / d * w; vy += dy / d * k + dx / d * w; } } return [vx, vy]; }
// the piece a blast at (x, y) would reach first
export const nearest = (S, x, y) => { let d = 1e9, best = S[0]; for (const s of S) { if (s.part === 'plate') continue; const cx = s.pts ? clamp(x, s.x0, s.x1) : s.a ? (s.a[0] + s.b[0]) / 2 : s.x, cy = s.pts ? clamp(y, s.y0, s.y1) : s.a ? (s.a[1] + s.b[1]) / 2 : s.y, q = hypot(x - cx, y - cy) - (s.r || 0); if (q < d) { d = q; best = s; } } return [best, d]; };
export const heart = b => { if (b.id === 'levi') { const [x, y] = road(b.s); return [clamp(x, X0, X1), y]; } if (b.id === 'fault') return [b.gx, b.y + 60]; if (b.id === 'dynamo') return [180 + b.live * 118, b.y]; if (b.bits) { const l = bodyOf(b), s = l.find(s => s.i === 3 || s.i === 1) || l[0]; return s ? s.pts ? [stoneMid(s.i)[0], b.y + stoneMid(s.i)[1]] : [s.x, s.y] : [b.x, b.y]; } return [b.x, b.y]; };

// ------------------------------------------------------------------ beginnings
const bits = (b, l) => { b.bits = l.map(([k, o]) => ({ hp: b.max * k, max: b.max * k, ...o })); };
export const START = {
  warren(b) { b.y = 366; bits(b, [[1 / 3], [1 / 3], [1 / 3]]); },
  nautilus(b) { b.y = 330; b.x = 180; b.shut = 0; },
  arch(b) { b.y = 372; b.load = 3; bits(b, Array.from({ length: 7 }, () => [1 / 7])); },
  egg(b) { b.y = 322; b.spin = -PI / 2; b.wall = b.max * .05; b.plate = Array(PLATES).fill(b.wall); },
  // it is all there from the start: what the first piece holds, and what its pieces will
  swell(b) { b.y = 342; bits(b, [[.4, { x: 180, y: 342, r: SWELL[0], lv: 0, dir: b.dir }]]); },
  eddy(b) { b.y = 316; b.spin = PI / 2; },
  root(b, w) { b.y = 372; const h = w.base() * .55; b.cut = max(1, h); b.roots = [2, 1, 2].map(n => ({ hp: Array(n).fill(b.cut) })); },
  levi(b) { b.s = HOME; const n = 9; b.seg = Array.from({ length: n }, (_, i) => b.max * (i ? .8 / (n - 1) : .2)); b.full = [...b.seg]; b.shed = 0; },
  fault(b) { b.y = 292; b.gx = 180; },
  garnet(b) { b.y = 332; b.fed = 0; },
  plume(b) { b.y = 330; b.pips = 4; b.took = 0; b.need = b.max * .16; },
  dynamo(b) { b.y = 306; b.live = b.dir; },
  centre(b) { b.y = 330; b.gap = 1.6; },
  binary(b) { b.y = 326; b.spin = PI / 6; bits(b, [[.5], [.5]]); },
  giant(b) { b.y = 344; },
  lens(b) { b.y = 330; b.pull = 1.1; b.lit = 1; b.seen = [b.x, b.y]; },
};
// ------------------------------------------------------------------ what each does when the shots are home. Returns seconds to watch it by.
// No guardian throws rock about: what one leaves in the ground is its own, and where it leaves it can be told (coming)
export const NEAR = 5;                                                  // rows: what grows by a guardian's doing never starts nearer the line than this
const colAt = x => floor((x - X0) / CELL), rowAt = (y, w) => floor(y / CELL) + w.top;
// the Nautilus: the cell its last chamber stays in, on every other move. The Dynamo: where iron comes loose, every other turn. The Centre: where its crystals reach next
const wake = (b, w) => (b.turn + 1) % 2 ? null : [colAt(b.x) - b.dir, rowAt(b.y, w)], iron = (b, w) => (b.turn + 1) % 2 ? null : [3, max(w.top + NEAR, rowAt(b.y, w))];
const REACH = 2, SPIKES = 4, spikes = (b, w) => { const l = []; for (const a of b.arms || []) { const r = w.rocks.get(a.id); if (r && a.n < REACH) l.push([a.q < 0 ? a.n : COLS - 1 - a.n, r.cells[0][1], a]); } if (b.turn % SPIKES === 0) for (const q of [-1, 1]) l.push([q < 0 ? 0 : COLS - 1, w.top + ROWS - 1, { q, n: 0 }]); return l; };
// Under the highest pressure a guardian moves twice every third turn: then what both moves leave is shown
export const twice = w => w.heat >= 10 && (w.turn + 1) % 3 === 0;
const both = (b, w) => { const o = [], rocks = new Map([...w.rocks].map(([k, r]) => [k, { ...r }])), v = { heat: w.heat, top: w.top, rocks, emit() {}, ouch() {}, base: () => 1, busy: (c, r) => w.busy(c, r) || o.some(q => q[0] === c && q[1] === r), drop(c, r) { if (c < 0 || c >= COLS || r <= w.top || v.busy(c, r)) return null; const q = { id: -1 - o.length, cells: [[c, r]] }; rocks.set(q.id, q); o.push([c, r]); return q; } }, q = { ...b, arms: b.arms?.map(a => ({ ...a })) }; for (let i = 0; i < 2; i++) { q.turn++; TURN[b.id](q, v); } return o; };
export const coming = (b, w) => twice(w) && ['nautilus', 'dynamo', 'centre'].includes(b.id) ? both(b, w) : (b.id === 'nautilus' ? [wake(b, w)] : b.id === 'dynamo' ? [iron(b, w)] : b.id === 'centre' ? spikes(b, w) : []).filter(q => q && q[1] >= w.top + NEAR && !w.busy(q[0], q[1]));
const climb = (b, w, n) => { b.y -= w.heat >= 2 ? n * 1.25 : n; };
// the Arch: who carries the weight next, and which way it is going
export const passes = b => { let i = b.load ?? 3, d = b.dir; for (let t = 0; t < 14; t++) { if (i + d < 0 || i + d > 6) d *= -1; i += d; if (b.bits[i]?.hp > 0) break; } return [i, d]; };
export const TURN = {
  // every chamber still open pushes earth up its own column, every other turn, until there is hardly a column left
  warren(b, w) { climb(b, w, 13); if (b.turn % 2) { const row = floor((b.y - HOLE) / CELL) - 1 + w.top; if (row >= w.top + 3) { b.bits.forEach((q, i) => { if (q.hp > 0) w.drop(floor((HOLES[i] - X0) / CELL), row, { deep: true, hp: w.base() * .8 }); }); w.emit('dig', { b, who: b.bits.map((q, i) => i).filter(i => b.bits[i].hp > 0) }); } } return .5; },
  // swims a column on, mouth first, and leaves a chamber it has outgrown behind it. Every third turn it keeps the mouth shut
  nautilus(b, w) { const left = wake(b, w); climb(b, w, 23); b.x += b.dir * CELL; if (b.x + b.dir * CELL < 78 || b.x + b.dir * CELL > 282) b.dir *= -1; b.shut = b.turn % 3 === 2 ? 1 : 0; w.emit('swim', { b }); if (left && left[1] >= w.top + NEAR) { w.body = bodyOf(b); w.drop(...left, { kind: 'chamber', deep: true }); } return .6; },
  // the weight it carries goes on to the next stone, end to end and back
  arch(b, w) { climb(b, w, 23); [b.load, b.dir] = passes(b); w.emit('weigh', { b }); return .4; },
  // turns half a plate on, and closes one hole every other turn
  egg(b, w) { climb(b, w, 25); b.spin += b.dir * PI / PLATES; if (b.turn % 2 === 0) { const i = b.plate.findIndex(h => h <= 0); if (i >= 0) { b.plate[i] = b.wall * .6; w.emit('close', { b, i }); } } w.emit('turned', { b }); return .5; },
  // the smaller, the faster. They wander as they rise
  swell(b, w) { const n = w.heat >= 2 ? 1.25 : 1; for (const q of b.bits) if (q.hp > 0) { q.y -= [18.5, 25, 31][q.lv] * n; q.x += q.dir * [14, 24, 34][q.lv]; if (q.x < X0 + q.r + 4 || q.x > X1 - q.r - 4) { q.x = clamp(q.x, X0 + q.r + 4, X1 - q.r - 4); q.dir *= -1; } } b.y = min(...b.bits.filter(q => q.hp > 0).map(q => q.y)); w.emit('swim', { b }); return .5; },
  eddy(b, w) { climb(b, w, 25); b.dir *= -1; b.spin += b.dir * .9; w.emit('turned', { b }); return .5; },
  // two of its three roots reach a little closer to the line
  root(b, w) { climb(b, w, 5); b.roots.forEach((r, i) => { if (i !== b.turn % 3) r.hp.push(b.cut); }); w.emit('reach', { b, who: [0, 1, 2].filter(i => i !== b.turn % 3) }); return .5; },
  // swims on, up the shaft, faster as it loses bones
  levi(b, w) { b.s0 = b.s; b.s += (STRIDE + b.shed * 9) * (w.heat >= 2 ? 1.2 : 1); w.emit('swim', { b }); return .75; },
  // slips one column along, and its gap with it
  fault(b, w) { climb(b, w, 24); if (b.gx + b.dir * CELL < 78 || b.gx + b.dir * CELL > 282) b.dir *= -1; b.gx += b.dir * CELL; w.emit('shift', { d: b.dir, b }); return .6; },
  // drinks from the crystals round it, then grows new ones
  garnet(b, w) { climb(b, w, 24); const live = [...w.rocks.values()].filter(r => r.kind === 'grow' && w.seen(r)); if (live.length) { const got = min(b.max - b.hp, b.max * .016 * live.length); b.hp += got; w.emit('mend', { b, n: live.length, got, from: live }); } if (b.turn % 3 === 0) feed(b, w); return live.length ? .85 : .35; },
  // counts down, then blows, unless it has been hurt enough to calm it
  plume(b, w) { climb(b, w, 23.5); const blow = --b.pips <= 0; if (blow) { if (b.took < b.need) { w.emit('erupt', { x: b.x, y: b.y - 50, big: true, b }); w.ouch(1, 'plume'); } else w.emit('calm', { b }); b.pips = 4; b.took = 0; } return blow ? 1 : .35; },
  // the current jumps to the other pole. Iron comes loose between them, and all of it goes to whichever is lit
  dynamo(b, w) { const at = iron(b, w); climb(b, w, 25); b.live *= -1; w.emit('jump', { b }); if (at) w.drop(...at, { kind: 'float', dir: b.live }); for (const r of w.rocks.values()) if (r.kind === 'float') r.dir = b.live; return .6; },
  // round one another, a sixth of a turn at a time. One that has gone out is lit again by the other
  binary(b, w) { climb(b, w, 21.5); b.spin += b.dir * PI / 3; b.bits.forEach((q, i) => { if (q.hp > 0 || --q.out > 0) return; const o = b.bits[1 - i]; q.hp = o.hp /= 2; w.emit('relit', { b, i }); }); w.emit('turned', { b }); return .6; },
  // what it lost hangs beside it, a turn long. What is left of that then falls back, and it grows by it
  giant(b, w) { climb(b, w, 18.5); const old = [...w.rocks.values()].filter(r => r.puff && r.puff < w.turn), got = min(b.max - b.hp, old.reduce((a, r) => a + r.hp, 0)); for (const r of old) w.remove(r); b.hp += got; if (old.length) w.emit('mend', { b, n: old.length, got, from: old });
    w.body = bodyOf(b); const lost = b.hitAt === w.turn && b.shedAt !== w.turn ? b.hit * REGROW : 0; b.shedAt = w.turn; if (lost < 1) return .5; const row = max(w.top + 2, rowAt(b.y, w) + 1), at = []; for (const q of [-1, 1]) { let c = colAt(b.x); while (c >= 0 && c < COLS && (w.busy(c, row) || abs(X0 + (c + .5) * CELL - b.x) < giantR(b) + 27)) c += q; if (c >= 0 && c < COLS) at.push([c, row]); } for (const q of at) w.drop(...q, { kind: 'puff', puff: w.turn, hp: lost / at.length }); return .6; },
  // slips away to any other column, unseen. Where it was last seen stays marked (b.seen)
  lens(b, w) { climb(b, w, 27.5); b.lit = 0; const l = [-2, -1, 0, 1, 2].map(i => 180 + i * CELL).filter(x => abs(x - b.x) > 9); b.x = l[w.luck.int(l.length)]; return .7; },
  // crystals grow in from the walls, a cell a turn, each held by the one at the wall
  centre(b, w) { const next = spikes({ ...b, turn: b.turn - 1 }, w); climb(b, w, 26); w.body = bodyOf(b); b.arms ||= []; for (const [c, r, a] of next) { const q = w.drop(c, r, { deep: !a.n, spike: a.q, hp: w.base() * (a.n ? .5 : .9) }); if (!q) continue; if (a.n) a.n++; else b.arms.push({ id: q.id, q: a.q, n: 1 }); } let t = .4; if (b.phase === 0) { b.a += PI / 3; w.emit('turned', { b }); } if (b.phase === 1 && --b.pips <= 0) { if (b.took < b.need) { w.emit('erupt', { x: b.x, y: b.y - 60, big: true, b }); w.ouch(1, 'plume'); t = 1; } else w.emit('calm', { b }); b.pips = 4; b.took = 0; } if (b.phase === 2) { b.pull *= -1; b.spin += .6; } return max(t, .45); },
};
// the garnet's crystals: two at a time, one to a side
export function feed(b, w) { const row = round((b.y - 24) / CELL) + w.top; for (const q of [-1, 1]) { const c = 3 + q * (2 + w.luck.int(2)); w.drop(c, clamp(row + w.luck.int(4) - 2, w.top + NEAR, w.top + ROWS - 1), { kind: 'grow', deep: true, hp: w.base() * .55 }); } }
// what follows when a piece breaks. Returns the others that go with it
export const BREAK = {
  // a stone with nothing on either side of it has nothing to lean on
  arch(b) { const up = i => b.bits[i]?.hp > 0; return b.bits.map((q, i) => i).filter(i => up(i) && !up(i - 1) && !up(i + 1)); },
  binary(b, i) { b.bits[i].out = 4; return []; },
  swell(b, i) { const q = b.bits[i], lv = q.lv + 1; if (lv < 3) for (const s of [-1, 1]) { const r = SWELL[lv], hp = b.max * [0, .15, .075][lv]; b.bits.push({ hp, max: hp, x: clamp(q.x + s * r * .95, X0 + r + 4, X1 - r - 4), y: q.y + 4, r, lv, dir: s }); } return []; },
};
// has any of it got to the line? Then it costs you, and it is thrown back
export function reached(b, S) {
  if (b.id === 'root') { let hit = false; b.roots.forEach((r, i) => { if (r.hp.length && rootNode(b, i, r.hp.length)[1] < 10) { r.hp.length = 1; hit = true; } }); if (hit) return true; }
  if (b.id === 'levi') { const y = road(b.s)[1]; if (y < 40) { b.s = HOME + LAP; return true; } return false; }
  if (b.id === 'swell') { let hit = false; for (const q of b.bits) if (q.hp > 0 && q.y - q.r < 6) { q.y += 130; hit = true; } b.y = min(...b.bits.filter(q => q.hp > 0).map(q => q.y)); return hit; }
  if (min(...S.filter(s => s.part !== 'plate' && s.part !== 'root').map(topOf)) < 6) { b.y += 120; return true; } return false;
}
