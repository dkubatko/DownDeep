// A run: what you carry, what you're offered, what it adds up to. Shared by the game and the test bots.
import { ABIL, PARTS, ALLOYS, MODS, SLOTS, NEW, GUNS, SHOP, BENCH, GOALS, FIT, GEODE, BOSSES, RIVALS, SEAMS, xpNeed } from './data.js';
import { World, Rng } from './sim.js';

export const known = save => [...NEW, ...GOALS.filter(f => f.abil && save.goals.includes(f.id)).map(f => f.abil)];
export const guns = save => ['shot', ...GOALS.filter(f => f.gun && save.goals.includes(f.id)).map(f => f.gun)];
// what a gun's bench has given it so far
export const bench = (l = 0) => { const q = BENCH.slice(0, l), n = k => q.filter(x => x === k).length; return { load: n('load'), temper: n('temper'), part: n('part') }; };
export const partsKnown = (gun, l) => Object.keys(MODS[gun]).slice(0, 3 + bench(l).part);

// What waits this time. A layer you have not been through is as everyone first finds it. After that it may have its other guardian, more often the one you did not
// meet last, and ground of another kind. zone: the deepest layer reached. met, ground: what each layer had last time
export function fate({ zone = 0, met = {}, ground = {}, seed = 1 } = {}) {
  const R = new Rng(seed ^ 0x3ade68b1), foes = RIVALS.map((r, z) => { const a = BOSSES[z].id; if (z >= zone) return a; if (!met[z]) return r.id; const other = met[z] === a ? r.id : a; return R.next() < .72 ? other : met[z]; }), used = new Set();
  const seams = BOSSES.map((_, z) => { if (z >= zone || R.next() > .7) return null; const l = Object.keys(SEAMS).filter(k => !used.has(k) && k !== ground[z] && SEAMS[k].not !== z); if (!l.length) return null; const k = R.pick(l); used.add(k); return k; }); return { foes, seams };
}
export function newRun({ gun = 'shot', shop = {}, benches = {}, pool = NEW, seed = 1, heat = 0, alloys = false, first = false, foes, seams }) {
  const has = id => shop[id] || 0, l = benches[gun] || 0;
  return { v: 2, gun, shop: { ...shop }, bench: l, pool: pool.filter(id => !ABIL[id].not?.includes(gun)), parts2: partsKnown(gun, l), brew: alloys, first, foes, seams, seed, heat, abil: {}, parts: {}, mods: [], alloys: [], level: 1, xp: Math.round(xpNeed(1) * .31 * has('prime')), ore: 0, rerolls: has('reroll'), owed: has('start'), fits: 0, loads: 0, rng: seed ^ 0x2545f491, n: { rocks: 0, turns: 0, fellMax: 0, hitMax: 0, geodes: 0, slabs: 0, clean: 0, bosses: 0 }, picks: [], offers: [], won: false };
}
export function stats(run) {
  const id = run.gun, g = GUNS[id], S = k => run.shop[k] || 0, P = k => run.parts[k] || 0, A = k => run.abil[k] ? ABIL[k].v[run.abil[k] - 1] : 0, X = k => run.alloys.includes(k), M = k => run.mods.includes(k), b = bench(run.bench), L = P('more') + run.loads + b.load;
  let n = g.n, gd = 1 + .15 * b.temper, burn = 0, size = 1; if (id === 'shot') n += L; if (id === 'scatter') n += 3 * L; if (id === 'needle') n += L; if (id === 'slug' || id === 'comet') { if (id === 'slug') gd *= 1 + .25 * L; size = 1 + Math.min(.5, (id === 'slug' ? .06 : .03) * L); } if (id === 'prism') { burn = g.burn + .3 * L; n = 1; }
  if (M('lead')) { n = Math.max(1, Math.round(n * .55)); gd *= 2.2; size *= 1.35; }
  return {
    n, gd, burn, size, warm: id === 'comet' ? L : 0, m: Object.fromEntries(run.mods.map(k => [k, 1])), lobs: (g.lobs || 1) + (M('third') ? 1 : 0), turns: (g.turns || 0) + (M('turns') ? 2 : 0), dmg: (1 + .12 * P('dense')) * (1 + .1 * S('temper')), hull: Math.max(1, 3 + S('hull') + P('hull') - (run.heat >= 3 ? 1 : 0)),
    ore: (1 + .12 * S('assay')) * (1 + .4 * P('rich')) * (1 + .15 * run.heat), xp: run.heat >= 9 ? .8 : 1, mend: S('mend'), wind: S('wind'),
    split: A('split'), blast: X('cluster') || X('tempest') && !run.abil.blast ? (X('tempest') ? 9 : 0) : A('blast'), cluster: X('cluster'), tempest: X('tempest'), arc: X('storm') ? 6 : A('arc'), arcs: X('storm') ? 2.4 : 2, storm: X('storm'), lode: X('storm') ? 1.6 : A('lode'), acid: X('vitriol') ? 6 : X('shatter') ? 4 : A('acid'), vitriol: X('vitriol'), shard: A('shard'),
    pierce: X('diamond') ? 3 : 0, tip: A('pierce'), diamond: X('diamond'), facet: A('facet'), bank: X('perpetual') ? .5 : A('bank'), perpetual: X('perpetual'), back: id === 'comet' ? run.abil.back || 0 : A('back'), drill: X('auger') ? 10 : A('drill'), auger: X('auger'), quake: X('auger') ? 1.5 : A('quake'),
    cave: X('slide') ? .9 : A('cave'), slide: X('slide'), key: X('slide') ? 1 : A('key'), echo: A('echo'), giant: M('boulder'), giants: 1, giantMul: 5, frac: X('shatter') ? .35 : A('frac'), chain: X('shatter'), brake: A('brake'),
  };
}
export const makeWorld = (run, from) => new World({ gun: run.gun, stats: stats(run), seed: run.seed, heat: run.heat, from, first: run.first, foes: run.foes, seams: run.seams });
export const slots = run => SLOTS + (run.shop.slot || 0), slotsUsed = run => Object.keys(run.abil).length + run.alloys.length;
const alloyOf = (run, id) => run.brew ? Object.keys(ALLOYS).filter(a => ALLOYS[a].of.includes(id) && !run.alloys.includes(a) && ALLOYS[a].of.every(x => run.abil[x] || run.pool.includes(x))) : [];
// alloys ready to be made: both halves in hand, both worked up to level 2
export const ready = run => run.brew ? Object.keys(ALLOYS).filter(a => !run.alloys.includes(a) && ALLOYS[a].of.every(id => run.abil[id] >= 2)) : [];
// what `id` would fuse into with something already carried
export const joins = (run, id) => alloyOf(run, id).filter(a => run.abil[ALLOYS[a].of.find(x => x !== id)]);
export const canTake = (run, id) => ALLOYS[id] ? ready(run).includes(id) : PARTS[id] ? (run.parts[id] || 0) < PARTS[id].max : run.abil[id] ? run.abil[id] < 3 : slotsUsed(run) < slots(run) && !run.alloys.some(a => ALLOYS[a].of.includes(id));

