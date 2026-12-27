// What is one more ability worth to a run that is well under way? Real runs are played, stopped here and there, and carried on for some turns
// from the very same spot: as they were, and with one thing more. Better than worth.js for anything that lives off breaking rock, dropping it or staying alive.
// node tools/value.js [gun] [level] [runs] [turns]     env: BOUGHT=.6  ONLY=ids  CAP=seconds  ALLOYS=1  SPOTS=file: the spots are kept there, so that parts of the work can share them
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { play, full, plan, act, tool } from './player.js';
import { makeWorld, fits, arm } from '../public/js/run.js';
import { ABIL, ACTS, ALLOYS } from '../public/js/data.js';
import { Rng } from '../public/js/sim.js';
const [gun = 'shot', level = 2, runs = 6, turns = 10] = process.argv.slice(2), E = process.env, save = full(+(E.BOUGHT || .6)), spots = [], t0 = Date.now(), cap = (+E.CAP || 55) * 1000, only = E.ONLY?.split(','), copy = o => JSON.parse(JSON.stringify(o));
// two spots to a layer: some way in, and at its guardian
if (E.SPOTS && existsSync(E.SPOTS)) spots.push(...JSON.parse(readFileSync(E.SPOTS, 'utf8'))); else { for (let i = 1; i <= +runs; i++) { const got = new Set(); play(save, { gun, seed: i * 17, skill: 1, god: !!E.GOD, watch: (run, w) => { const z = w.gen.zone, k = z + (w.boss ? 'b' : 'a'); if (z < 1 || w.left || run.owed || w.boss && w.boss.turn < 1 || !w.boss && w.gen.k < 14 || got.has(k)) return; got.add(k); spots.push({ run: copy(run), d: w.dump() }); } }); } if (E.SPOTS) writeFileSync(E.SPOTS, JSON.stringify(spots)); }
const AMP = ['key', 'hot', 'facet', 'bank'], go = (f, id) => {
  let gain = [], rock = 0, lost = 0, n = 0, own = 0, sum = 0; const ID = id === 'keg' ? 'gas' : id === 'under' ? 'fall' : id; for (const [i, q] of spots.entries()) {
    const run = copy(q.run); if (f && f(run) === false) continue; const w = makeWorld(run, copy(q.d)), R = new Rng(i * 97 + 5), was = w.hull, by0 = { ...w.by }; let T = 0, broke = 0; w.drain(); while (T < +turns && w.state === 'aim') { if (!w.left) T++; tool(w); if (w.state !== 'aim') break; act(w, plan(run, w, R, 1), 1 / 90); for (const e of w.drain()) if (e.type === 'smash') broke++; if (w.gen.zone !== q.d.gen.zone) break; }
    let d = 0; for (const k in w.by) if (!AMP.includes(k)) d += w.by[k] - (by0[k] || 0); if (id) { own += (w.by[ID] || 0) - (by0[ID] || 0); sum += d; } gain.push([d / Math.max(1, T), i]); rock += broke / Math.max(1, T); lost += (was - w.hull) / Math.max(1, T); n++;
  } return { gain, rock, lost, n, own: own / (sum || 1) };
}, base = go(null), rows = [], on = new Map(base.gain.map(([d, i]) => [i, d]));
const row = (name, f) => { if (Date.now() - t0 > cap) { console.log('   out of time before', name); return; } const q = go(f, name.replace('+ ', '')); if (!q.n) return; const k = Math.exp(q.gain.reduce((a, [d, i]) => a + Math.log((d + 1) / (on.get(i) + 1)), 0) / q.n), b = go.b ||= base; rows.push([k, `${name.padEnd(10)} ${((k - 1) * 100).toFixed(0).padStart(4)}% more damage a turn (${(q.own * 100).toFixed(0).padStart(2)}% of it its own), rocks ${(q.rock / q.n).toFixed(1)} (${(b.rock / b.n).toFixed(1)}), shields lost in ${turns} turns ${(q.lost / q.n * turns).toFixed(2)} (${(b.lost / b.n * turns).toFixed(2)}), ${q.n} spots`]); };
for (const id of Object.keys(ABIL)) if (fits(id, gun) && (!only || only.includes(id))) row(id, r => { if (r.abil[id] || r.alloys.some(a => ALLOYS[a].of.includes(id))) return false; r.abil[id] = +level; });
// ACTS=1: each active ability, on its own
for (const id of Object.keys(ACTS)) if (only ? only.includes(id) : E.ACTS) row('+ ' + id, r => { r.acts = {}; for (let i = 0; i < +level; i++) arm(r, id); });
// ALLOYS=1: each alloy, and beside it its two halves at level 2 (what you had) and at level 3 (what two slots could have been)
if (E.ALLOYS) for (const [id, A] of Object.entries(ALLOYS)) if (!only || only.includes(id)) { const has = r => A.of.some(x => r.abil[x] || r.alloys.some(a => ALLOYS[a].of.includes(x))), two = l => r => { if (has(r)) return false; for (const x of A.of) r.abil[x] = l; }; row('* ' + id, r => { if (has(r)) return false; r.alloys.push(id); }); row(id + ' 2+2', two(2)); row(id + ' 3+3', two(3)); }
rows.sort((a, b) => b[0] - a[0]); console.log(`${gun}, level ${level}, ${spots.length} spots, ${((Date.now() - t0) / 1000).toFixed(0)} s\n` + rows.map(r => '  ' + r[1]).join('\n'));
