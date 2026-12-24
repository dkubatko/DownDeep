// The shaft. Rules it keeps:
//   1. One lamp. What is near it is lit, what is far sinks into the haze.
//   2. One hue to a layer. Cream is you, pale teal is ore, red is only ever something about to hurt you.
//   3. Every movement is weight: if it moves, something pushed it or let it go.
import { COLS, CELL, ROWS, W, X0, X1, RIG, UNDER, zoneAt, GUNS, metres, xpNeed, KINDS, ZONES, seamAt } from './data.js';
import { orb as steel } from './rigs.js';
import { type, font, num, mix, alpha, clamp, lerp, ease, light, shade, h2, TAU } from './pen.js';
import { sprite, fresh, tissue, crystal, PAD } from './rock.js';
import { guardian as form, likeness, limb, plate, chunks } from './guardians.js';
import { rootNode, rootW, road, heart, LINK, HOLES, stoneMid } from './bosses.js';
import { tint, boulder } from './demos.js';
import { rig } from './rigs.js';
import { Scene } from './scene.js';
import { SHOCK, HOTTEST } from './sim.js';
// what each cause of damage looks like: its number, and its flash
const CAUSE = { blast: 'blast', arc: 'arc', acid: 'acid', quake: 'quake', echo: 'echo', drill: 'drill', cave: 'cave', slide: 'slide', chain: 'frac', shard: 'shard', wire: 'pierce', fuse: 'blast', depth: 'blast', flare: 'blast', glow: 'blast', flash: 'blast', point: 'blast', tail: 'blast', thread: 'pierce', gas: 0 }, QUIET = ['shot', 'burn', 'clang', 'quake', 'shock', 'muzzle'], causeCol = how => CAUSE[how] ? light(tint(CAUSE[how]), .25) : '#fbf3e2', ACID = '#a9c24f', LEAF = '#c3d96c', HOT = '#ff9a4e';
const HEAD = 88, DOCK = 70, FULL = HEAD + ROWS * CELL + DOCK;            // units above the line, and for the bar and the abilities at the foot
const F = ROWS * CELL, ORE = z => z.light ? '#2c7f86' : '#8fdad8', BAD = z => z.light ? '#b8322c' : '#f0604d';

const hotness = b => Math.min(1, (b.heat || 0) / HOTTEST) ** .6;                                    // the comet: how far it is to white hot
export class View {
  constructor(cv) { this.cv = cv; this.says = document.querySelector('#hint'); this.c = cv.getContext('2d', { alpha: false }); this.t = 0; this.shake = 0; this.calm = false; this.scene = new Scene(); this.reset(); this.size(); }
  reset() { this.bits = []; this.fx = []; this.pops = []; this.vb = null; this.lineHit = 0; this.procs = []; this.gunUp = null; this.ghosts = []; this.kick = 0; this.ang = Math.PI / 2; this.xpShown = 0; this.lvlPop = 0; this.orePop = 0; this.hullPop = 0; this.bad = 0; this.fact = null; this.seen = new WeakMap(); this.bossY = null; this.bossX = null; this.bossIn = 0; this.title = null; this.wave = 0; this.combo = null; this.pull = 0; this.tips = []; this.said = null; if (this.says) this.says.hidden = true; this.out = new Set(); this.gone = []; this.motes = []; this.epoch = (this.epoch || 0) + 1; fresh(); }
  // The one measure of the screen. It comes from the canvas as it is laid out, never from innerHeight, which can lag behind (Telegram
  // going full screen): then the picture is stretched, squares stop being square and a finger points beside its mark.
  // What is drawn here and the elements over it (abilities, pause) are placed from the same numbers, in the same moment. True if anything changed.
  size() {
    const d = Math.min(window.devicePixelRatio || 1, 3), w = this.cv.clientWidth || innerWidth, h = this.cv.clientHeight || innerHeight, root = document.documentElement, st = getComputedStyle(root), sT = parseFloat(st.getPropertyValue('--sat')) || 0, sB = parseFloat(st.getPropertyValue('--sab')) || 0, k = [d, w, h, sT, sB].join(); if (k === this.sized) return false; this.sized = k; this.safeT = sT; this.safeB = sB;
    this.cv.width = Math.round(w * d); this.cv.height = Math.round(h * d); this.d = d; this.vw = w; this.vh = h; const room = h - this.safeT - this.safeB; this.s = Math.min(w / W, room / FULL, 2.2); const s = this.s; this.ox = (w - W * s) / 2; const extra = room / s - FULL; this.head = HEAD + Math.min(52, extra * .4); this.oy = this.safeT + this.head * s; this.foot = this.oy + F * s; this.dock = Math.max(this.foot + 1, h - this.safeB - DOCK * s); this.tall = this.dock - this.foot > 40; fresh();
    for (const [q, v] of Object.entries({ dock: this.dock, chips: this.dock + 17 * s, chip: Math.max(44, Math.min(50, 49 * s)), pausey: this.safeT + 21 * s - 24, pausex: this.ox + 337 * s - 24 })) root.style.setProperty('--' + q, Math.round(v) + 'px'); return true;
  }
  // screen -> ground
  at(x, y) { return [(x - this.ox) / this.s, (y - this.oy) / this.s]; }
  bit(o) { if (this.bits.length < 340) this.bits.push({ vx: 0, vy: 0, g: 0, a: 0, va: 0, life: .5, t: 0, r: 2, ...o }); }
  add(o) { if (this.fx.length < 90) this.fx.push({ t: 0, life: .3, ...o }); }

