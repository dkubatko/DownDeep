// A run: what you carry, what you're offered, what it adds up to. Shared by the game and the test bots.
import { ABIL, ACTS, PARTS, ALLOYS, GUNABIL, SLOTS, BELT, STARTACTS, NEW, GUNS, UNLOCK, GOOD, GEODE, SEE, CATCH, TWIN, BOSSES, RIVALS, SEAMS, FARSEAMS, XPBOSS, PAY, PACK, HOLE, xpNeed, skills, gunLevel, isFree, RIPE } from './data.js';
import { World, Rng } from './sim.js';

export const known = save => [...NEW, ...Object.keys(UNLOCK).filter(id => ABIL[id] && save.got.includes(id))], tools = save => [...STARTACTS, ...Object.keys(UNLOCK).filter(id => ACTS[id] && save.got.includes(id))];
export const guns = save => Object.keys(GUNS).filter(g => GUNS[g].past <= save.bestZone);
// a gun's own abilities that can be offered: the ones it came with, and the ones earned with it
export const ownOf = (save, gun) => GUNABIL[gun].filter(id => isFree(id) || save.own[gun]?.includes(id));

// What waits this time. A layer you have not been through is as everyone first finds it. After that it may have its other guardian, more often the one you did not
// meet last, and ground of another kind. zone: the deepest layer reached. met, ground: what each layer had last time
export function fate({ zone = 0, met = {}, ground = {}, seed = 1 } = {}) {
  const R = new Rng(seed ^ 0x3ade68b1), foes = RIVALS.map((r, z) => { const a = BOSSES[z].id; if (z >= zone) return a; if (!met[z]) return r.id; const other = met[z] === a ? r.id : a; return R.next() < .72 ? other : met[z]; }), used = new Set();
  const seams = BOSSES.map((_, z) => { if (z >= zone || R.next() > .7) return null; const T = z < HOLE ? SEAMS : FARSEAMS, l = Object.keys(T).filter(k => !used.has(k) && k !== ground[z] && !T[k].not?.includes(z)); if (!l.length) return null; const k = R.pick(l); used.add(k); return k; }); return { foes, seams };
}
// far: it begins at the black hole. Then there is more to choose at the start (PACK), and gems are worth progress, not money
// tree: the points spent on this gun. pool: the passive abilities you can be offered, the gun's own among them. kit: the active ones. xp0: the gun's experience as the run begins
export function newRun({ gun = 'shot', shop = {}, tree = [], pool = [...NEW, ...GUNABIL[gun].filter(isFree)], kit = STARTACTS, seed = 1, heat = 0, alloys = false, first = false, foes, seams, xp0 = 0, far = false }) {
  const has = id => shop[id] || 0;
  const packs = PACK.abil + has('map');
  return { v: 6, gun, shop: { ...shop }, tree: [...tree], pool: pool.filter(id => fits(id, gun)), kit: [...kit], brew: alloys, first, foes, seams, seed, heat, abil: {}, acts: {}, parts: {}, alloys: [], level: 1, xp: Math.round(xpNeed(1) * .31 * has('prime')), ore: 0, rerolls: has('reroll'), owed: has('start'), xp0, gx: 0, rng: seed ^ 0x2545f491, n: { rocks: 0, turns: 0, fellMax: 0, hitMax: 0, geodes: 0, slabs: 0, dark: 0, gas: 0, clean: 0, bosses: 0, fell: 0, gems: 0, vents: 0, brink: 0, streak: 0, row: 0, moons: 0, lit: 0, murk: 0 }, beat: [], did: {}, picks: [], offers: [], won: false, ...(far ? { far: true, past: true, packs, twos: packs, seams: seams?.map(k => k === 'vein' ? null : k), fits: Math.min(BELT + has('belt'), kit.length), owed: packs + has('start'), level: PACK.level, xp: Math.round(xpNeed(PACK.level) * .31 * has('prime')), parts: { dense: PACK.dense } } : null) };
}
// can this gun make use of it
export const fits = (id, gun) => !!ABIL[id] && !ABIL[id].not?.includes(gun) && (!ABIL[id].gun || ABIL[id].gun === gun);
export function stats(run) {
  const id = run.gun, g = GUNS[id], t = skills(id, run.tree), T = k => (t[k] || 0) + (run.was?.[k] || 0), S = k => run.shop[k] || 0, Q = k => run.past ? S(k) : 0, P = k => run.parts[k] || 0, A = k => run.abil[k] ? ABIL[k].v[run.abil[k] - 1] : run.alloys.some(a => ALLOYS[a].of.includes(k)) && !ABIL[k].not?.includes(id) ? ABIL[k].v[2] : 0, X = k => run.alloys.includes(k);
  return {
    // the gun and its skills
    n: g.n + T('n'), gd: 1 + T('gd'), size: g.heavy ? 1 + .4 * T('gd') : 1, lobs: (g.lobs || 1) + T('lobs') + (A('barrel') ? 1 : 0), burn: g.light ? g.burn + T('burn') : 0, corners: (g.corners || 0) + T('corners'), keep: .82 + T('keep'), turns: (g.turns || 0) + T('turns'), warm: T('warm'), gain: (g.gain || 0) * (1 + T('gain')), hard: T('hard'), deep: (g.pierce || 0) + T('deep'), pull: 1 + T('pull'),
    see: g.heavy ? T('see') : g.fan ? T('see') : SEE + T('see'), first: 1 + T('first'), warmup: T('warmup'), ring: 1 + T('ring'), shock: 1 + T('shock'), fall: 1 + T('fall'), far: T('far'), wear: T('wear'),
    // m: the gun's own abilities. acts: the active ones
    m: Object.fromEntries(GUNABIL[id].map(k => [k, A(k)])), back: A('back') ? 1 : 0, acts: Object.fromEntries(Object.entries(run.acts).map(([k, l]) => [k, { l, v: ACTS[k].v[l - 1], cd: ACTS[k].cd[l - 1] }])),
    dmg: (1 + .12 * P('dense')) * (1 + .1 * S('temper')) * (1 + .1 * Q('disc')), hull: Math.max(1, 3 + S('hull') + Q('third') + P('hull') - (run.heat >= 3 ? 1 : 0)), grab: CATCH[S('reach')], geode: GEODE[S('geode')], notes: 1 + .1 * S('notes'),
    ore: (1 + .12 * S('assay')) * (1 + .4 * P('rich')) * (1 + .15 * run.heat), xp: run.heat >= 9 ? .8 : 1, mend: S('mend'), wind: S('wind') && 1 + Q('again'),
    // an alloy has both its halves at full level (A sees to that), and here is the one thing it adds
    split: A('split') * (id === 'comet' ? TWIN : 1), cluster: X('cluster'), tempest: X('tempest'), storm: X('storm'), arcs: 2, vitriol: X('vitriol'), chain: X('shatter'), slide: X('slide'), upheaval: X('upheaval'), diamond: X('diamond'), perpetual: X('perpetual'), thunder: X('thunder'), wild: X('wildfire'), steam: X('steam'), mirage: X('mirage'), jackpot: X('jackpot'), nothing: X('nothing'),
    ...Object.fromEntries(['blast', 'arc', 'frost', 'acid', 'shard', 'facet', 'hot', 'under', 'cinder', 'keg', 'geyser', 'eclipse', 'link', 'meteor', 'anti', 'time', 'gold', 'pace', 'last', 'stun', 'quake', 'cave', 'key', 'echo', 'frac', 'trail', 'volt', 'ghost', 'bounty', 'full', 'light', 'rip', 'soon', 'ricochet'].map(k => [k, A(k)])), empty: Math.max(0, slots(run) - slotsUsed(run)),
    bane: 1 + .15 * S('bane'),
  };
}
export const makeWorld = (run, from) => new World({ gun: run.gun, stats: stats(run), seed: run.seed, heat: run.heat, from, at: from ? 0 : run.far ? HOLE : run.in || 0, first: run.first, foes: run.foes, seams: run.seams });
export const slots = run => SLOTS + (run.shop.slot || 0), slotsUsed = run => Object.keys(run.abil).length + run.alloys.length;
const alloyOf = (run, id) => run.brew ? Object.keys(ALLOYS).filter(a => ALLOYS[a].of.includes(id) && !run.alloys.includes(a) && !run.gone?.includes(a) && ALLOYS[a].of.every(x => run.abil[x] || run.pool.includes(x))) : [];
// alloys ready to be made: both halves in hand, both worked up to level 2
export const ready = run => run.brew ? Object.keys(ALLOYS).filter(a => !run.alloys.includes(a) && !run.gone?.includes(a) && ALLOYS[a].of.every(id => run.abil[id] >= RIPE)) : [];
// what `id` would fuse into with something already carried
export const joins = (run, id) => alloyOf(run, id).filter(a => run.abil[ALLOYS[a].of.find(x => x !== id)]);
export const canTake = (run, id) => ALLOYS[id] ? ready(run).includes(id) : PARTS[id] ? (run.parts[id] || 0) < PARTS[id].max : run.abil[id] ? run.abil[id] < 3 : slotsUsed(run) < slots(run) && !run.alloys.some(a => ALLOYS[a].of.includes(id));

