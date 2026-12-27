// What is each thing worth? The same ground and the same shots, with it and without it: how much more rock is broken a turn, in per cent.
// node tools/worth.js [gun] [level] [seeds] [layer]    env: ONLY=ids  ALLOYS=1  GEAR=dense:2 (what is carried already)
//  Not a judge of fun, but it finds what does nothing, what does everything, and two names for one thing.
import { newRun, take, makeWorld, fits, arm } from '../public/js/run.js';
import { ABIL, ACTS, ALLOYS, TREE } from '../public/js/data.js';
import { Rng } from '../public/js/sim.js';
import { act, tool } from './player.js';
const [gun = 'shot', level = 2, seeds = 5, layer = 1] = process.argv.slice(2), TURNS = 14;
function measure(f) {
  let dmg = 0, rocks = 0, by = {}; for (let s = 1; s <= +seeds; s++) {
    const run = newRun({ gun, seed: s * 7919, pool: Object.keys(ABIL) }), R = new Rng(s * 31); f(run); const w = makeWorld(run); for (const r of [...w.rocks.values()]) w.remove(r); w.items = []; w.gen = { zone: +layer, k: 0, boss: false }; w.starts = [{ row: 0, zone: +layer }]; w.next = 0; w.top = 0; w.ground(); w.drain();
    for (let t = 0; t < TURNS; t++) { w.hull = 9; let a, tries = 0; do a = R.range(.45, Math.PI - .45); while (!w.trace(a, 1).hit && tries++ < 6); const m = { a, b: a + R.range(-.35, .35), f: R.range(.3, .9), at: 1 }; tool(w); for (const e of w.drain()) if (e.type === 'smash') rocks++; if (w.state !== 'aim') break; do { act(w, { ...m, a: m.a + R.range(-.1, .1) }, 1 / 60); for (const e of w.drain()) if (e.type === 'smash') rocks++; } while (w.left); if (w.gen.zone !== +layer || w.boss) break; }
    for (const k in w.by) { /* what makes other damage bigger is in there already */ if (!['key', 'hot', 'facet', 'bank'].includes(k)) dmg += w.by[k]; by[k] = (by[k] || 0) + w.by[k]; }
  } return { dmg, rocks, by };
}
const GEAR = (process.env.GEAR || '').split(',').filter(Boolean).map(x => x.split(':')), gear = r => { for (const [id, n = 1] of GEAR) for (let i = 0; i < +n; i++) ACTS[id] ? arm(r, id) : ALLOYS[id] ? r.alloys.push(id) : take(r, id); };
const own = q => q.dmg - (q.by.fall || 0) - (q.by.gas || 0), base = measure(gear), pc = (a, b) => ((a / b - 1) * 100).toFixed(0).padStart(4) + '%', out = [];
const row = (n, f) => { const q = measure(r => { gear(r); f(r); }); out.push([own(q) / own(base), `${n.padEnd(17)} its own damage ${pc(own(q), own(base))}  all ${pc(q.dmg, base.dmg)}  rocks ${pc(q.rocks, base.rocks)}`]); };
const E = process.env.ONLY?.split(','), want = id => !E || E.includes(id);
for (const id in ABIL) if (fits(id, gun) && want(id)) row(id, r => { for (let i = 0; i < +level; i++) take(r, id); });
for (const id in ACTS) if (want(id)) row('+ ' + id, r => { for (let i = 0; i < +level; i++) arm(r, id); }); if (want('dense')) row('  dense', r => take(r, 'dense')); for (let i = 0; i < 6; i++) if (want('skills')) row('s ' + TREE[gun][i].name, r => { r.tree = [0, 0, 0, 0, 0, 0]; r.tree[i] = 9; }); if (want('skills')) row('s all', r => { r.tree = [3, 3, 3, 3, 3, 3]; });
if (process.env.ALLOYS) for (const id in ALLOYS) row('* ' + id, r => r.alloys.push(id));
out.sort((a, b) => b[0] - a[0]); console.log("  by:", Object.entries(base.by).map(([k, v]) => k + " " + (v / base.dmg * 100).toFixed(0) + "%").join(", ")); console.log(`${gun}, level ${level}, layer ${+layer + 1}, alone ${(base.dmg / seeds / TURNS).toFixed(0)} damage a turn, ${(base.rocks / seeds / TURNS).toFixed(1)} rocks\n` + out.map(o => '  ' + o[1]).join('\n'));