  // ---------------------------------------------------------- what just happened
  hear(e, w, run) {
    const R = Math.random, Z = r => zoneAt(r.zone);
    switch (e.type) {
      case 'shot': this.kick = 1; break;
      case 'proc': this.procs.push(e.id); break;
      case 'hit': { const v = e.r; v.jolt = 1; if (this.nums) { if (e.crit) this.popOn(v, w, 'c', e.dmg, light(tint('facet'), .35)); else if (!QUIET.includes(e.how)) this.popOn(v, w, 'r', e.dmg, causeCol(e.how)); else this.popOn(v, w, 'h', e.dmg, e.how === 'quake' ? light(tint('quake'), .3) : '#fbf3e2', '', -1); } if (e.how === 'acid') { const [x, y] = w.mid(v); for (let i = 0; i < 6; i++) this.bit({ x: x + (R() - .5) * 34, y: y + (R() - .5) * 26, vx: (R() - .5) * 18, vy: -26 - R() * 50, life: .45 + R() * .35, r: 1.6 + R() * 2.4, color: i % 2 ? LEAF : ACID }); this.add({ k: 'melt', r: v, life: .4 }); } if (e.how === 'cave' || e.how === 'slide') this.add({ k: 'thud', x: e.x, y: e.y - 20, life: .3 }); if (v.deep && w.s.key && e.how === 'shot') for (let i = 0; i < 3; i++) this.bit({ x: e.x, y: e.y, vx: (R() - .5) * 190, vy: -40 - R() * 130, g: 700, life: .4, r: 1.7, color: '#ffd98a' }); if ((e.how === 'shot' || e.how === 'burn' && R() < .4) && e.nx + e.ny) for (let i = 0; i < (e.how === 'burn' ? 1 : 2); i++) { const a = Math.atan2(e.ny, e.nx) + (R() - .5) * 1.9, q = 60 + R() * 110; this.bit({ x: e.x, y: e.y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, life: .2 + R() * .16, r: 1.6, color: light(v.deep ? Z(v).deep : v.col || Z(v).rock, .6) }); } if (e.how === 'burn') v.jolt = .3; if (e.crit) this.add({ k: 'star', x: e.x, y: e.y, life: .26 }); break; }
      case 'shatter': this.add({ k: 'shatter', x: e.x, y: e.y, seed: e.r.id, life: .34 }); break;
      case 'smash': this.break(e, w); break;
      case 'loose': break;
      case 'clang': { const n = e.r?.cells; this.add({ k: 'clang', x: e.x, y: e.y, life: .24, x0: n ? X0 + Math.min(...n.map(c => c[0])) * CELL + 4 : e.x - 14, x1: n ? X0 + Math.max(...n.map(c => c[0])) * CELL + CELL - 4 : e.x + 14, edge: !!n }); for (let i = 0; i < 2; i++) this.bit({ x: e.x, y: e.y, vx: (R() - .5) * 240, vy: -60 - R() * 90, g: 500, life: .24, r: 1.3, color: '#f4f7ff' }); break; }
      case 'burst': this.add({ k: 'burst', x: e.x, y: e.y, R: e.R, how: e.how, life: .34 }); if (e.how === 'gas') this.shake = Math.max(this.shake, .45); break;
      case 'arc': for (const [x, y] of e.to) this.add({ k: 'arc', x: e.x, y: e.y, x1: x, y1: y, life: .32, seed: R() * 99 }); break;
      case 'wall': if (e.b.gun && w.shots.length < 40) this.add({ k: 'wall', x: e.x, y: e.y, life: .16 }); break;
      case 'home': this.pull = 1; break;
      // a slug lands: the shock runs out along the ground
      case 'thump': this.shake = Math.max(this.shake, .3 + e.F * .25); this.add({ k: 'thump', x: e.x, y: e.y, R: e.R, life: .36 }); for (let i = 0; i < 6; i++) { const a = -Math.PI * R(); this.bit({ x: e.x, y: e.y, vx: Math.cos(a) * (60 + R() * 140), vy: Math.sin(a) * (50 + R() * 110), g: 620, a: R() * 6, va: 8, sq: 1, life: .45, r: 2 + R() * 3, color: 'rock' }); } break;
      case 'rest': for (let i = 0; i < 5; i++) this.bit({ x: e.x, y: Math.min(F, e.y), vx: (R() - .5) * 130, vy: -20 - R() * 60, g: 300, life: .4, r: 2 + R() * 2, color: 'rock' }); if (!e.floor) this.add({ k: 'sink', x: e.x, y: e.y, r: e.b.r, life: .3 }); break;
      case 'lodge': if (e.b.wall) for (let i = 0; i < 2; i++) this.bit({ x: e.x + e.b.vx * 6, y: e.y + e.b.vy * 6, vx: -e.b.vx * 60 + (R() - .5) * 90, vy: -e.b.vy * 60 + (R() - .5) * 90, g: 380, life: .3, r: 1.2, color: '#c9b8a0' }); break;
      case 'recall': this.kick = 1; break;
      case 'wire': this.add({ k: 'wire', x: e.x, y: e.y, x1: e.x1, y1: e.y1, life: .34 }); break;
      case 'tied': for (const [x, y] of e.to) this.add({ k: 'wire', x: e.x, y: e.y, x1: x, y1: y, life: .24 }); break;
      case 'flip': for (const [x, y, a] of e.l.slice(0, 16)) { this.add({ k: 'ring', x, y, R: 15, life: .24 }); for (let i = 0; i < 2; i++) this.bit({ x, y, vx: -Math.cos(a) * 90 + (R() - .5) * 60, vy: -Math.sin(a) * 90 + (R() - .5) * 60, life: .22, r: 1.5, color: 'you' }); } break;
      // the gun has learned something: said on the gun, for a moment. What to do about it comes after the run
      case 'gun': this.gunUp = { l: e.l, t: 0 }; break;
      case 'veer': this.add({ k: 'ring', x: e.x, y: e.y, R: 34, life: .3 }); for (let i = 0; i < 9; i++) { const a = e.a + Math.PI + (R() - .5) * .9; this.bit({ x: e.x, y: e.y, vx: Math.cos(a) * (90 + R() * 190), vy: Math.sin(a) * (90 + R() * 190), life: .3 + R() * .2, r: 1.6 + R() * 2, color: HOT }); } break;
      case 'lift': this.add({ k: 'back', x: e.x, y: F, life: .22 }); break;
      case 'muzzle': this.shake = Math.max(this.shake, .4); this.add({ k: 'muzzle', life: .3 }); break;
      case 'glow': for (const r of e.l) { this.add({ k: 'melt', r, life: .5, col: '#ffcf8a' }); r.jolt = 1; } break;
      case 'echo': for (const [R, life] of [[52, .42], [30, .28]]) this.add({ k: 'ring', x: e.x, y: e.y, R, life, col: light(tint('echo'), .3) }); if (e.r) this.add({ k: 'melt', r: e.r, life: .45, col: light(tint('echo'), .35) }); break;
      case 'fed': this.add({ k: 'ring', x: e.x, y: e.y, R: 26, life: .25 }); break;
      case 'dark': this.dim = 1; break;
      case 'back': this.add({ k: 'back', x: e.x, y: 0, life: .25 }); break;
      case 'item': { this.add({ k: 'fly', x: e.x, y: e.y, kind: e.kind, v: e.v, life: .55 }); for (let i = 0; i < 5; i++) { const a = R() * TAU; this.bit({ x: e.x, y: e.y, vx: Math.cos(a) * 90, vy: Math.sin(a) * 90, life: .3, r: 1.8, color: 'ore' }); } break; }
      case 'quake': this.shake = 1; this.add({ k: 'quake', life: .55 }); break;
      case 'erupt': this.shake = 1.2; this.lineHit = 1; this.add({ k: 'erupt', x: e.x, y: e.y, big: e.big, life: .85, seed: R() * 9 }); for (let i = 0; i < (e.big ? 34 : 16); i++) this.bit({ x: e.x + (R() - .5) * (e.big ? 120 : 26), y: e.y - R() * e.y, vx: (R() - .5) * 120, vy: -120 - R() * 260, g: 420, life: .5 + R() * .5, r: 2 + R() * 3, color: i % 2 ? '#ffb25c' : '#f0703c' }); break;
      case 'tick': e.r.jolt = 1; this.add({ k: 'puff', x: w.mid(e.r)[0], y: w.mid(e.r)[1] - 14, life: .5 }); break;
      case 'grow': { const [x, y] = w.mid(e.r); e.r.swell = 1; if (e.n >= 1) this.popOn(e.r, w, 'g', e.n, LEAF, '+'); break; }
      case 'ouch': { this.shake = 1; this.bad = 1; this.hullPop = 1; this.lineHit = 1; const [x, y] = this.shield(e.hull, w.s.hull); for (let i = 0; i < 9; i++) this.bit({ x, y, vx: (R() - .5) * 200, vy: -40 - R() * 160, g: 640, a: R() * 6, va: 9, sq: 1, life: .7, r: 2 + R() * 3.5, color: 'you' }); break; }
      case 'rise': this.wave = 1; break;
      case 'mended': this.hullPop = 1; break;
      case 'sprout': e.r.age0 = this.t; if (e.by) { const [x, y] = w.mid(e.by), [x1, y1] = w.mid(e.r); this.add({ k: 'vine', x, y, x1, y1, life: .5 }); } break;
      case 'slide': e.r.sl = 1; break;
      case 'boss': this.vb = null; this.bossIn = 0; this.title = { a: e.b.name, t: 0, life: 2.4 }; break;
      case 'bosshit': { const [hx, hy] = [e.x, e.y]; if (e.how === 'shot') for (let i = 0; i < 2; i++) { const a = -Math.PI / 2 + (R() - .5) * 2.6; this.bit({ x: hx, y: hy, vx: Math.cos(a) * 130, vy: Math.sin(a) * 130, life: .3, r: 1.8, color: chunks(e.b.id)[i] }); } if (this.nums) { if (e.crit) this.pop('bc', hx, hy - 12, e.dmg, light(tint('facet'), .35)); else { const p = this.pop('boss' + e.how, hx, hy - 12, e.dmg, causeCol(e.how)); if (p && QUIET.includes(e.how)) p.z = 13; } } this.bossJolt = 1; if (e.part?.part === 'seg') (e.b.hot ||= {})[e.part.i] = this.t; break; }
      // a root comes away above the cut
      case 'cut': { const b = this.vb || e.b, q = []; for (let j = e.j; j <= e.j + e.n; j++) q.push(rootNode(b, e.i, j)); this.add({ k: 'limb', q, w0: rootW(e.j + e.n, e.j), life: .9, vx: (R() - .5) * 60, va: (R() - .5) * 1.4 }); this.shake = Math.max(this.shake, .5); if (b.show) b.show[e.i] = e.j; for (let i = 0; i < 10; i++) this.bit({ x: e.x, y: e.y, vx: (R() - .5) * 220, vy: -30 - R() * 120, g: 560, a: R() * 6, va: 8, sq: 1, life: .6, r: 2 + R() * 4, color: chunks('root')[i % 3] }); break; }
      case 'snap': { const L = this.vb && (this.vb.lag ||= []); if (L) { L.splice(e.i, 1); for (let i = e.i; i < e.b.seg.length; i++) L[i] = (L[i] || 0) + LINK; } this.shake = Math.max(this.shake, .6); for (let i = 0; i < 16; i++) { const a = R() * TAU, q = 40 + R() * 190; this.bit({ x: e.x, y: e.y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 60, g: 520, a, va: (R() - .5) * 14, sq: 1, life: .5 + R() * .5, r: 2.5 + R() * 5, color: chunks('levi')[i % 3] }); } this.add({ k: 'ring', x: e.x, y: e.y, R: 54, life: .35 }); break; }
      case 'piece': { this.shake = Math.max(this.shake, e.fell ? .5 : .7); const L = this.vb; if (L) L.split = [e.x, e.y]; for (let i = 0; i < 20; i++) { const a = R() * TAU, q = 40 + R() * 200; this.bit({ x: e.x + (R() - .5) * 30, y: e.y + (R() - .5) * 24, vx: e.fell ? (R() - .5) * 60 : Math.cos(a) * q, vy: e.fell ? 20 + R() * 80 : Math.sin(a) * q - 60, g: 560, a, va: (R() - .5) * 14, sq: 1, life: .5 + R() * .5, r: 3 + R() * 7, color: chunks(e.b.id)[i % 3] }); } if (!e.fell) this.add({ k: 'ring', x: e.x, y: e.y, R: 62, life: .35 }); break; }
      case 'close': this.add({ k: 'ring', x: e.b.x, y: e.b.y, R: 86, life: .4 }); break;
      case 'dig': for (const i of e.who) for (let j = 0; j < 7; j++) this.bit({ x: HOLES[i] + (R() - .5) * 40, y: e.b.y - 34, vx: (R() - .5) * 90, vy: -70 - R() * 130, g: 520, life: .4 + R() * .4, r: 1.5 + R() * 3, color: chunks('warren')[j % 3] }); break;
      case 'shift': this.shake = 1; for (let i = 0; i < 18; i++) this.bit({ x: X0 + R() * (X1 - X0), y: e.b.y - 4, vx: -e.d * (40 + R() * 130), vy: -20 - R() * 60, g: 260, life: .5 + R() * .4, r: 1.5 + R() * 3, color: chunks('fault')[i % 3] }); break;
      case 'jump': { const y = e.b.y - 58; for (let i = 0; i < 3; i++) this.add({ k: 'arc', x: 180 - e.b.live * 118, y, x1: 180 + e.b.live * 118, y1: y, life: .45, seed: i * 31 }); break; }
      case 'calm': this.add({ k: 'ring', x: 180, y: e.b.y - 20, R: 130, life: .6, col: '#8fd0d8' }); this.pop('calm', 180, e.b.y - 64, 0, '#a9e0e4', 'calmed'); break;
      case 'phase': this.shake = 1.2; this.add({ k: 'ring', x: e.b.x, y: e.b.y, R: 220, life: .6 }); break;
      case 'bossdown': { this.shake = 1.4; const b = e.b, C = chunks(b.id), S = e.body?.length ? e.body : [{ x: 180, y: 200, r: 40 }]; for (let i = 0; i < 70; i++) { const q = S[i % S.length], x = q.pts ? lerp(q.x0, q.x1, R()) : q.a ? lerp(q.a[0], q.b[0], R()) : q.x, y = q.pts ? lerp(q.y0, Math.min(q.y1, F), R()) : q.a ? lerp(q.a[1], q.b[1], R()) : q.y, a = R() * TAU, v = 60 + R() * 300; this.bit({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, g: 520, life: .6 + R() * .7, r: 3 + R() * 7, sq: 1, a, va: (R() - .5) * 12, color: C[i % C.length] }); } const [x, y] = heart(b); this.add({ k: 'ring', x, y, R: 260, life: .7 }); this.add({ k: 'ring', x, y, R: 170, life: .5 }); break; }
      case 'mend': { for (const r of e.from || []) { const [x, y] = w.mid(r); for (let i = 0; i < 4; i++) this.add({ k: 'feed', x, y, x1: e.b.x, y1: e.b.y, life: .5 + i * .1 }); r.swell = 1; } if (e.got >= 1) this.pop('mend', e.b.x, e.b.y - 60, e.got, LEAF, '+'); break; }
      case 'level': this.lvlPop = 1; break;
      case 'wind': this.shake = 1.4; this.add({ k: 'ring', x: 180, y: -20, R: 520, life: .8 }); break;
      case 'turn': if (e.best) this.combo = { n: e.broke, t: 0 }; break;                                              // only when it beats everything so far this run
    }
  }
  // a number that says what just did that. Hits close together add up into one
  pop(key, x, y, n, col, pre = '') { const p = this.pops.find(q => q.key === key && q.t < .5); if (p) { p.n += n; p.t = Math.min(p.t, .08); return p; } if (this.pops.length < 40) { const q = { key, x: clamp(x, 26, 334), y: Math.max(14, y), n, col, pre, t: 0 }; this.pops.push(q); return q; } }
  // on a rock it sits at the top right corner, clear of the rock's own figure, and rides up with it
  // what the shots themselves do goes at the left one, a little smaller; what an ability does, at the right
  popOn(r, w, k, n, col, pre, side = 1) { let c = r.cells[0]; for (const q of r.cells) if (q[1] < c[1] || q[1] === c[1] && (q[0] - c[0]) * side > 0) c = q; const p = this.pop(k + r.id, X0 + (c[0] + .5) * CELL + side * 15, w.y(c[1]) + 6, n, col, pre); if (p) { p.row = c[1]; if (side < 0) p.z = 13; } }
  popups(c, dt, w) { for (const p of this.pops) { if (p.row !== undefined) p.y = Math.max(12, w.y(p.row) + 6); p.t += dt; const k = p.t / .95, a = clamp((1 - k) * 3) * clamp(p.t * 14), s = (p.z || 15.5) * (1 + .35 * Math.max(0, 1 - p.t * 7)), v = p.n ? p.pre + num(p.n) : p.pre; if (k >= 1) continue; c.save(); c.globalAlpha = a; c.font = font(s, 750, 's'); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; c.lineWidth = 3.6; c.strokeStyle = 'rgba(16,10,18,.78)'; const y = p.y - (p.row === undefined ? 20 : 9) * ease.out(clamp(k)); c.strokeText(v, p.x, y); c.fillStyle = p.col; c.fillText(v, p.x, y); c.restore(); } this.pops = this.pops.filter(p => p.t < .95); }
  break(e, w) {
    const r = e.r, Z = zoneAt(r.zone), R = Math.random, sp = sprite(r, Z, this.s * this.d), c0 = Math.min(...r.cells.map(c => c[0])), r0 = Math.min(...r.cells.map(c => c[1])), col = sp.base;
    if (e.how === 'fall') { this.ghosts.push({ sp, x: X0 + c0 * CELL, y: w.y(r0), vy: 40, vx: (R() - .5) * 40, a: 0, va: (R() - .5) * 2.2, t: 0 }); }
    const per = e.how === 'fall' ? 2 : r.cells.length > 2 ? 5 : 7; for (const [c, y] of r.cells) for (let i = 0; i < per; i++) { const x = X0 + (c + .2 + R() * .6) * CELL, v = w.y(y) + (.2 + R() * .6) * CELL, a = Math.atan2(v - e.y, x - e.x) + (R() - .5), q = 40 + R() * 150; this.bit({ x, y: v, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 50, g: 620, a: R() * TAU, va: (R() - .5) * 14, sq: 1, r: 2.5 + R() * 5.5, life: .4 + R() * .4, color: sp.bits[R() * 3 | 0] }); }
    if (e.how !== 'crush') for (let i = 0; i < Math.min(3, r.cells.length); i++) this.bit({ mote: 1, x: e.x + (R() - .5) * 30, y: e.y + (R() - .5) * 20, vx: (R() - .5) * 160, vy: -20 - R() * 70, life: .55 + R() * .25 + i * .05, r: 1.9, color: 'you' });
    this.shake = Math.max(this.shake, .12 * r.cells.length);
  }