// at most one plain part to a hand: the rest are abilities
export function draft(run, { n = 3 + (run.shop.four || 0) } = {}) {
  const R = new Rng(run.rng); run.rng = (R.next() * 4294967296) >>> 0; const r = new Rng(run.rng), out = [], w = {}; const al = ready(run); if (al.length) out.push(r.pick(al));                                   // an alloy you've earned is always shown
  for (const id of run.pool) if (canTake(run, id)) w[id] = run.abil[id] ? 2.1 : joins(run, id).length ? 3 : ABIL[id].gun ? 2.2 : 1.1; const W = { dense: 1.2, hull: .6, rich: .35 }, plain = {}; for (const id in PARTS) if (canTake(run, id) && !(run.far && id === 'rich')) plain[id] = W[id];
  const draw = q => { const ids = Object.keys(q).filter(id => !out.includes(id)); if (!ids.length) return false; let x = r.next() * ids.reduce((a, id) => a + q[id], 0), got = ids[ids.length - 1]; for (const id of ids) { x -= q[id]; if (x < 0) { got = id; break; } } out.push(got); return true; };
  if (Object.keys(run.abil).length + run.alloys.length && r.next() < .72 && !run.twos) draw(plain); while (out.length < n && draw(w)); while (out.length < n && draw(plain)); return out;
}
// is there anything left for a choice to offer. It does not use up the luck of the next one
export const choices = run => draft({ ...run }, { n: 99 }).length, more = run => choices(run) > 0;
// what a guardian can leave you: a level more of an active ability you have, or one you do not. With no slot free a new one takes the place of another, and its level
export const belt = run => BELT + (run.shop.belt || 0), spare = run => run.kit.filter(id => (run.acts[id] || 0) < 3 && (run.acts[id] || Object.keys(run.acts).length < belt(run) || Object.values(run.acts).length));
// three of them: always one of those you carry, if it has a level left. not: the ones just turned down
export function fittings(run, not = []) {
  const R = new Rng(run.rng); run.rng = (R.next() * 4294967296) >>> 0; const all = spare(run), mine = all.filter(id => run.acts[id]), l = all.filter(id => !run.acts[id] && !not.includes(id)), late = all.filter(id => !run.acts[id] && not.includes(id)), out = [], from = q => out.push(q.splice(R.int(q.length), 1)[0]);
  if (mine.length) from(mine); while (l.length && out.length < 3) from(l); while (late.length && out.length < 3) from(late); while (mine.length && out.length < 3) from(mine); return out;
}
// can it go in without anything making room
export const room = (run, id) => !!run.acts[id] || Object.keys(run.acts).length < belt(run);
// id goes on the belt, one level up, or in the place of `out`. At the black hole they come at level 2
export function arm(run, id, out) { const l = out ? run.acts[out] : run.acts[id] ? run.acts[id] + 1 : run.far && !run.beat.length ? 2 : 1; if (out) delete run.acts[out]; run.acts[id] = Math.min(3, l); }
// the other two things a guardian leaves you: how many shields Health repairs, and how many gems there are
export const mends = run => 2 + (run.shop.ledge || 0) - (run.heat >= 5 ? 1 : 0), gems = (run, w) => Math.round((PAY[0] + PAY[1] * w.gen.zone) * w.s.ore);
// how many of the three you may take
export const hands = run => (run.past ? 1 + (run.shop.hands || 0) : 1) + (run.extra || 0);
// with every slot taken, a choice may go into giving one up instead: it is gone for this run, and what comes next can be something new.
// Only if there is something new to come
export const loosen = run => !run.twos && slotsUsed(run) >= slots(run) && run.pool.some(id => !run.abil[id] && !run.alloys.some(a => ALLOYS[a].of.includes(id)));
// what a level more of an ability leads to, in words: the alloy, and what it still takes
export const leads = (run, id, l) => joins(run, id).map(a => { const x = ALLOYS[a].of.find(q => q !== id); return { a, x, me: l >= RIPE, it: run.abil[x] >= RIPE }; });
export function drop(run, id) { (run.gone ||= []).push(id); if (ALLOYS[id]) run.alloys = run.alloys.filter(a => a !== id); else { delete run.abil[id]; run.pool = run.pool.filter(x => x !== id); } }
// how many levels a pick is worth: two while you pack for the black hole
export const step = (run, id) => run.twos && !run.abil[id] ? 2 : 1;
// returns the alloy name if this made one
export function take(run, id) {
  if (ALLOYS[id]) { for (const x of ALLOYS[id].of) delete run.abil[x]; run.alloys.push(id); if (run.twos) run.twos--; return id; }
  if (PARTS[id]) run.parts[id] = (run.parts[id] || 0) + 1; else run.abil[id] = Math.min(3, (run.abil[id] || 0) + step(run, id)); if (run.twos) run.twos--; return null;
}
// a run saved before guns had skills. It keeps what it was built from to its end: what the bench, loose balls and parts that are now skills gave it goes in `was`,
// in the same terms as a skill. What is gone altogether is handed back as a choice
const GAVE = { third: { lobs: 1 }, shock: { ring: .57, shock: 1 }, long: { far: 1 }, reach: { deep: 2 }, mirror: { corners: 3 }, turns: { turns: 2 } }, OLDBENCH = ['load', 'part', 'temper', 'load', 'part', 'temper', 'load', 'part', 'temper', 'load'];
export const migrate = (run, pool, kit) => sift(raise(run), pool, kit);
// Brake, Drill bit and Singularity were passive once, and so was what is now on the gun. pool, kit: what you could be offered in a new run
const NOWACT = { brake: 'brace', drill: 'drill', hole: 'hole' };
function sift(run, pool, kit = STARTACTS) {
  const T = run.abil.through; if (T) { const C = run.abil.cave || 0; run.abil.cave = Math.max(T, C); run.owed += Math.min(T, C); delete run.abil.through; }
  if (run.v < 6) {
    run.acts = {}; run.kit = [...kit]; const put = (id, l) => { if (id && Object.keys(run.acts).length < belt(run) && !run.acts[id]) run.acts[id] = l; else run.owed += l; };
    if (run.alloys.includes('auger')) { run.alloys = run.alloys.filter(a => a !== 'auger'); run.abil.quake = 3; put('drill', 3); }
    for (const id in NOWACT) if (run.abil[id]) { const l = run.abil[id]; delete run.abil[id]; put(NOWACT[id], l); }
    run.owed += run.mods.length; run.fits = Math.min(1, run.fits || 0); if (pool) run.pool = [...new Set([...run.pool, ...pool.filter(id => ABIL[id].gun === run.gun || id === 'acid')])].filter(id => !run.gone?.includes(id)); delete run.mods; delete run.have; delete run.swaps; delete run.offer; run.hand = null; run.v = 6;
  }
  for (const id of Object.keys(run.abil)) if (!fits(id, run.gun)) { run.owed += run.abil[id]; delete run.abil[id]; } run.alloys = run.alloys.filter(a => ALLOYS[a]); run.pool = run.pool.filter(id => fits(id, run.gun)); for (const id of Object.keys(run.acts)) if (!ACTS[id]) delete run.acts[id]; run.kit = run.kit.filter(id => ACTS[id]);
  if (run.hand?.some(id => !ABIL[id] && !PARTS[id] && !ALLOYS[id])) run.hand = null; if (run.offer?.some(id => !ACTS[id])) run.offer = null; return run;
}
function raise(run) {
  if (run.v >= 4) return run; if (run.v < 3) {
    const was = {}, add = (k, n) => { if (n) was[k] = (was[k] || 0) + n; }, B = OLDBENCH.slice(0, run.bench || 0), n = k => B.filter(x => x === k).length, L = n('load') + (run.loads || 0) + (run.parts.more || 0), one = { shot: ['n', 1], slug: ['gd', .25], scatter: ['n', 3], needle: ['n', 1], prism: ['burn', .3], comet: ['warm', 1] }[run.gun];
    add('gd', .15 * n('temper')); add(one[0], one[1] * L); for (const id of run.mods) for (const k in GAVE[id]) add(k, GAVE[id][k]); delete run.parts.more; for (const k of ['bench', 'loads', 'fits', 'offer', 'parts2', 'hand']) delete run[k];
    Object.assign(run, { was, tree: [], xp0: 0, gx: 0, beat: [], did: {}, n: { dark: 0, gas: 0, ...run.n } });
  }
  run.n = { fell: 0, gems: 0, vents: 0, brink: 0, streak: 0, row: 0, ...run.n }; return run;
}
const GEMXP = 6;
export function gainXp(run, n, s) { run.xp += n * s.xp; let up = 0; while (run.xp >= xpNeed(run.level)) { run.xp -= xpNeed(run.level); run.level++; run.owed++; up++; } return up; }

