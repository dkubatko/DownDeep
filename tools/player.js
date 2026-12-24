// A pair of hands for the simulations: plays one run, shops between runs. Not a judge of fun.
//   skill 0: takes any card, aims by the line alone.  1: drafts with a plan and plays 3 likely shots out in its head.  2: the same with 7.
import { newRun, fate, draft, take, makeWorld, stats, learn, mends, gems, joins, fittings, known, guns, slots, slotsUsed, partsOf, spare } from '../public/js/run.js';
import { ALLOYS, RIVALS, ABIL, SHOP, GUNS, MODS, TREE, UNLOCK, LEVELS, reachable, spent, zoneAt } from '../public/js/data.js';
import { Rng, World } from '../public/js/sim.js';
const LIKE = { dense: 2.8, hull: 1.6, rich: .4, blast: 3, arc: 3, acid: 2.8, split: 2.6, shard: 2.4, echo: 2.8, facet: 2.6, bank: 2.2, quake: 2.8, drill: 2.4, key: 2.2, cave: 2, lode: 2, frac: 2.2, pierce: 2.2, back: 2.4, brake: 2 };
export const choose = (run, w, d, R, skill) => { if (!skill) return d.find(x => ALLOYS[x]) || R.pick(d); let best = d[0], bs = -1; for (const id of d) { let s = ALLOYS[id] ? 9 : (LIKE[id] || 1) + (joins(run, id).length ? 1.5 : 0) + (run.abil[id] ? .9 : 0); if (id === 'hull') s += w.hull <= 1 ? 4 : w.hull === 2 ? 1.5 : 0; s += R.next() * 1.2; if (s > bs) { bs = s; best = id; } } return best; };
// what a sensible player takes after a guardian: shields when two are gone or only two are left, otherwise a part, otherwise shields again, and gems when nothing is missing
export function ledge(run, w, R) {
  const gone = w.s.hull - w.hull, l = spare(run); if (gone && (gone >= 3 || w.hull <= 2 || !l.length)) { w.mend(mends(run)); return 'health'; }
  if (l.length) { const id = R.pick(fittings(run)); run.mods.push(id); w.refit(stats(run)); return id; } run.ore += gems(run, w); return 'gems';
}
// how a turn went: less rock near the line is better, a hurt guardian is better still
const worth = (w, was) => { let s = 0; for (const r of w.rocks.values()) { const y = Math.min(...r.cells.map(c => c[1])) - w.top; if (y < 9) s -= (r.deep ? 1.5 : 1) * r.cells.length * (y < 1 ? 14 : y < 3 ? 4 : 1) * (.5 + .5 * r.hp / r.max); } s -= (was.hull - w.hull) * 60; if (was.boss) s += w.boss ? (was.bhp - w.boss.hp) / was.boss.max * 260 - (w.boss.id === 'root' ? w.boss.roots.reduce((a, r) => a + r.hp.length ** 1.6, 0) * 1.5 : 0) : 300; return s; };
// one shot from beginning to end, with whatever the gun asks for on the way
export function act(w, m, dt = 1 / 120, each) {
  w.fire(m.a, m); let t = 0, wait = 0; do { if (w.flips > 0 && !w.queue.length) { if (w.shots.some(b => b.gun && !b.drill && b.vy < 0 && b.y < 30)) w.flip(); } if (w.ray) w.steer(m.a + (m.b - m.a) * (1 - w.ray.left / w.ray.all)); if (w.veers > 0 && m.at) { const b = w.shots.find(b => b.gun && !b.twin && !b.drill); if (b && b.hits >= 2 && b.vy < 0 && b.y < 130 && t - wait > .3) { const q = w.rocks.get(m.at) || [...w.rocks.values()].find(r => r.deep && w.seen(r)); const p = q ? w.mid(q) : [180, 330]; w.veer(...p); wait = t; } }
    w.step(dt); t += dt; each && each(t); if (t > 80) throw Error('stuck in ' + w.state + ' shots ' + w.shots.length + ' queue ' + w.queue.length + ' gun ' + w.gun.name); } while (w.state !== 'aim' && w.state !== 'dead'); return t;
}
export function plan(run, w, R, skill) {
  const C = [], G = w.gun, live = [...w.rocks.values()].filter(r => w.seen(r)); for (let k = 0; k < 14; k++) { const a = R.range(.2, Math.PI - .2), L = R.range(160, 380), bend = G.lodge && k % 2 ? R.range(-.4, .4) * L : 0, v = G.lodge ? w.lanes(a, L, bend, [0])[0] : w.trace(a, 2); let s = R.next() * 1.2; const h = v.hit; if (h) { if (h.cells) s += (h.deep ? 1.2 : .4) + Math.max(0, 5 - (h.cells[0][1] - w.top)) * .7 + (h.kind === 'vent' ? 2 : 0) + (h.kind === 'geode' ? 1 : 0); else s += 3; } if (G.w === 1 || G.gain) s += Math.min(3, v.pts.length * .3); C.push([s, { a, L, h: bend, b: Math.min(Math.PI - .2, Math.max(.2, a + R.range(-.7, .7))), f: h && G.fan ? Math.min(1, Math.max(0, (Math.hypot(v.pts[1][0] - 180, v.pts[1][1] + 30) - 90) / 260 + R.range(-.2, .3))) : R.next(), at: live.length ? R.pick(live).id : 0 }]); }
  C.sort((a, b) => b[0] - a[0]); const n = [0, 3, 7][skill]; let best = C[0][1]; if (n) { let bs = -1e9; const was = { hull: w.hull, boss: w.boss && { ...w.boss }, bhp: w.boss?.hp }, D = w.dump(), S = stats(run); for (const [, m] of C.slice(0, n)) { const q = new World({ gun: run.gun, stats: S, heat: run.heat, from: D, foes: run.foes }); q.mute = true; act(q, m, 1 / 45); const s = worth(q, was); if (s > bs) { bs = s; best = m; } } } return { ...best, a: best.a + R.range(-.02, .02), b: best.b + R.range(-.05, .05) };
}
// save: what save.js keeps. full() makes one with everything, or some of it, bought
export function play(save, { gun = 'shot', seed = 1, heat = 0, skill = 1, cap = 1e9, pick, held, mods, god = false } = {}) {
  const R = new Rng(seed * 7919 + 13), run = newRun({ ...fate({ zone: save.bestZone, met: seed % 2 ? {} : Object.fromEntries(RIVALS.map((r, z) => [z, r.id])), seed: seed * 6151 }), gun, shop: save.shop, tree: save.tree[gun], have: partsOf(save, gun), xp0: save.xp[gun] || 0, pool: known(save), seed: seed * 104729 + 7, heat, alloys: save.bestZone >= 2, first: save.stats.runs === 0 }), w = makeWorld(run); for (const id of held || []) take(run, id); if (mods) run.mods.push(...mods); if (held || mods) w.refit(stats(run)); let T = 0, dead = false, sec = 0, passed = false; const picks = [], curve = [], took = [], saw = new Set(), t0 = Date.now(); let seenBy = {};
  const stops = [], deal = () => { if (passed) { passed = false; took.push(ledge(run, w, R)); stops.push(T); } while (run.owed > 0) { run.owed--; const d = draft(run); if (!d.length) return; stops.push(T); const id = pick && d.includes(pick) ? pick : choose(run, w, d, R, skill); picks.push([Math.round(sec), id]); take(run, id); w.refit(stats(run)); } }; deal();
  while (!dead && !run.won && T < 500 && Date.now() - t0 < cap) {
    const m = plan(run, w, R, skill); if (!w.left) { T++; } sec += 2.6; let was = 0; act(w, m, 1 / 90, t => { sec += t - was; was = t; for (const e of w.drain()) { learn(run, w, e); if (e.type === 'dead') dead = true; if (e.type === 'meet') saw.add('boss-' + e.b.id); if (e.type === 'layer' && !run.won) { sec += 6; passed = true; } } for (const b of w.shots) if (!Number.isFinite(b.x + b.y + b.dmg)) throw Error('NaN shot ' + gun); }); if (god) w.hull = 9; { const z = w.gen.zone, q = curve[z] ||= { t: 0, by: {} }; q.t++; for (const k in w.by) { q.by[k] = (q.by[k] || 0) + w.by[k] - (seenBy[k] || 0); } seenBy = { ...w.by }; } deal(); for (const r of w.rocks.values()) { if (r.kind !== 'rock' && w.seen(r)) saw.add(r.kind); if (r.deep) saw.add('dark'); }
  }
  const z = run.won ? 7 : w.gen.zone + (w.boss ? .95 : Math.min(.9, w.gen.k / zoneAt(w.gen.zone).rows * .9)); return { run, w, z, T, sec, picks, took, saw: [...saw], stops, won: run.won, curve, cut: !dead && !run.won, full: slotsUsed(run) >= slots(run) };
}
// ------------------------------------------------------------ between runs
// the order a tree is learnt in: what does something for a bot first. The sight of it is no use to it
export const ORDER = { shot: [0, 0, 1, 1, 3, 3, 0, 1, 3, 2, 4, 4, 4, 5, 2], slug: [0, 0, 1, 3, 3, 3, 5, 0, 1, 1, 2, 4, 4, 4, 2], scatter: [0, 0, 1, 1, 3, 3, 0, 1, 3, 5, 2, 4, 4, 4, 2], needle: [0, 0, 1, 1, 3, 3, 0, 3, 5, 2, 2, 4, 4, 4, 2], prism: [0, 0, 2, 2, 1, 1, 0, 2, 1, 3, 3, 3, 5, 4, 4], comet: [0, 0, 1, 1, 0, 2, 3, 3, 2, 2, 3, 5, 4, 4, 4] };
export const treeAt = (gun, n) => { const T = [0, 0, 0, 0, 0, 0]; for (const i of ORDER[gun].slice(0, n)) T[i]++; return T; };
export const blank = () => ({ ore: 0, shop: {}, xp: {}, tree: {}, own: {}, did: {}, got: [], bestZone: 0, stats: { runs: 0 } });
// k: how much of everything there is to have. The abilities come in the order they are usually earned
export const full = (k = 1) => ({ ...blank(), shop: Object.fromEntries(Object.entries(SHOP).map(([id, q]) => [id, Math.round(q.cost.length * k)])), tree: Object.fromEntries(Object.keys(GUNS).map(g => [g, treeAt(g, Math.round(15 * k))])), xp: Object.fromEntries(Object.keys(GUNS).map(g => [g, LEVELS.slice(0, Math.round(15 * k)).reduce((a, b) => a + b, 0)])), own: Object.fromEntries(Object.keys(GUNS).map(g => [g, Object.keys(MODS[g]).filter(id => MODS[g][id].goal).slice(0, Math.round(3 * k))])), got: Object.keys(UNLOCK).slice(0, Math.round(Object.keys(UNLOCK).length * Math.min(1, k * 1.2))), bestZone: Math.round(6 * k), stats: { runs: 9 } });
// what is bought first when there is a choice: what it is worth, over what it costs
const WANT = { slot: 3, hull: 2.6, temper: 2, prime: .8, reroll: 1, start: 2, mend: 2, assay: 1, four: 1.2, wind: 1.6, reach: .7, geode: 1, notes: .8, ledge: 1, ban: .6, swap: .5 };
export function shopping(K, gun) {
  const out = []; for (;;) { const l = Object.keys(SHOP).filter(id => K.price(id) !== undefined).map(id => [K.price(id) / WANT[id], id]).sort((a, b) => a[0] - b[0]); if (!l.length || !K.buy(l[0][1])) break; out.push(l[0][1]); }
  for (const i of ORDER[gun]) if (K.points(gun) > 0 && spent(K.treeOf(gun)) < 15) { const T = K.treeOf(gun), want = ORDER[gun].filter((x, k) => k <= spent(T) && x === i).length; if (T[i] < want) K.skill(gun, i); } return out;
}
export { guns };