  // ---------------------------------------------------------- a frame
  render(g, dt) {
    const c = this.c, w = g.world, run = g.run, D = this.d, s = this.s; this.t += dt; if (!w) return;
    for (const k of ['kick', 'lvlPop', 'orePop', 'hullPop', 'bad', 'bossJolt', 'pull', 'wave', 'lineHit', 'dim']) this[k] = Math.max(0, (this[k] || 0) - dt * (k === 'kick' ? 9 : k === 'bad' ? 1.6 : k === 'bossJolt' ? 7 : k === 'lvlPop' ? 1.8 : 3.4)); this.shake = Math.max(0, this.shake - dt * 3.6);
    const j = this.calm ? 0 : this.shake * this.shake * 5, sx = Math.sin(this.t * 91) * j, sy = Math.cos(this.t * 77) * j; const zi = w.here(), Z = this.Z = zoneAt(zi); this.you = Z.light ? '#2c2536' : '#fbf3e2'; this.fg = this.you;
    c.setTransform(D * s, 0, 0, D * s, (this.ox + sx) * D, (this.oy + sy) * D); this.earth(w, c); this.lamp(w, c);
    this.trail = this.trail || new Map(); this.items(w, c); this.beds(w, c); this.rocks(w, c, dt, g); this.spooks(c, dt); this.gloom(w, c); this.faces(w, c); if (w.boss) this.guardian(w, c, dt); else this.vb = null; this.effects(w, c, dt, false); this.balls(w, c); this.parting(w, c, dt);
    this.aim(g, w, c, dt); this.line(g, w, c, dt); this.rig(g, w, c, dt); this.effects(w, c, dt, true); if (w.gun.lodge) this.needles(w, c); this.dust(w, c, dt); this.popups(c, dt, w);
    c.setTransform(D * s, 0, 0, D * s, this.ox * D, this.oy * D); this.beneath(w, c, run); if (g.sheet) return; this.bar(g, w, c, dt); this.hud(g, w, c, dt); this.words(w, c, dt); if (this.dead) this.lost(g, w, c); else this.hints(g, c, dt);
    if (this.bad > 0) { c.setTransform(D, 0, 0, D, 0, 0); c.fillStyle = alpha(BAD(Z), this.bad * this.bad * .3); c.fillRect(0, 0, this.vw, this.vh); }
  }
  // the ground itself, and the name of the next layer set in the open ground above it
  earth(w, c) {
    this.scene.render(c, this, w, this.t); const st = w.starts;
    for (const m of w.marks) { const y = w.y(m.row); if (y < 0 || y > F) continue; c.fillStyle = alpha(this.fg, .1); c.fillRect(X0, y - .5, X1 - X0, 1); }
    for (const q of st) if (q.zone || q.row) { const y = w.y(q.row - UNDER), N = zoneAt(q.zone); if (y > F + 80 || y < -330) continue; const f = N.light ? '#2c2536' : '#fbf3e2', a = clamp((y + 44) / 34), b = clamp((y + 94) / 26); if (a > 0) type(c, N.name, X0 + 10, y + 82, this.fit(c, N.name, 316, 44, 600, 'e'), alpha(f, a), 600, 'e'); if (b > 0) { const X = seamAt(q.zone, w.seams), s = X ? X.name + '. ' + X.line : N.line; type(c, s, X0 + 11, y + 107, this.fit(c, s, 318, 15.5, 450), alpha(f, (X ? .95 : .74) * b), X ? 560 : 450); } }   // gone before it can run under the figures at the top
  }
  fit(c, s, max, size, w, wd) { c.font = font(size, w, wd); const n = c.measureText(s).width; return n > max ? size * max / n : size; }
  // what lies below the reach of your shots; a tall screen shows the next few rows through it, dimly
  beneath(w, c, run) {
    const bot = (this.vh - this.oy) / this.s, Z = zoneAt(w.zoneOf(w.top + ROWS)), L = -this.ox / this.s, Wd = this.vw / this.s, D = Z.light ? '#c6a062' : mix(Z.sky[1], '#08050a', .5); if (bot > F) { c.fillStyle = D; if (this.tall) { const G = c.createLinearGradient(0, F, 0, (this.dock - this.oy) / this.s); G.addColorStop(0, alpha(D, .56)); G.addColorStop(.45, alpha(D, .8)); G.addColorStop(1, D); c.fillStyle = G; } c.beginPath(); c.moveTo(L, bot + 2); c.lineTo(L, F + 4); for (let x = L; x <= L + Wd + 14; x += 14) c.lineTo(x, F + 4 + h2(Math.round(x / 14), 4) * 2.5); c.lineTo(L + Wd + 14, bot + 2); c.fill(); c.strokeStyle = Z.light ? '#f4e3bd' : mix(D, Z.rock, .28); c.lineWidth = 1.2; c.stroke(); }
  }
  // depth takes the light away; the lamp gives some back
  gloom(w, c) { const Z = this.Z, L = -this.ox / this.s, Wd = this.vw / this.s, top = -this.oy / this.s; if (!Z.light) this.scene.halo(c, RIG.x, RIG.y + 60, 300, '#ffdca0', .13 + this.kick * .02); const g = c.createLinearGradient(0, F * .3, 0, F + 10), E = Z.light ? '#a37c45' : Z.sky[1]; g.addColorStop(0, alpha(E, 0)); g.addColorStop(1, alpha(E, Z.light ? .22 : .52)); c.fillStyle = g; c.fillRect(L, F * .3, Wd, F * .72); const h = c.createLinearGradient(0, top, 0, -14), D = Z.light ? '#f6ecd6' : mix(Z.sky[1], '#08050a', .25); h.addColorStop(0, alpha(D, .82)); h.addColorStop(1, alpha(D, 0)); c.fillStyle = h; c.fillRect(L, top, Wd, -14 - top); }
  lamp(w, c) { if (this.Z.light) return; const S = this.scene; S.halo(c, RIG.x, RIG.y + 20, 240, this.Z.glow, .2); S.halo(c, RIG.x + Math.cos(this.ang) * 140, RIG.y + Math.sin(this.ang) * 140, 170, this.Z.glow, .08); }
  items(w, c) { for (const q of w.items) { const x = X0 + (q.c + .5) * CELL, y = w.y(q.r) + CELL / 2 + Math.sin(this.t * 1.6 + q.id) * 1.2; if (y < -60 || y > (this.vh - this.oy) / this.s + 20) continue; this.ore(c, x, y, 8); } }
  // ore: a small cut stone, three faces
  ore(c, x, y, r) { const O = ORE(this.Z), q = (P, f) => { c.fillStyle = f; c.beginPath(); P.forEach(([a, b]) => c.lineTo(x + a * r, y + b * r)); c.fill(); }; q([[0, -1.08], [1, -.14], [0, 1.08], [-1, -.14]], O); q([[0, -1.08], [1, -.14], [.14, .1]], shade(O, .28)); q([[1, -.14], [0, 1.08], [.14, .1]], shade(O, .62)); q([[-1, -.14], [.14, .1], [0, 1.08]], shade(O, .3)); }

  // What hangs together is seen to: every clump that holds on to dark rock is one body with one line round all of it. The seams inside stay quiet.
  // Break the dark rock and it is gone, and so is what held the rest
  beds(w, c) {
    if (this.bedOf !== w || this.bedRev !== w.rev) { this.bedOf = w; this.bedRev = w.rev; this.bedList = []; const seen = new Set(); for (const r of w.rocks.values()) { if (!r.deep || r.shake || seen.has(r)) continue; const l = w.clump(r, seen).filter(q => !q.shake); if (l.length < 2) continue; const top = Math.min(...l.map(q => q.cells[0][1])); this.bedList.push({ top, low: Math.max(...l.flatMap(q => q.cells.map(c => c[1]))), Z: zoneAt(r.zone), path: tissue(l, top) }); } }
    for (const q of this.bedList) { const y = w.y(q.top); if (y > F + (this.vh - this.foot) / this.s || w.y(q.low) + CELL < -this.head) continue; c.save(); c.translate(X0, y); c.strokeStyle = q.Z.light ? '#2c2536' : shade(q.Z.deep, .55); c.lineWidth = 3.6; c.stroke(q.path); c.fillStyle = light(q.Z.deep, .16); c.fill(q.path); c.restore(); }
  }
  // what the view keeps about a rock, and the save should not
  own(r) { this.notes ||= new WeakMap(); let m = this.notes.get(r); if (!m) this.notes.set(r, m = { tuft: {} }); return m; }
  // What a rock shows outside its own edge, it shows only where nothing is in the way. Clear sides of it: [cell, dx, dy]
  clear(w, r) { const m = this.own(r); if (m.rev !== w.rev || m.w !== w) { m.rev = w.rev; m.w = w; m.clear = []; for (const [c, y] of r.cells) for (const [a, b] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) if (c + a >= 0 && c + a < COLS && !w.at(c + a, y + b)) m.clear.push([c, y, a, b]); } return m.clear; }
  // olivine: its crystals stand on the sides it can grow from. The turn before it does, they reach out
  tufts(c, w, r, sp, dt) {
    const c0 = Math.min(...r.cells.map(q => q[0])), r0 = Math.min(...r.cells.map(q => q[1])), due = (w.turn + 1) % 3 === r.id % 3, open = this.clear(w, r), room = due ? w.room(r) : [], T = this.own(r).tuft, q = .5 + .5 * Math.sin(this.t * 4), base = light(sp.base, .25);
    for (const [x, y] of r.cells) for (const [a, b] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const id = (x - c0) + ',' + (y - r0) + ',' + a + ',' + b, on = open.some(o => o[0] === x && o[1] === y && o[2] === a && o[3] === b), t = T[id] = T[id] === undefined ? +on : clamp(T[id] + (on ? dt * 3 : -dt * 8)); if (t <= 0) continue;
      const go = room.some(o => o[0] === x + a && o[1] === y + b), e = ease.out(t) * (go ? 1.12 + .22 * q : 1), col = go ? mix(base, LEAF, .35 + .45 * q) : base; c.save(); c.translate((x - c0 + .5) * CELL, (y - r0 + .5) * CELL); c.rotate(Math.atan2(b, a) + TAU / 4);
      for (const [i, lean, at] of [[0, -.24, -13], [1, .04, 0], [2, .22, 13]]) crystal(c, at + (h2(r.id + i, a * 3 + b) - .5) * 4, -CELL / 2 + 7, (12 + h2(r.id * 3 + i, a + b * 5) * 4) * e, 2.8, lean, col); c.restore();
    }
  }
  // everything a rock has outside its edge, under all the rocks: a vent's glow, olivine's crystals, a lodestone's pull
  outside(c, w, r, sp, dt) {
    if (r.kind === 'vent' && r.pips <= 1) this.scene.halo(c, sp.w / 2, sp.h / 2, Math.max(sp.w, sp.h) / 2 + 22, '#f0703c', .55 + (.5 + .5 * Math.sin(this.t * 6)) * .25);
    if (r.kind === 'grow') this.tufts(c, w, r, sp, dt);
    if (r.kind === 'pole') { c.strokeStyle = this.you; c.lineWidth = 1.2; for (const [, , a, b] of this.clear(w, r)) if (a) for (let i = 0; i < 3; i++) { const o = (this.t * .5 + i / 3) % 1, m = a > 0 ? 0 : Math.PI; c.globalAlpha = Math.sin(o * Math.PI) * .5; c.beginPath(); c.arc(sp.w / 2, sp.h / 2, 40 - o * 16, m - .5, m + .5); c.stroke(); } c.globalAlpha = 1; }
  }
  rocks(w, c, dt, g) {
    for (const r of w.rocks.values()) r.at = null; const px = this.s * this.d, danger = w.boss ? 1e9 : w.top; for (const r of w.rocks.values()) {
      const c0 = Math.min(...r.cells.map(q => q[0])), r0 = Math.min(...r.cells.map(q => q[1])); let x = X0 + c0 * CELL, y = w.y(r0); if (y > F + (this.vh - this.foot) / this.s || y + 240 < -this.head) continue; const Z = zoneAt(r.zone), sp = sprite(r, Z, px, r.kind === 'grow' && !this.clear(w, r).length);
      r.jolt = Math.max(0, (r.jolt || 0) - dt * 8); if (r.sl) { r.sl = Math.max(0, r.sl - dt * 4.5); x -= (r.slid || 0) * CELL * ease.io(r.sl); } if (r.shake) { x += Math.sin(this.t * 70 + r.id) * 1.6; y += 1.5; }
      const J = r.jolt * r.jolt * 4.5; x += r.kx * J; y += r.ky * J; const k = clamp(r.hp / r.max, 0, 1), born = r.age0 !== undefined ? clamp((this.t - r.age0) / .32) : 1; c.save(); c.translate(x, y); if (born < 1) { const e = ease.back(born); c.translate(sp.w / 2, sp.h / 2); c.scale(e, e); c.translate(-sp.w / 2, -sp.h / 2); }
      if (r.swell > 0) { r.swell -= dt * 2.4; const e = 1 + Math.sin(clamp(r.swell) * Math.PI) * .09; c.translate(sp.w / 2, sp.h / 2); c.scale(e, e); c.translate(-sp.w / 2, -sp.h / 2); }
      c.drawImage(sp.sh, -PAD * 2, -PAD * 2); this.outside(c, w, r, sp, dt); r.at = [x, y, sp, born < 1]; this.own(r).m = c.getTransform(); c.restore();
    }
    // the rocks themselves, over every shadow and glow
    for (const r of w.rocks.values()) {
      if (!r.at) continue; const sp = r.at[2], Z = zoneAt(r.zone); c.save(); c.setTransform(this.own(r).m);
      c.drawImage(sp.cv, -PAD, -PAD, sp.W, sp.H); if (r.kind === 'vent') this.lava(c, r, sp); r.wet = r.soak ? Math.min(1, (r.wet || 0) + dt * 5) : Math.max(0, (r.wet || 0) - dt * 4); if (r.wet) this.slick(c, r, sp); if (r.jolt > .35) { c.fillStyle = alpha('#ffffff', (r.jolt - .35) * .8); c.fill(sp.path); } if (r.mark === w.turn && w.state !== 'aim') { c.strokeStyle = '#ffd38a'; c.lineWidth = 2; c.stroke(sp.path); }
      if (r.cells.some(q => q[1] === danger) && w.state === 'aim') { c.strokeStyle = alpha(BAD(Z), .55 + .45 * Math.sin(this.t * 6)); c.lineWidth = 2.5; c.stroke(sp.path); } c.restore();
    }
  }
  faces(w, c) { for (const r of w.rocks.values()) if (r.at && !r.at[3]) { c.save(); c.translate(r.at[0], r.at[1]); this.face(c, r, r.at[2]); c.restore(); } }
  // acid: a coat that runs down the stone, and eats it when the turn ends
  slick(c, r, sp) { const k = r.wet, t = this.t; c.save(); c.clip(sp.path); c.fillStyle = alpha(ACID, .42 * k); c.fillRect(0, 0, sp.w, sp.h); c.fillStyle = alpha(LEAF, .85 * k); c.beginPath(); c.moveTo(0, 0); for (let x = 0; x <= sp.w; x += 4) { const q = h2(Math.floor(x / 12), r.id), d = 5 + q * 17 * k * (.7 + .3 * Math.sin(t * 1.4 + q * 9)); c.lineTo(x, d * (.45 + .55 * Math.sin((x / 12 % 1) * Math.PI))); } c.lineTo(sp.w, 0); c.fill(); for (let i = 0; i < 3 + r.cells.length; i++) { const u = (t * .7 + h2(i, r.id)) % 1, x = 6 + h2(i + 9, r.id) * (sp.w - 12); c.globalAlpha = Math.sin(u * Math.PI) * k; c.strokeStyle = '#eaf5b4'; c.lineWidth = 1.1; c.beginPath(); c.arc(x, sp.h * (.95 - u * .6), 1.4 + h2(i, 4) * 2, 0, TAU); c.stroke(); } c.restore(); c.strokeStyle = alpha(LEAF, .9 * k); c.lineWidth = 1.5; c.stroke(sp.path); }
  // a vent fills as its turns run out
  lava(c, r, sp) { const k = 1 - (r.pips - 1) / 4, hot = r.pips <= 1, y = sp.h - 3 - (sp.h - 6) * clamp(k - .2), t = this.t, q = hot ? .5 + .5 * Math.sin(t * 6) : 0; c.save(); c.clip(sp.path); for (const [o, f] of [[0, mix('#d8622f', '#f2a052', .25 + q * .5)], [3, mix('#a83c22', '#d8622f', q)]]) { c.fillStyle = f; c.beginPath(); c.moveTo(0, sp.h); for (let x = 0; x <= sp.w; x += 6) c.lineTo(x, y + o + Math.sin(x * .13 + t * 1.8) * 1.5); c.lineTo(sp.w, sp.h); c.fill(); } c.restore(); }
  // the number, and the one mark that says what kind of rock this is
  face(c, r, sp) {
    const n = num(r.hp), K = r.kind, big = r.cells.length > 1 && !r.tri, size = (r.tri ? 13 : big ? 20 : K === 'gas' ? 15.5 : 18) * (n.length > 3 ? .82 : 1), x = sp.tx; let ty = sp.ty + size * .36;
    if (K === 'slab') ty += r.cells.length === 1 ? 3 : 0; if (K === 'vent') { ty -= 4; for (let i = 0; i < 4; i++) { c.fillStyle = i < r.pips ? '#f7ecd8' : 'rgba(20,5,8,.45)'; c.beginPath(); c.arc(x - 9 + i * 6, sp.ty + 12.5, 1.9, 0, TAU); c.fill(); } }
    if (K === 'float' || r.dir) { c.strokeStyle = alpha(sp.ink, .6); c.lineWidth = 2; c.lineCap = 'round'; const q = r.dir || 1, one = sp.w <= CELL, X = one ? sp.w / 2 : q > 0 ? sp.w - 9 : 9, Y = one ? sp.h / 2 + 13 : sp.h / 2, z = one ? 3.4 : 5, o = Math.sin(this.t * 3) * 1.2 * q; if (one) ty -= 4; c.beginPath(); c.moveTo(X - q * z * .45 + o, Y - z); c.lineTo(X + q * z * .45 + o, Y); c.lineTo(X - q * z * .45 + o, Y + z); c.stroke(); }
    type(c, n, x, ty, size, sp.ink, 680, 's', 'center');
  }
  spooks(c, dt) { for (const q of this.ghosts) { q.t += dt; q.vy += 1500 * dt; q.y += q.vy * dt; q.x += q.vx * dt; q.a += q.va * dt; c.save(); c.globalAlpha = clamp(1.3 - q.t * 1.7) * .9; c.translate(q.x + q.sp.w / 2, q.y + q.sp.h / 2); c.rotate(q.a); c.drawImage(q.sp.sh, -q.sp.w / 2 - PAD * 2, -q.sp.h / 2 - PAD * 2); c.drawImage(q.sp.cv, -q.sp.W / 2, -q.sp.H / 2, q.sp.W, q.sp.H); c.restore(); } this.ghosts = this.ghosts.filter(q => q.t < .75 && q.y < F + 200); }