// the gun learns by being played: how far it has come so far, this run included
const taught = (run, n, s) => { const was = gunLevel(run.xp0 + run.gx).l; run.gx += n * s.notes; return gunLevel(run.xp0 + run.gx).l > was; };
// everything the run should learn from what just happened in the ground
export function learn(run, w, e) {
  const n = run.n, s = w.s;
  switch (e.type) {
    case 'xp': return gainXp(run, e.n, s) ? 'level' : null;
    case 'smash': n.rocks++; if (e.r.kind === 'slab') n.slabs++; if (e.r.kind === 'gas') n.gas++; if (e.r.kind === 'vent') n.vents++; if (e.how === 'fall' && !e.idle) n.fell++; if (e.r.kind === 'moon') n.moons = (n.moons || 0) + 1; if (e.r.murk) n.murk = (n.murk || 0) + 1; if (e.r.deep) n.dark++; return taught(run, 1, s) ? 'gun' : null;
    case 'ignite': n.lit = (n.lit || 0) + 1; break;
    case 'geode': n.geodes++; gainXp(run, xpNeed(run.level) * s.geode, { xp: 1 }); return 'geode';
    case 'item': { n.gems++; if (run.far) { e.v = 0; e.xp = GEMXP; return gainXp(run, GEMXP, s) ? 'level' : 'gem'; } const v = Math.round((3 + w.gen.zone) * s.ore * 2) / 2; run.ore += v; e.v = v; return 'ore'; }
    case 'feat': { const q = ABIL[e.id]?.goal; if (!q) break; run.did[e.id] = q.top ? Math.max(run.did[e.id] || 0, e.n) : (run.did[e.id] || 0) + e.n; break; }
    case 'fire': if (!e.again) n.turns++; break;
    case 'turn': e.best = e.broke >= 8 && e.broke > (n.burst || 0); if (e.best) n.burst = e.broke; n.fellMax = Math.max(n.fellMax, e.fell); n.hitMax = Math.max(n.hitMax, e.hits); break;
    case 'rise': if (w.tally) n.fellMax = Math.max(n.fellMax, w.tally.fell); if (w.boss || e.past || !w.tally) break; n.row = w.tally.broke >= GOOD ? n.row + 1 : 0; n.streak = Math.max(n.streak, n.row); break;
    case 'crossed': run.past = true; break;
    case 'bossdown': n.bosses++; run.extra = s.soon && w.turn - w.metAt <= s.soon ? 1 : 0; if (w.hull === 1) n.brink++; run.beat.push(e.b.id); if (e.clean) n.clean++; return taught(run, XPBOSS, s) ? 'gun' : null;
    case 'layer': { const v = run.far ? 0 : Math.round((14 + 7 * e.zone) * s.ore); run.ore += v; e.v = v; if (e.last) run.won = true; if (e.out) run.out = true; return 'layer'; }
  }
  return null;
}