// at most one plain part to a hand: the rest are abilities
export function draft(run, { n = 3 + (run.shop.four || 0) } = {}) {
  const R = new Rng(run.rng); run.rng = (R.next() * 4294967296) >>> 0; const r = new Rng(run.rng), out = [], w = {}; const al = ready(run); if (al.length) out.push(r.pick(al));                                   // an alloy you've earned is always shown
  for (const id of run.pool) if (canTake(run, id)) w[id] = run.abil[id] ? 1.9 : joins(run, id).length ? 1.6 : 1.1; const W = { more: 1.5, dense: 1.2, hull: .6, rich: .35 }, plain = {}; for (const id in PARTS) if (canTake(run, id)) plain[id] = W[id];
  const draw = q => { const ids = Object.keys(q).filter(id => !out.includes(id)); if (!ids.length) return false; let x = r.next() * ids.reduce((a, id) => a + q[id], 0), got = ids[ids.length - 1]; for (const id of ids) { x -= q[id]; if (x < 0) { got = id; break; } } out.push(got); return true; };
  if (Object.keys(run.abil).length + run.alloys.length && r.next() < .72) draw(plain); while (out.length < n && draw(w)); while (out.length < n && draw(plain)); return out;
}
// three parts for this gun, none you have
export function fittings(run) { const R = new Rng(run.rng); run.rng = (R.next() * 4294967296) >>> 0; const l = run.parts2.filter(id => !run.mods.includes(id)), out = []; while (l.length && out.length < 3) out.push(l.splice(R.int(l.length), 1)[0]); return out; }
// returns the alloy name if this made one
export function take(run, id) {
  if (ALLOYS[id]) { for (const x of ALLOYS[id].of) delete run.abil[x]; run.alloys.push(id); return id; }
  if (PARTS[id]) run.parts[id] = (run.parts[id] || 0) + 1; else run.abil[id] = (run.abil[id] || 0) + 1; return null;
}
// a run saved by an older version: parts that were replaced become their successors, and what no longer suits the gun is handed back as a choice
const MOVED = { shot: { twin: 'tracer' }, slug: { dead: 'sledge' }, needle: { clean: 'stitch', pins: 'stitch', reach: 'whet' }, prism: { longer: 'kindle' }, comet: { orbit: 'ember' } };
export function migrate(run) {
  const M = MOVED[run.gun], now = l => l.map(id => M?.[id] || id), fits = id => !ABIL[id].not?.includes(run.gun); run.mods = now(run.mods); run.parts2 = now(run.parts2); if (run.offer) run.offer = now(run.offer);
  if (run.pool.every(fits) && Object.keys(run.abil).every(fits)) return run; run.pool = run.pool.filter(fits); run.hand = null; for (const id of Object.keys(run.abil)) if (!fits(id)) { run.owed += run.abil[id]; delete run.abil[id]; } return run;
}
export function gainXp(run, n, s) { run.xp += n * s.xp; let up = 0; while (run.xp >= xpNeed(run.level)) { run.xp -= xpNeed(run.level); run.level++; run.owed++; up++; } return up; }

// everything the run should learn from what just happened in the ground
export function learn(run, w, e) {
  const n = run.n, s = w.s;
  switch (e.type) {
    case 'xp': return gainXp(run, e.n, s) ? 'level' : null;
    case 'smash': n.rocks++; if (e.r.kind === 'slab') n.slabs++; break;
    case 'geode': n.geodes++; gainXp(run, xpNeed(run.level) * GEODE, { xp: 1 }); return 'geode';
    case 'item': if (e.kind === 'ore') { const v = Math.round((3 + w.gen.zone * 1.5) * s.ore * 2) / 2; run.ore += v; e.v = v; return 'ore'; } run.loads += s.m.magnet ? 2 : 1; return 'ball';
    case 'fire': if (!e.again) n.turns++; break;
    case 'turn': n.fellMax = Math.max(n.fellMax, e.fell); n.hitMax = Math.max(n.hitMax, e.hits); break;
    case 'layer': { n.bosses++; if (e.clean) n.clean++; if (FIT.includes((e.zone - 1) % 7) && run.mods.length < 5) run.fits++; const v = Math.round((14 + 9 * e.zone) * s.ore); run.ore += v; e.v = v; if (e.last) run.won = true; return 'layer'; }
  }
  return null;
}