  // ---------------------------------------------------------- shots
  balls(w, c) {
    const g = w.gun, Y = this.you, wetAll = w.s.acid > 0; c.lineCap = 'round'; if (w.ray) this.light(w, c); for (const b of w.shots) {
      if (b.drill) { const a = Math.atan2(b.vy, b.vx); c.save(); c.translate(b.x, b.y); c.rotate(a); c.fillStyle = alpha(Y, .16); c.fillRect(-150, -b.r, 150, b.r * 2); c.fillStyle = Y; const h = Math.min(b.r, 26); c.beginPath(); c.moveTo(22, 0); c.lineTo(-10, -h); c.lineTo(-10, h); c.fill(); c.strokeStyle = this.Z.bg; c.lineWidth = 2; const o = this.t * 60 % 8; c.beginPath(); for (let i = 0; i < 3; i++) { const u = -10 + i * 8 + o, q = h * (22 - u) / 32; if (u < 18) { c.moveTo(u, -q); c.lineTo(u + 4, q); } } c.stroke(); c.restore(); continue; }
      if (b.shard) { c.strokeStyle = alpha(Y, .5); c.lineWidth = b.r * .9; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x - b.vx * 9, b.y - b.vy * 9); c.stroke(); c.fillStyle = b.acid ? '#d3ea78' : Y; c.save(); c.translate(b.x, b.y); c.rotate(b.age * 20); c.fillRect(-2.6, -2.6, 5.2, 5.2); c.restore(); continue; }
      const wet = wetAll || b.acid, col = b.tracer ? '#ffd38a' : wet ? '#d3ea78' : b.src === 'split' ? light(tint('split'), .45) : Y; 
      if (b.giant && !g.heavy && !g.lodge) { const L = 26 * clamp(b.age * 9); c.strokeStyle = alpha(Y, .12); c.lineWidth = b.r * 1.7; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x - b.vx * L, b.y - b.vy * L); c.stroke(); boulder(c, b.x, b.y, b.r, b.age * 7 * (b.vx < 0 ? -1 : 1)); } else if (b.path) { this.pin(c, b, col, b.d < 70 ? 2 : 0); } else if (g.heavy) this.slug(c, b, col); else {
        const heat = g.gain ? hotness(b) : 0, L = (g.gain ? 34 + heat * 46 : g.reach ? clamp(30 - b.dist * .05, 8, 30) : clamp(b.sp * .034, 14, 30)) * clamp(b.age * 9), body = heat ? mix(this.Z.light ? '#6a4a30' : '#fbf3e2', HOT, heat) : col; if (heat && !this.Z.light) this.scene.halo(c, b.x, b.y, 26 + heat * 40, HOT, .22 + heat * .35);
        c.strokeStyle = alpha(heat ? body : Y, .24 + heat * .2); c.lineWidth = b.r * 1.7; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x - b.vx * L, b.y - b.vy * L); c.stroke(); if (g.gain) { c.strokeStyle = alpha(body, .3); c.lineWidth = b.r * .8; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x - b.vx * L * 1.7, b.y - b.vy * L * 1.7); c.stroke(); }
        if (b.bank > 0) { c.strokeStyle = alpha(light(tint('bank'), .2), clamp(.35 + b.bank * .3)); c.lineWidth = 2; c.beginPath(); c.arc(b.x, b.y, b.r + 3 + Math.min(4, b.bank), 0, TAU); c.stroke(); } if (b.lifted) { c.strokeStyle = alpha(HOT, .8); c.lineWidth = 1.8; c.beginPath(); c.arc(b.x, b.y, b.r + 2.4, 0, TAU); c.stroke(); }
        if (b.tip && b.pierce > 0) { const a = Math.atan2(b.vy, b.vx); c.save(); c.translate(b.x, b.y); c.rotate(a); c.fillStyle = body; c.beginPath(); c.moveTo(b.r * 2.1, 0); c.lineTo(-b.r, -b.r * 1.05); c.lineTo(-b.r, b.r * 1.05); c.fill(); c.restore(); c.globalAlpha = 1; continue; }
        const faint = g.reach ? w.s.far + (1 - w.s.far) * clamp(1.5 - b.dist / 330, .35, 1) : 1; c.globalAlpha *= faint; c.fillStyle = body; c.beginPath(); c.arc(b.x, b.y, b.r * (g.reach ? .7 + .3 * faint : 1), 0, TAU); c.fill(); if (g.gain) { c.strokeStyle = alpha(this.Z.bg, .5); c.lineWidth = 1.6; const a = b.x * .05; c.beginPath(); c.arc(b.x, b.y, b.r * .58, a, a + 2.4); c.stroke(); }
        if (g.gain && w.veers > 0 && !b.twin) { c.strokeStyle = alpha(Y, .55); c.lineWidth = 1.4; for (let i = 0; i < w.veers; i++) { const a = this.t * 3 + i / w.veers * TAU; c.beginPath(); c.arc(b.x, b.y, b.r + 7, a, a + 1.1); c.stroke(); } } }
      c.globalAlpha = 1;
    }
  }
  // a ball that is done doesn't blink out: home, it is reeled into the gun; worn out, it shrinks away on its last step
  parting(w, c, dt) {
    if (this.of !== w) { this.of = w; this.out = new Set(); this.gone = []; } const now = new Set(w.shots), g = w.gun;
    for (const b of this.out) if (!now.has(b) && !b.drill && !(b.gun && (g.lodge || g.heavy))) this.gone.push({ b, x: b.x, y: b.y, r: b.r, home: (b.y < 6 || b.reel) && !b.shard, t: 0, col: g.gain ? mix(this.Z.light ? '#6a4a30' : '#fbf3e2', HOT, hotness(b)) : w.s.acid > 0 || b.acid ? '#d3ea78' : b.src === 'split' ? light(tint('split'), .45) : this.you }); this.out = now;
    for (const q of this.gone) { q.t += dt; const b = q.b, k = clamp(q.t / (q.home ? .3 : .24)), e = q.home ? ease.io(k) : ease.out(k), x = q.home ? lerp(q.x, RIG.x, e) : q.x + b.vx * 12 * e, y = q.home ? lerp(q.y, RIG.y + 4, e) - Math.sin(k * Math.PI) * 7 : q.y + b.vy * 12 * e, r = q.r * (q.home ? 1 - .72 * e : 1 - e); c.globalAlpha = q.home ? clamp((1 - k) * 4) : 1 - k * .6; if (b.giant) boulder(c, x, y, r, b.age * 7 + q.t * 5); else { c.fillStyle = q.col; c.beginPath(); c.arc(x, y, Math.max(.1, r), 0, TAU); c.fill(); } } c.globalAlpha = 1; this.gone = this.gone.filter(q => q.t < (q.home ? .3 : .24));
  }
  // iron: heavy, dull, turning over as it goes
  slug(c, b, col) { const L = clamp(b.sp * .05, 10, 58); c.strokeStyle = alpha(this.you, .16); c.lineWidth = b.r * 1.8; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x - b.vx * L, b.y - b.vy * L); c.stroke(); steel(c, b.x, b.y, b.r); const a = b.x * .06 + b.y * .02; c.strokeStyle = col === this.you ? 'rgba(20,18,30,.55)' : col; c.lineWidth = 2; c.beginPath(); c.arc(b.x, b.y, b.r * .66, a, a + 1.9); c.stroke(); }
  // a needle keeps its thread to the gun: that is how it comes home
  // The row leaves the gun as one and closes up again on the way in
  // needles lie on top of blasts and lightning, or one that is in the middle of it seems to be gone. Close to the gun they come out from under it
  needles(w, c) { c.lineCap = 'round'; for (const b of w.shots) if (b.path && !b.shard && b.d >= 70) this.pin(c, b, b.tracer ? '#ffd38a' : w.s.acid > 0 || b.acid ? '#d3ea78' : this.you, 1); }
  // what: 0 only the thread, 1 only the needle, 2 both
  pin(c, b0, col, what = 2) { const [sx, sy] = b0.path[0], near = d => { const k = clamp(d / 80); return 1 - k * (2 - k); }, e = b0.ret ? near(b0.out) * (1 - clamp(b0.u * 6)) : near(b0.d), b = { ...b0, x: b0.x + (RIG.x - sx) * e, y: b0.y + (RIG.y - sy) * e }, L = b.ret ? 17 + 9 * clamp(b.u * 6) : 17; if (b.stuck) { const q = Math.sin(b.st * 62) * .17 * Math.exp(-b.st * 13), C = Math.cos(q), S = Math.sin(q); [b.vx, b.vy] = [b.vx * C - b.vy * S, b.vx * S + b.vy * C]; } if (!b.shard && what !== 1) { c.strokeStyle = alpha(this.you, b.stuck ? .3 : .16); c.lineWidth = 1; c.beginPath(); if (b.ret) { const k = ease.out(clamp(b.u * 4.5)); c.moveTo(RIG.x, RIG.y); if (k < 1) for (let i = 0; i * 4 < b.out && b0.path[i]; i += 3) { const f = near(i * 4), p = b0.path[i], q = i * 4 / b.out; c.lineTo(lerp(p[0] + (RIG.x - sx) * f, lerp(RIG.x, b.x, q), k), lerp(p[1] + (RIG.y - sy) * f, lerp(RIG.y, b.y, q), k)); } }      // the slack thread snaps tight
      else for (let i = 0; i * 4 < b0.d && b0.path[i]; i += 3) { const f = near(i * 4), p = b0.path[i]; c.lineTo(p[0] + (RIG.x - sx) * f, p[1] + (RIG.y - sy) * f); } c.lineTo(b.x, b.y); c.stroke(); } if (!what) return; if (b.ret) { const a = Math.atan2(b.oy, b.ox); let z = Math.atan2(-b.vy, -b.vx) - a; z = Math.atan2(Math.sin(z), Math.cos(z)); const q = a + z * ease.io(clamp(b.u * 4)); b.vx = Math.cos(q); b.vy = Math.sin(q); } const s = b.r / 3.4, line = (w, from, to) => { c.lineWidth = w * s; c.beginPath(); c.moveTo(b.x + b.vx * from, b.y + b.vy * from); c.lineTo(b.x - b.vx * to, b.y - b.vy * to); c.stroke(); }; c.strokeStyle = this.Z.light ? 'rgba(255,250,240,.6)' : 'rgba(16,10,18,.5)'; line(5.2, 2, L); line(3.2, 8, 0); c.strokeStyle = col; line(3, 2, L); line(1.4, 8, 0); if (b.stuck) { c.fillStyle = col; c.beginPath(); c.arc(b.x - b.vx * L, b.y - b.vy * L, 2.4, 0, TAU); c.fill(); } }
  // the light: a white line with warmth round it, and a glow where it lands
  light(w, c) {
    const q = w.ray, Z = this.Z, B = w.beam(q.a), wet = w.s.acid > 0, W = wet ? '#c9e06a' : '#ffcf8a', core = Z.light ? '#8a4a12' : '#fffaf0', run = (P, k) => { c.lineJoin = 'round'; const f = 1 + Math.sin(this.t * 61) * .06, wide = w.s.m.wide ? 1.7 : 1; for (const [lw, col] of [[15 * wide, alpha(W, .13)], [7 * wide, alpha(W, .4)], [2.6, core]]) { c.strokeStyle = col; c.lineWidth = lw * k * f; c.beginPath(); P.forEach(p => c.lineTo(...p)); c.stroke(); } };
    if (!q.on) { this.dots(c, B.pts, .5); return; } const all = [[B, 1], ...w.forks(B).map(f => [f, .55])]; for (const [f, k] of all) { run(f.pts, k); for (const m of f.met) { if (m.wall) continue; this.scene.halo(c, m.x, m.y, 34 * k, W, .7); c.fillStyle = core; c.beginPath(); c.arc(m.x, m.y, 4.5 * k + Math.sin(this.t * 40) * .8, 0, TAU); c.fill(); if (Math.random() < .5) { const a = Math.atan2(m.ny, m.nx) + (Math.random() - .5) * 2; this.bit({ x: m.x, y: m.y, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120, g: 260, life: .3, r: 1.5, color: W }); } } }
  }
  dots(c, P, o = .9) { let d = this.t * 34 % 13 - 13, total = 0; c.fillStyle = this.you; for (let i = 1; i < P.length; i++) { const [x0, y0] = P[i - 1], [x1, y1] = P[i], L = Math.hypot(x1 - x0, y1 - y0); while (d < L) { if (d >= 0 && total + d > 26) { const q = d / L, k = clamp(1 - (total + d) / 1050); c.globalAlpha = k * o; c.beginPath(); c.arc(x0 + (x1 - x0) * q, y0 + (y1 - y0) * q, 1 + 1.4 * k, 0, TAU); c.fill(); } d += 13; } d -= L; total += L; } c.globalAlpha = 1; }
  aim(g, w, c, dt) {
    const A = g.aim, G = w.gun, on = A && A.on && w.state === 'aim' ? 1 : 0; if (!on) return; if (A.ok) this.path = G.lodge ? w.lanes(A.a, A.L, A.h, [0])[0] : w.trace(A.a, w.s.see); const T = this.path; if (!T) return; const P = T.pts, [ex, ey] = P[P.length - 1];
    if (G.fan) { const fan = G.fan[0] + (G.fan[1] - G.fan[0]) * clamp(A.f), far = 330 - 150 * (1 - clamp(A.f)), k = clamp(A.f); c.fillStyle = alpha(this.you, .07 + .1 * k); c.beginPath(); c.moveTo(RIG.x, RIG.y); c.arc(RIG.x, RIG.y, far, A.a - fan / 2, A.a + fan / 2); c.fill(); c.strokeStyle = alpha(this.you, .55); c.lineWidth = 1.6; for (const q of [-.5, .5]) { const a = A.a + q * fan; c.beginPath(); c.moveTo(RIG.x + Math.cos(a) * 26, RIG.y + Math.sin(a) * 26); c.lineTo(RIG.x + Math.cos(a) * far, RIG.y + Math.sin(a) * far); c.stroke(); } if (!A.ok) return; this.dots(c, w.s.see ? P : [P[0], P[1]], .7); if (w.s.see) for (const q of [-.5, .5]) this.dots(c, w.trace(A.a + q * fan, w.s.see).pts, .5); return; }
    if (G.lodge) { this.lanes(w, A, c); return; } this.dots(c, P, A.ok ? .9 : .25); if (w.s.m.mirror && A.ok && Math.abs(A.a - Math.PI / 2) > .03) this.dots(c, w.trace(Math.PI - A.a, w.s.see).pts, .5); c.globalAlpha = .9; c.strokeStyle = this.you; c.lineWidth = 1.8; { c.beginPath(); c.arc(ex, ey, Math.max(5, G.r * w.s.size + 1), 0, TAU); c.stroke(); if (G.heavy) { const L = T.on?.length ? T.on : [[ex, ey]]; for (let i = 0; i < L.length - 1; i++) { c.beginPath(); c.arc(...L[i], G.r + 1, 0, TAU); c.stroke(); } c.globalAlpha = .28; c.setLineDash([3, 5]); c.beginPath(); c.arc(...L[0], SHOCK * w.s.ring, 0, TAU); c.stroke(); c.setLineDash([]); } } c.globalAlpha = 1;
  }
  // a row of needles, each along its own line:
  // bright as far as every needle gets for certain, faint beyond: how far on it flies depends on what breaks on the way
  lanes(w, A, c) {
    const Y = this.you, k = A.ok ? 1 : .3, go = (P, a, lw) => { if (P.length < 2) return; c.strokeStyle = a; c.lineWidth = lw; c.beginPath(); for (const p of P) c.lineTo(p[0], p[1]); c.stroke(); }; c.lineCap = 'round'; c.lineJoin = 'round';
    for (const T of w.lanes(A.a, A.L, A.h)) { const P = T.pts, n = Math.min(P.length, Math.max(2, T.sure)), G = c.createLinearGradient(P[0][0], P[0][1], P[n - 1][0], P[n - 1][1]); G.addColorStop(0, alpha(Y, 0)); G.addColorStop(.15, alpha(Y, .62 * k)); G.addColorStop(1, alpha(Y, .62 * k)); go(P.slice(0, n), G, 1.4); go(P.slice(n - 1), alpha(Y, .2 * k), 1.1); }
  }
  // the line: rock that reaches it costs a shield, so the shields hang on it
  shield(i, n) { return [X1 - 8 - (n - 1 - i) * Math.min(18.5, 122 / n), -11]; }
  line(g, w, c, dt) {
    const run = g.run, Z = this.Z, V = this.vb, near = w.state === 'aim' && (!w.boss ? [...w.rocks.values()].some(r => r.cells.some(q => q[1] === w.top)) : [...w.rocks.values()].some(r => r.cells.some(q => q[1] === w.top)) || w.body?.some(s => s.part !== 'plate' && (s.pts ? s.y0 : s.a ? Math.min(s.a[1], s.b[1]) - s.r : s.y - s.r) < 44)), hit = this.lineHit, red = BAD(Z);
    this.nearK = lerp(this.nearK || 0, near ? 1 : 0, 1 - Math.pow(.004, dt)); const a = this.nearK * (.55 + .45 * Math.sin(this.t * 6)); if (a > .02 || hit) { const G = c.createLinearGradient(0, 0, 0, 46); G.addColorStop(0, alpha(red, Math.min(.75, .42 * a + hit * .7))); G.addColorStop(1, alpha(red, 0)); c.fillStyle = G; c.fillRect(X0, 0, X1 - X0, 46); }
    if (this.dead) { const k = clamp(this.dead / .75), a = ease.out(k) * 1.15 + Math.sin(this.dead * 13) * .1 * (1 - k); c.fillStyle = red; for (const q of [1, -1]) { c.save(); c.translate(q > 0 ? X0 : X1, 0); c.rotate(a * q); c.fillRect(q > 0 ? 0 : -(X1 - X0) / 2, -1.6, (X1 - X0) / 2, 3.2); c.restore(); } }      // broken in the middle, each half hanging from its wall
    else { c.fillStyle = this.nearK > .3 || hit > .1 ? red : alpha(this.fg, .5); c.fillRect(X0, -1.2 - hit * 2, X1 - X0, 2.4 + hit * 4); } for (const x of [X0, X1 - 3]) c.fillRect(x, -7, 3, 14);
    const N = w.s.hull, gap = Math.min(18.5, 122 / N); for (let i = 0; i < N; i++) { const [x, y] = this.shield(i, N), on = i < w.hull, last = i === w.hull - 1 || i === w.hull; c.save(); c.translate(x, y); const p = last ? 1 + this.hullPop * .8 : 1; c.scale(p, p); const h = Math.min(7.2, gap / 2 - 1.6); c.beginPath(); c.moveTo(-h, -7.5); c.lineTo(h, -7.5); c.lineTo(h, .8); c.lineTo(0, 7.5); c.lineTo(-h, .8); c.closePath(); if (on) { c.fillStyle = w.hull === 1 ? red : this.fg; c.fill(); c.fillStyle = 'rgba(20,10,20,.16)'; c.beginPath(); c.moveTo(0, -7.5); c.lineTo(h, -7.5); c.lineTo(h, .8); c.lineTo(0, 7.5); c.fill(); } else { c.strokeStyle = alpha(this.fg, .38); c.lineWidth = 1.4; c.stroke(); } c.restore(); }
  }
  // over the abilities you carry: fills as you break rock, and what you break falls into it. Full, and you choose another
  bar(g, w, c, dt) {
    const run = g.run, k = clamp(run.owed > 0 ? 1 : run.xp / xpNeed(run.level)); this.xpShown = k < this.xpShown - .02 && !this.lvlPop ? k : lerp(this.xpShown, k, 1 - Math.pow(.002, dt)); const p = this.lvlPop, f = p > .45 ? 1 : this.xpShown, y = this.barY = (this.dock - this.oy) / this.s + 8, x1 = X1 - 17, col = this.Z.light ? '#8a4f10' : '#ffd38a', H = 5 + p * 3; this.barX = lerp(X0, x1, f); this.fed = Math.max(0, (this.fed || 0) - dt * 5);
    c.fillStyle = alpha(this.fg, .15); c.beginPath(); c.roundRect(X0, y - 2.5, x1 - X0, 5, 2.5); c.fill(); if (f > .012) { const n = Math.max(5, (x1 - X0) * f); if (!this.Z.light && (p || this.fed)) this.scene.halo(c, X0 + n, y, 16 + p * 40, col, .5 * Math.max(p, this.fed)); c.fillStyle = mix(col, '#ffffff', Math.max(p, this.fed * .5) * .6); c.beginPath(); c.roundRect(X0, y - H / 2, n, H, H / 2); c.fill(); }
    // a bar that is not empty at the start says why
    if (run.shop.prime && !run.n.turns && w.state === 'aim' && !run.owed) type(c, 'Running start', X0, y - 11, 13.5, alpha(this.fg, .8), 550, 'n', 'left');
    // what it fills toward: a card
    const s = 1 + p * .5; c.save(); c.translate(X1 - 6, y); c.scale(s, s); c.rotate(.14); c.beginPath(); c.roundRect(-5.2, -6.5, 10.4, 13, 2); if (p > .1 || f > .985) { c.fillStyle = col; c.fill(); } else { c.strokeStyle = alpha(this.fg, .6); c.lineWidth = 1.4; c.stroke(); } c.restore();
    for (const [x, q, r] of this.motes) { c.fillStyle = col; c.beginPath(); c.arc(x, q, r, 0, TAU); c.fill(); } this.motes.length = 0;
  }
  // the run is over: the cable parts, the gun falls past everything into the dark, and its lamp goes with it. Then what happened, in words
  lost(g, w, c) {
    const t = this.dead, T = Math.max(0, t - .2), y = RIG.y + 620 * T * T, x = RIG.x + Math.sin(T * 2.2) * 12, k = clamp(t / 1.15), D = this.d, s = this.s, X = (x * s + this.ox) * D, Y = (y * s + this.oy) * D, R = lerp(900, 70, ease.out(k)) * s * D, G = c.createRadialGradient(X, Y, 0, X, Y, R), a = clamp(t / .5) * .9;
    G.addColorStop(0, 'rgba(10,8,14,0)'); G.addColorStop(.35, `rgba(10,8,14,${a * .3 * k})`); G.addColorStop(1, `rgba(10,8,14,${a})`); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = G; c.fillRect(0, 0, this.vw * D, this.vh * D); c.setTransform(D * s, 0, 0, D * s, this.ox * D, this.oy * D);
    const top = -this.oy / s, up = lerp(RIG.y - 18, top - 30, ease.io(clamp(T / .5))), sn = Math.sin(t * 34) * 9 * clamp(T * 8) * (1 - clamp(T / .5)); c.strokeStyle = this.you; c.lineWidth = 1.6; c.lineCap = 'round'; if (up > top) { c.beginPath(); c.moveTo(180, top); c.quadraticCurveTo(180 + sn, (top + up) / 2, 180 - sn * .6, up); c.stroke(); }
    if (y < this.vh / s + 60) { this.scene.halo(c, x, y, 74, '#ffdca0', .5 * (1 - clamp(T / 1.1))); c.save(); c.translate(x, y); c.rotate(T * T * 1.9); if (T) { c.strokeStyle = '#fbf3e2'; c.beginPath(); c.moveTo(0, -18); c.quadraticCurveTo(-4 - T * 14, -34, 3, -46 - T * 10); c.stroke(); } rig(c, run_gun(g), { k: 0, off: T > .5 }); c.restore(); }
    const f = ease.out(clamp((t - .75) / .4)); if (f > 0) { const m = F * .4 + (1 - f) * 10; type(c, 'Run over', X0 + 8, m, 46, alpha('#fbf3e2', f), 600, 'e'); type(c, g.run.by || 'Rock reached the line.', X0 + 9, m + 29, 18, alpha('#fbf3e2', f * .8), 450); }
  }
  rig(g, w, c, dt) {
    if (this.dead) return;
    const A = g.aim, a = A && A.on && A.ok ? A.a : w.state === 'fly' && w.mag.length ? w.aim : Math.PI / 2, top = -this.oy / this.s; this.ang = lerp(this.ang, a, 1 - Math.pow(w.state === 'fly' ? .00001 : .0004, dt)); const k = this.kick * this.kick * 6, x = RIG.x - Math.cos(this.ang) * k, y = RIG.y - Math.sin(this.ang) * k - this.wave * 0; c.strokeStyle = this.you; c.lineWidth = 1.6; c.beginPath(); c.moveTo(180, top); c.lineTo(180, y - 18); c.stroke();
    c.save(); c.translate(x, y); c.rotate(this.ang - Math.PI / 2); rig(c, run_gun(g), { k: w.ray?.on ? 1 : this.kick, off: w.state === 'fly' }); c.restore();
    const U = this.gunUp; if (U) { U.t += dt; const k = U.t, o = clamp(k * 6) * clamp((2.6 - k) * 2.5), q = clamp(k / .7); if (k > 2.6) this.gunUp = null; else { if (q < 1) { c.strokeStyle = alpha('#e2b981', 1 - q); c.lineWidth = 3 * (1 - q) + .5; c.beginPath(); c.arc(RIG.x, RIG.y, 18 + 26 * ease.out(q), 0, TAU); c.stroke(); } type(c, 'Level ' + U.l, RIG.x + 30 + 8 * ease.out(clamp(k * 4)), RIG.y + 5, 15.5, alpha(this.Z.light ? '#8a4f10' : '#ffd38a', o), 620, 'n'); } }
    // what is left to fire: a count, or pips for lobs and turns, or how much light
    const G = w.gun, X1l = RIG.x - 32, Y1 = RIG.y, fly = w.state === 'fly'; if (w.state === 'dead') return; const pips = (n, all, r) => { for (let i = 0; i < all; i++) { c.beginPath(); c.arc(X1l - i * (r * 2 + 5), Y1, r, 0, TAU); if (i < n) { c.fillStyle = this.fg; c.fill(); } else { c.strokeStyle = alpha(this.fg, .45); c.lineWidth = 1.3; c.stroke(); } } };
    if (G.light) { const k = w.ray ? clamp(w.ray.left / w.ray.all) : fly ? 0 : 1; c.fillStyle = alpha(this.fg, .2); c.beginPath(); c.roundRect(X1l - 46, Y1 - 2.5, 50, 5, 2.5); c.fill(); if (k > .02) { c.fillStyle = '#ffd38a'; if (this.Z.light) c.fillStyle = '#a8691c'; c.beginPath(); c.roundRect(X1l + 4 - 50 * k, Y1 - 2.5, 50 * k, 5, 2.5); c.fill(); } }
    else if (G.lobs) pips(fly ? w.left - 1 + (w.ammo > 0 ? 1 : 0) : w.left || w.s.lobs, w.s.lobs, 5); else if (G.turns) pips(fly ? w.veers : w.s.turns, w.s.turns, 3.6); else { const n = fly ? w.ammo : w.s.n; if (fly && !n && w.s.m.round) pips(w.flips, 1, 3.6); if (n > 0) type(c, '×' + n, X1l, Y1 + 5, 15.5, alpha(this.fg, .9), 600, 'n', 'right'); }
  }

  // ---------------------------------------------------------- guardians
  guardian(w, c, dt) {
    const b = w.boss, Z = this.Z = zoneAt(w.gen.zone), q = (a, z, p) => lerp(a, z, 1 - Math.pow(p, dt)); let V = this.vb; if (!V || V.id !== b.id) V = this.vb = { id: b.id, y: b.y + 260, gx: b.gx, s: (b.s || 0) - 420, a: b.a, spin: b.spin, show: b.roots?.map(() => 0), lag: [] };
    const { y, gx, s, a, spin, show, lag } = V, was = { x: V.x, face: V.face, turnway: V.turnway, at: V.at, split: V.split }; this.bossIn = Math.min(1, this.bossIn + dt * 1.1); Object.assign(V, b, { y: q(y, b.y, this.bossIn < 1 ? .012 : .003), gx: b.gx === undefined ? undefined : q(gx, b.gx, .002), a: a + Math.atan2(Math.sin(b.a - a), Math.cos(b.a - a)) * (1 - Math.pow(.004, dt)), spin: q(spin, b.spin, .01), lag });
    if (b.roots) V.show = b.roots.map((r, i) => q(show?.[i] ?? 0, r.hp.length, .01)); if (b.seg) { V.s = q(s, b.s, .02); for (let i = 0; i < b.seg.length; i++) lag[i] = q(lag[i] || 0, 0, .01); V.show = V.s; }
    V.x = q(was.x ?? b.x, b.x, .01); V.face = q(was.face ?? b.dir, b.dir, .001); V.turnway = q(was.turnway ?? b.dir, b.dir, .02); if (b.id === 'swell') { V.at = b.bits.map((k, i) => { const p = was.at?.[i] || (i ? was.split : null) || [k.x, V.y]; return [q(p[0], k.x, .008), q(p[1], k.y, .008)]; }); }
    if (b.hp <= 0) return; const t = this.t, aim = w.state === 'aim', dark = '#f7ecd8', heat = b.pips ? (4 - b.pips) / 3 * .8 + .2 * (b.pips === 1 ? .5 + .5 * Math.sin(t * 7) : 0) : 0;
    // what feeds the garnet
    if (b.id === 'garnet') for (const r of w.rocks.values()) if (r.kind === 'grow' && w.seen(r)) { let [x0, y0] = w.mid(r); const D = Math.hypot(V.x - x0, V.y - y0) || 1; x0 += (V.x - x0) / D * 25; y0 += (V.y - y0) / D * 25; const mx = (x0 + V.x) / 2, my = (y0 + V.y) / 2 + 26; c.lineCap = 'round'; for (const [lw, f] of [[7, alpha(ACID, .22)], [2.2, alpha(LEAF, .8)]]) { c.strokeStyle = f; c.lineWidth = lw; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, V.x, V.y); c.stroke(); } for (let i = 0; i < 3; i++) { const u = (t * .8 + i / 3) % 1, v = 1 - u; c.fillStyle = '#eef6bd'; c.beginPath(); c.arc(v * v * x0 + 2 * v * u * mx + u * u * V.x, v * v * y0 + 2 * v * u * my + u * u * V.y, 2.8, 0, TAU); c.fill(); } }
    form(c, V, { t, plan: aim, hurt: (this.bossJolt || 0) * .8, hp: b.hp / b.max, heat });
    if (b.plates) for (let i = 0; i < b.plates; i++) { const o = V.spin + i / b.plates * TAU; c.save(); c.translate(V.x + Math.cos(o) * (b.r + 30), V.y + Math.sin(o) * (b.r + 30)); plate(c, b.pull > 0 ? 1 : -1, t); c.restore(); } if (b.id === 'centre' && b.pull) for (let i = 0; i < 2; i++) { const k = ((t * .55 * -b.pull + i * .5) % 1 + 1) % 1; c.strokeStyle = alpha(this.fg, .3 * Math.sin(k * Math.PI)); c.lineWidth = 1.6; c.beginPath(); c.arc(V.x, V.y, b.r + 18 + k * 44, 0, TAU); c.stroke(); }
    // its strength: a figure, like on any rock, in the place its body has for one. The leviathan carries one on every bone
    const n = num(b.hp); if (b.seg) { b.seg.forEach((h, i) => { let [x, y, a] = road(V.s - i * LINK - (lag[i] || 0)); if (x < X0 + 4) return; const n = num(h), hot = t - (b.hot?.[i] ?? -9) < .1; if (!i) { const f = Math.cos(a) < -.001 ? -1 : 1; x -= Math.cos(a) * 12 + Math.sin(a) * -2 * f; y -= Math.sin(a) * 12 - Math.cos(a) * -2 * f; } type(c, n, x, y + 4.5, n.length > 3 ? 10.5 : 12.5, hot ? '#a33a22' : '#2b2a26', 720, 's', 'center'); }); return; }
    if (b.bits) { b.bits.forEach((k, i) => { if (!(k.hp > 0)) return; const n = num(k.hp), [x, y, room] = b.id === 'swell' ? [...V.at[i], k.r * .86] : b.id === 'arch' ? [stoneMid(i)[0], V.y + stoneMid(i)[1], 34] : [HOLES[i], V.y + 1, 40], z = Math.min(b.id === 'swell' ? k.r * .5 : 19, room / n.length * 1.72); type(c, n, x, y + z * .36 + (this.bossJolt || 0) * .8, z, b.id === 'arch' ? '#2a1638' : dark, 720, 's', 'center'); }); return; }
    const jolt = this.bossJolt || 0, [X, Y, room] = { root: [V.x, V.y - 3, 44], fault: [V.gx, V.y + 62, 54], garnet: [V.x, V.y - 1 + jolt * 1.2 + Math.sin(t * 1.2) * 1.5, 50], plume: [V.x, V.y - 13, 60], dynamo: [180 + b.live * 118, V.y + 15 + jolt * 1.2, 50], nautilus: [V.x - V.face * 7, V.y + 1 + jolt * 1.4, 32], egg: [V.x, V.y + jolt, 30], eddy: [V.x, V.y + jolt, 36], centre: [V.x, V.y + jolt * 1.2, b.phase === 2 ? 52 : 66] }[b.id], sz = Math.min(25, room / n.length * 1.72);
    if (b.id !== 'nautilus' || Math.abs(V.face) > .6) type(c, n, X, Y + sz * .36, sz, dark, 720, 's', 'center');
    // the plume: turns left until it blows, and its lower edge cooling as you hit it
    if (b.pips) { const cool = clamp(b.took / b.need); for (let i = 0; i < 4; i++) { c.fillStyle = i < b.pips ? cool >= 1 ? '#a9e0e4' : b.pips === 1 ? '#fff0c0' : dark : 'rgba(230,160,124,.25)'; c.beginPath(); c.arc(X - 15 + i * 10, V.y + 7, 2.9, 0, TAU); c.fill(); } if (cool > .02) { c.strokeStyle = '#a9e0e4'; c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(X - 68 * cool, V.y + 19.5); c.lineTo(X + 68 * cool, V.y + 19.5); c.stroke(); } }
  }

  // small portraits for the field guide
  portraits(root) {
    const Zi = { rock: 0, deep: 0, geode: 0, gas: 1, slab: 2, grow: 3, vent: 4, float: 5, pole: 5 }; for (const cv of root.querySelectorAll('canvas[data-k]')) { const k = cv.dataset.k, c = cv.getContext('2d'); if (!k) { this.blank(c, 0); continue; } const Z = zoneAt(Zi[k]), r = { id: 2, cells: [[0, 0]], kind: k === 'deep' ? 'rock' : k, deep: k === 'deep', tri: 0, hp: 24, max: 24, pips: 3, jolt: 0 }; if (k === 'grow') { c.scale(2.75, 2.75); c.translate(6.5, 11.5); } else { c.scale(3, 3); c.translate(4, 3); } const sp = sprite(r, Z, this.s * this.d); c.drawImage(sp.sh, -PAD * 2, -PAD * 2); { const v = Object.create(this); v.t = 1; v.outside(c, { rev: 1, turn: 0, at: (x, y) => k === 'grow' && y >= 0, room: () => [] }, r, sp, 0); } c.drawImage(sp.cv, -PAD, -PAD, sp.W, sp.H); if (k === 'vent') { const v = Object.create(this); v.t = 1; v.lava(c, r, sp); } const v = Object.create(this); v.t = 1; v.face(c, r, sp, Z); }
    root.querySelectorAll('canvas[data-b]').forEach(cv => { const i = cv.dataset.b, c = cv.getContext('2d'); if (i === '') { this.blank(c, 1); return; } const Z = ZONES[cv.dataset.z]; c.beginPath(); c.roundRect(0, 0, 168, 168, 26); c.fillStyle = Z.sky[1]; c.fill(); c.clip(); c.translate(84, 84); likeness(c, i); });
  }
  blank(c, round) { c.strokeStyle = '#3a3e47'; c.lineWidth = 5; c.setLineDash([9, 11]); c.beginPath(); round ? c.arc(84, 84, 66, 0, TAU) : c.roundRect(10, 10, 148, 148, 30); c.stroke(); }

  // ---------------------------------------------------------- consequences
  effects(w, c, dt, over) {
    const Y = this.you, Z = this.Z; for (const f of this.fx) {
      const top = ['fly', 'erupt', 'ring', 'arc', 'limb', 'feed', 'shatter', 'burst', 'wire'].includes(f.k); if (top !== over) continue; f.t += dt; const k = clamp(f.t / f.life), o = 1 - k; c.lineCap = 'round';
      if (f.k === 'burst') { const R = f.R * ease.out(k), col = f.how === 'gas' ? '#fff3dc' : ['blast', 'fuse', 'depth', 'flare', 'flash', 'point'].includes(f.how) ? '#ffb877' : f.how === 'chain' ? '#d9c9b4' : Z.rock; if (!Z.light) this.scene.halo(c, f.x, f.y, f.R * 1.7, col, .5 * o * o); c.fillStyle = alpha(col, .42 * o * o); c.beginPath(); c.arc(f.x, f.y, R, 0, TAU); c.fill(); c.strokeStyle = alpha(col, o); c.lineWidth = 5 * o + .5; c.stroke(); }
      if (f.k === 'ring') { c.strokeStyle = alpha(f.col || Y, o); c.lineWidth = 7 * o + .5; c.beginPath(); c.arc(f.x, f.y, f.R * ease.out(k), 0, TAU); c.stroke(); }
      if (f.k === 'arc') { const V = Z.light ? '#8a5a10' : '#ffe59a', n = 7; const P = [[f.x, f.y]]; for (let i = 1; i < n; i++) { const q = i / n, m = Math.sin(f.seed + i * 9.1 + Math.floor(f.t * 30) * 3) * 11; P.push([lerp(f.x, f.x1, q) + m, lerp(f.y, f.y1, q) - m * .6]); } P.push([f.x1, f.y1]); c.lineJoin = 'round'; for (const [lw, col] of [[9, alpha(V, o * .28)], [3.4, alpha(V, o)], [1.3, alpha('#ffffff', o)]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (const p of P) c.lineTo(...p); c.stroke(); } if (!Z.light) this.scene.halo(c, f.x1, f.y1, 34, '#ffe59a', o * .8); c.fillStyle = alpha('#fff6d6', o); c.beginPath(); c.arc(f.x1, f.y1, 5 * o + 1, 0, TAU); c.fill(); }
      if (f.k === 'thump') { const R = f.R * ease.out(k), col = light(Z.rock, .45); c.strokeStyle = alpha(col, o); c.lineWidth = 6 * o + .5; c.beginPath(); c.ellipse(f.x, f.y, R, R * .62, 0, 0, TAU); c.stroke(); c.fillStyle = alpha(col, .16 * o); c.fill(); }
      if (f.k === 'sink') { c.globalAlpha = o; steel(c, f.x, f.y + k * 5, f.r * (1 - k * .25)); c.globalAlpha = 1; }
      if (f.k === 'wire') { const V = Z.light ? '#5a3a78' : '#f3ecff'; for (const [lw, a] of [[7, .25], [2, 1]]) { c.strokeStyle = alpha(V, o * a); c.lineWidth = lw * o + .4; c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x1, f.y1); c.stroke(); } }
      if (f.k === 'muzzle') { const G = c.createLinearGradient(0, 0, 0, CELL * 3); G.addColorStop(0, alpha('#ffcf96', .6 * o)); G.addColorStop(1, alpha('#ffcf96', 0)); c.fillStyle = G; c.fillRect(X0, 0, X1 - X0, CELL * 3 * ease.out(clamp(k * 2))); }
      if (f.k === 'melt') { const at = f.r.at; if (at) { c.save(); c.translate(at[0], at[1]); c.strokeStyle = alpha(f.col || '#eaf5b4', o); c.lineWidth = 3 * o + .5; const e = 1 + .12 * ease.out(k); c.translate(at[2].w / 2, at[2].h / 2); c.scale(e, e); c.translate(-at[2].w / 2, -at[2].h / 2); c.stroke(at[2].path); c.restore(); } }
      if (f.k === 'thud') { c.strokeStyle = alpha(light(Z.rock, .4), o); c.lineWidth = 3 * o + .5; c.beginPath(); c.ellipse(f.x, f.y, 8 + 26 * ease.out(k), 3 + 6 * ease.out(k), 0, 0, TAU); c.stroke(); }
      if (f.k === 'shatter') { c.strokeStyle = alpha(Y, o); c.lineWidth = 2.2 * o + .4; c.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + h2(i, f.seed), q = 30 * ease.out(k); c.moveTo(f.x + Math.cos(a) * q * .3, f.y + Math.sin(a) * q * .3); c.lineTo(f.x + Math.cos(a + .1) * q * (.8 + h2(i, 3) * .5), f.y + Math.sin(a + .1) * q * (.8 + h2(i, 3) * .5)); } c.stroke(); }
      if (f.k === 'vine') { const q = ease.out(clamp(k * 1.8)), mx = (f.x + f.x1) / 2 + (f.y1 - f.y) * .25, my = (f.y + f.y1) / 2 - (f.x1 - f.x) * .25; c.strokeStyle = alpha(LEAF, clamp(o * 2.4)); c.lineWidth = 4.5; c.beginPath(); c.moveTo(f.x, f.y); for (let u = .1; u <= q + .001; u += .1) { const v = 1 - u; c.lineTo(v * v * f.x + 2 * v * u * mx + u * u * f.x1, v * v * f.y + 2 * v * u * my + u * u * f.y1); } c.stroke(); }
      if (f.k === 'puff') { c.fillStyle = alpha('#ffb27a', o * .7); for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(f.x + (i - 1) * 9, f.y - 22 * ease.out(k) - i % 2 * 5, 4 * o + 1, 0, TAU); c.fill(); } }
      if (f.k === 'limb') { f.dy = (f.dy || 0) + (60 + f.t * 900) * dt; const [mx, my] = f.q[0]; c.save(); c.globalAlpha = clamp(o * 2); c.translate(mx + f.vx * f.t, my + f.dy); c.rotate(f.va * f.t); c.translate(-mx, -my); c.lineCap = 'round'; limb(c, f.q, f.w0, 5); c.restore(); }
      if (f.k === 'star') { c.strokeStyle = alpha(light(tint('facet'), .5), o); c.lineWidth = 2.4; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, q = 5 + 13 * ease.out(k); c.moveTo(f.x + Math.cos(a) * q * .55, f.y + Math.sin(a) * q * .55); c.lineTo(f.x + Math.cos(a) * q, f.y + Math.sin(a) * q); } c.stroke(); }
      if (f.k === 'clang') { c.strokeStyle = alpha(Y, o); c.lineWidth = 2; c.beginPath(); if (f.edge) { c.lineWidth = 3.4 * o + .6; c.moveTo(lerp(f.x, f.x0, ease.out(k)), f.y - 1); c.lineTo(lerp(f.x, f.x1, ease.out(k)), f.y - 1); } else { c.moveTo(f.x - 10 * ease.out(k) - 3, f.y - 3); c.lineTo(f.x + 10 * ease.out(k) + 3, f.y - 3); } c.stroke(); }
      if (f.k === 'wall') { const side = f.x < 40 ? 0 : f.x > 320 ? 1 : 2; c.strokeStyle = alpha(Y, o * .8); c.lineWidth = 2; const n = 4 + 9 * ease.out(k); c.beginPath(); if (side < 2) { const x = side ? X1 + 1 : X0 - 1; c.moveTo(x, f.y - n); c.lineTo(x, f.y + n); } else { c.moveTo(f.x - n, F + 1); c.lineTo(f.x + n, F + 1); } c.stroke(); }
      if (f.k === 'back') { c.strokeStyle = alpha(Y, o); c.lineWidth = 4 * o + 1; c.beginPath(); c.moveTo(f.x - 15, 0); c.lineTo(f.x + 15, 0); c.stroke(); }
      if (f.k === 'feed') { const q = ease.io(k); c.fillStyle = LEAF; c.beginPath(); c.arc(lerp(f.x, f.x1, q), lerp(f.y, f.y1, q) + Math.sin(q * Math.PI) * 16, 5.5 * (1 - q * .4), 0, TAU); c.fill(); }
      if (f.k === 'erupt') { const up = ease.out(clamp(k * 3.4)), fade = clamp((1 - k) * 2.6), y = lerp(f.y, -4, up), n = (f.big ? 66 : 19) * (.8 + .2 * Math.sin(f.t * 40)); const G = c.createLinearGradient(f.x - n * 1.3, 0, f.x + n * 1.3, 0); for (const [o, h, a] of [[0, '#d8452a', 0], [.16, '#e2582f', .55], [.33, '#f28a45', .92], [.5, '#fff0cc', 1], [.67, '#f28a45', .92], [.84, '#e2582f', .55], [1, '#d8452a', 0]]) G.addColorStop(o, alpha(h, a * fade)); c.fillStyle = G; const wob = (u, z) => Math.sin(u * 7 - f.t * 30 + f.seed + z) * n * .09 + Math.sin(u * 17 - f.t * 47 + z) * n * .05; c.beginPath(); for (let i = 0; i <= 16; i++) { const u = i / 16; c.lineTo(f.x - n * (.8 + .5 * u) + wob(u, 0), lerp(f.y, y, u)); } for (let i = 16; i >= 0; i--) { const u = i / 16; c.lineTo(f.x + n * (.8 + .5 * u) + wob(u, 2), lerp(f.y, y, u)); } c.fill(); if (up > .95) { c.fillStyle = alpha('#ffb457', fade * .8); c.beginPath(); c.ellipse(f.x, -2, n * (1.5 + k * 2), 7 * fade + 2, 0, 0, TAU); c.fill(); } }
      if (f.k === 'quake') { const y = lerp(-10, F + 20, ease.soft(k)), col = light(tint('quake'), .3); for (let i = 0; i < 3; i++) { c.strokeStyle = alpha(col, clamp(1.4 - i * .45) * clamp(o * 2)); c.lineWidth = 5 - i * 1.5; c.beginPath(); for (let x = X0; x <= X1; x += 8) c.lineTo(x, y - i * 15 + Math.sin(x * .11 + f.t * 44 + i) * (5 + i)); c.stroke(); } }
      if (f.k === 'fly') { const q = ease.io(k), x = lerp(f.x, this.oreAt[0], q), y = lerp(f.y, this.oreAt[1], q) - Math.sin(q * Math.PI) * 26; this.ore(c, x, y, 7); if (k >= 1) { this.orePop = 1; this.oreIn = (this.oreIn || 0) + (f.v || 0); } }
    } this.fx = this.fx.filter(f => f.t < f.life);
  }
  dust(w, c, dt) {
    const Z = this.Z, map = { you: this.you, ore: ORE(Z), rock: Z.rock, deep: Z.deep, boss: Z.rock }; for (const b of this.bits) {
      b.t += dt; const k = b.t / b.life; if (k >= 1) continue; if (b.mote) { const q = ease.in(clamp(k)); b.x += b.vx * dt * (1 - k); b.y += b.vy * dt * (1 - k); const x = lerp(b.x, this.barX ?? 180, q), y = lerp(b.y, this.barY ?? RIG.y, q); this.motes.push([x, y, b.r * (1 - q * .2)]); if (k > .93) this.fed = 1; continue; }
      b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; c.fillStyle = map[b.color] || b.color; const r = b.r * (1 - k * k); if (b.sq) { c.save(); c.translate(b.x, b.y); c.rotate(b.a); c.beginPath(); c.moveTo(-r * .62, -r * .3); c.lineTo(r * .1, -r * .6); c.lineTo(r * .6, r * .05); c.lineTo(r * .15, r * .55); c.lineTo(-r * .45, r * .4); c.fill(); c.restore(); } else { c.beginPath(); c.arc(b.x, b.y, r, 0, TAU); c.fill(); }
    } this.bits = this.bits.filter(b => b.t < b.life);
  }

  // ---------------------------------------------------------- figures and words
  hud(g, w, c, dt) {
    const run = g.run, Z = this.Z, f = this.fg, top = -this.oy / this.s + this.safeT / this.s, d = w.depth(); this.shown = this.shown === undefined || d < this.shown ? d : lerp(this.shown, d, 1 - Math.pow(.02, dt)); if (d - this.shown < d * .0005) this.shown = d; const [n, u] = metres(this.shown); type(c, n, X0, top + 33, 29, f, 650, 'e'); const nw = c.measureText(n).width; type(c, u, X0 + nw + 5, top + 33, 16, alpha(f, .7), 600);
    const m = [...w.marks].reverse().find(m => m.row <= w.top + 2 && m.m <= d); if (m && this.fact?.m !== m) this.fact = { m, t: 0 }; if (this.fact) { const q = this.fact; q.t += dt; const a = clamp(q.t * 3) * clamp(7.5 - q.t); if (a > 0) this.wrap(c, q.m.s, X0 + 1, top + 51, 112, 13.5, alpha(f, .8 * a), 500, 16); }
    // ore, and the hull that's left
    const R = X1 - 40, os = 17 * (1 + this.orePop * .22), v = String(Math.floor(this.purse(run, dt))); c.font = font(os, 600); const ow = c.measureText(v).width; if (run.ore >= 1) { type(c, v, R, top + 29, os, f, 600, 'n', 'right'); this.ore(c, R - ow - 12, top + 23, 6.2); } this.oreAt = [R - ow - 12, top + 23];
  }
  // the figure is what has arrived. Ore still on its way counts when it gets there; what is simply given runs up
  purse(run, dt) { let on = 0; for (const f of this.fx) if (f.k === 'fly' && f.kind === 'ore' && f.t < f.life) on += f.v || 0; const real = run.ore - on; if (this.oreRun !== run) { this.oreRun = run; this.oreHas = real; } if (Math.abs(real - this.oreHas) <= (this.oreIn || 0) + .01) this.oreHas = real; else this.oreHas = lerp(this.oreHas, real, 1 - Math.pow(.002, dt)); this.oreIn = 0; return this.oreHas + .02; }
  wrap(c, s, x, y, max, size, col, w, lh, al) { c.font = font(size, w); const L = ['']; for (const q of s.split(' ')) { const l = L[L.length - 1]; if (l && c.measureText(l + ' ' + q).width > max) L.push(q); else L[L.length - 1] = l ? l + ' ' + q : q; } L.forEach((l, i) => type(c, l, x, y + i * lh, size, col, w, 'n', al)); return L.length; }
  words(w, c, dt) {
    const T = this.title; if (T) { T.t += dt; const f = this.fg; if (T.t < T.life) { const o = ease.out(clamp(T.t * 3.2)) * (1 - ease.in(clamp((T.t - T.life + .3) / .3))), L = -this.ox / this.s, Wd = this.vw / this.s, h = 66 * o; c.save(); c.fillStyle = f; c.fillRect(L, 64 - h / 2, Wd, h); c.beginPath(); c.rect(L, 64 - h / 2, Wd, h); c.clip(); const z = this.fit(c, T.a, 316, 38, 600, 'e'); type(c, T.a, 180, 64 + z * .35, z, this.Z.bg, 600, 'e', 'center'); c.restore(); } if (T.t > T.life) this.title = null; }
    const C = this.combo; if (C) { C.t += dt; const k = C.t, a = clamp((1.15 - k) * 4), e = .94 + .06 * ease.out(clamp(k * 5)); if (a > 0) { c.save(); c.globalAlpha = a; c.translate(180, F * .26); c.scale(e, e); const s = String(C.n), z = 52 + Math.min(24, C.n), l = 'rocks, your best turn this run'; type(c, s, 0, 0, z, this.fg, 500, 'e', 'center'); type(c, l, 0, 24, 16, alpha(this.fg, .85), 550, 'n', 'center'); c.restore(); } else this.combo = null; }
  }
  // a hint fades right out while you aim, and comes back only if you change your mind
  hints(g, c, dt) {
    const T = this.tips; if (g.hint && !T.some(q => q.h === g.hint)) T.push({ h: g.hint, o: 0 }); for (const q of T) { const want = q.h === g.hint && !g.aim?.on && !this.title && !g.tip && q === T[0]; q.o = clamp(q.o + (want ? dt / .22 : -dt / .16)); q.h.t = want || q.o ? (q.h.t || 0) + dt : 0; } this.tips = T.filter(q => q.h === g.hint || q.o > 0); const up = this.tips.filter(q => q.o > 0); this.says.hidden = !up.length; for (const q of up) this.hint(g, c, q.h, ease.io(q.o));
  }
  finger(g, c, h, a) {
    // a finger showing the gesture this gun wants
    const w = g.world;
    // needles: touch where they should pass, then pull the line round
    if (h.drag === 'thread' && w.state === 'aim') { const k = h.t * .42 % 1, q = ease.io(clamp((k - .16) * 1.7)), S = [112, 236], T = [lerp(S[0], 262, q), lerp(S[1], 330, q)]; c.globalAlpha = clamp(k * 8) * clamp((1 - k) * 6) * a; this.lanes(w, { ...w.constructor.draw(S, T), ok: true }, c); c.fillStyle = this.fg; c.globalAlpha = clamp(k * 8) * clamp((1 - k) * 6) * .5 * a; c.beginPath(); c.arc(S[0], S[1], 3.4, 0, TAU); c.fill(); c.globalAlpha = clamp(k * 8) * clamp((1 - k) * 6) * .9 * a; const z = 1 + .35 * (1 - clamp(k * 9)); c.strokeStyle = this.fg; c.lineWidth = 2; c.beginPath(); c.arc(T[0], T[1], 15 * z, 0, TAU); c.stroke(); c.fillStyle = alpha(this.fg, .3); c.fill(); c.globalAlpha = 1; return; }
    if (h.drag && w.state === 'aim') { const k = h.t * (h.drag === 'sweep' ? .4 : .55) % 1, q = ease.io(clamp(k * 1.5)), p = h.drag === 'far' ? [180 + 26 * q, 90 + 260 * q] : h.drag === 'sweep' ? [180 + 96 * Math.sin((q - .5) * 2.4), 250] : [180 + 74 * Math.sin(q * 1.6), 250 + 40 * q], [x, y2] = p; c.globalAlpha = clamp(k * 6) * clamp((1 - k) * 4) * .9 * a; c.strokeStyle = this.fg; c.lineCap = 'round'; if (h.drag === 'far') { const f = lerp(1.15, .14, q) / 2, a = Math.atan2(y2 - RIG.y, x - RIG.x); c.fillStyle = alpha(this.fg, .14); c.beginPath(); c.moveTo(RIG.x, RIG.y + 24); c.arc(RIG.x, RIG.y, 420, a - f, a + f); c.fill(); } if (h.drag === 'far' || h.drag === 'sweep') { c.lineWidth = h.drag === 'sweep' ? 3 : 2; if (h.drag !== 'sweep') c.setLineDash([2, 9]); c.beginPath(); c.moveTo(RIG.x, RIG.y + 24); c.lineTo(x, y2); c.stroke(); c.setLineDash([]); }
    else { const was = c.globalAlpha; this.dots(c, w.trace(Math.atan2(y2 - RIG.y, x - RIG.x), w.s.see).pts, was); c.globalAlpha = was; }                  // the very line the player will get, stopping where theirs stops
     c.beginPath(); c.arc(x, y2, 15, 0, TAU); c.lineWidth = 2; c.stroke(); c.fillStyle = alpha(this.fg, .3); c.fill(); c.globalAlpha = 1; }
  }
  hint(g, c, h, a) {
    this.finger(g, c, h, a); const w = g.world, e = this.says; if (this.said !== h) { this.said = h; e.textContent = h.s; e.style.background = this.fg; e.style.color = this.Z.bg; e.style.fontSize = 16.5 * Math.min(this.s, 1.25) + 'px'; const H = (e.offsetHeight || 60) / this.s, high = Math.min(...[...w.rocks.values()].map(r => Math.min(...r.cells.map(q => q[1])) - w.top), 9); h.y = w.boss || high * CELL > H + 34 ? 16 : F - H - 14; } e.style.top = Math.round(this.oy + h.y * this.s) + 'px'; e.style.opacity = a;
    if (h.bar) { const k = h.t * .8 % 1; c.strokeStyle = alpha(this.Z.light ? '#8a4f10' : '#ffd38a', (1 - k) * .9 * a); c.lineWidth = 2; c.beginPath(); c.roundRect(X0 - 4 - k * 5, this.barY - 7 - k * 5, X1 - X0 + 8 + k * 10, 14 + k * 10, 7 + k * 5); c.stroke(); }
    if (h.r && w.rocks.has(h.r.id)) { const k = .5 + .5 * Math.sin(h.t * 5); c.strokeStyle = alpha(this.fg, (.35 + .6 * k) * a); c.lineWidth = 2.6; c.lineJoin = 'round'; const S = new Set(h.r.cells.map(q => q.join())); c.beginPath(); for (const [x, r] of h.r.cells) { const X = X0 + x * CELL, Y = (r - w.top) * CELL, e = 1; if (!S.has([x, r - 1].join())) { c.moveTo(X + e, Y + e); c.lineTo(X + CELL - e, Y + e); } if (!S.has([x, r + 1].join())) { c.moveTo(X + e, Y + CELL - e); c.lineTo(X + CELL - e, Y + CELL - e); } if (!S.has([x - 1, r].join())) { c.moveTo(X + e, Y + e); c.lineTo(X + e, Y + CELL - e); } if (!S.has([x + 1, r].join())) { c.moveTo(X + CELL - e, Y + e); c.lineTo(X + CELL - e, Y + CELL - e); } } c.stroke(); }
  }
}
const run_gun = g => g.run ? g.run.gun : 'shot';
