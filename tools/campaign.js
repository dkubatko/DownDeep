// One player from an empty save, run after run: shops, learns, unlocks, dives again. The question it answers: how many runs to the centre?
// node tools/campaign.js [seed] [gun, "mix" or "new" (always the newest)] [skill 0..2] [runs]     env: HP=8 numbers  CAP=seconds  STATE=file to carry on from  Q=1 only the summary
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import K from './keep.js';
import { play, shopping, guns } from './player.js';
import { HP, UNLOCK, MODS, gunLevel } from '../public/js/data.js'; import { Rng } from '../public/js/sim.js';
const [seed = 1, gun = 'shot', skill = 1, max = 60] = process.argv.slice(2), E = process.env, t0 = Date.now(), cap = (+E.CAP || 50) * 1000; if (E.HP) HP.at = E.HP.split(',').map(Number);
const file = E.STATE, S = file && existsSync(file) ? JSON.parse(readFileSync(file)) : { save: null, n: 0, sec: 0, first: {}, line: [], when: {} }, R = new Rng(seed * 31 + S.n), save = K.save; if (S.save) K.replace(S.save); let won = S.first[7];
while (S.n < +max && !won && Date.now() - t0 < cap) {
  const have = guns(save), g = gun === 'mix' ? (R.next() < .5 ? have[have.length - 1] : R.pick(have)) : gun === 'new' ? have[have.length - 1] : have.includes(gun) ? gun : 'shot', t1 = Date.now(), r = play(save, { gun: g, seed: seed * 1000 + S.n, skill: +skill, cap: Math.max(20000, cap - (t1 - t0)) }); if (r.cut) { console.log('  cut short'); break; }
  S.n++; S.sec += r.sec; for (const k of r.saw) if (!save.saw.includes(k)) save.saw.push(k); if (r.won) save.stats.wins++; const b = K.bank(r.run, r.w), bought = shopping(K, g), z = Math.floor(r.z); for (let k = 1; k <= z; k++) S.first[k] ||= S.n; won = S.first[7]; S.line.push((r.z + 1).toFixed(1)); for (const q of b.got) S.when[q[1]] = S.n;
  if (!E.Q) console.log(`  run ${S.n} ${g} ended ${(r.z + 1).toFixed(1)} | ${(r.sec / 60).toFixed(1)} min, ${r.T} turns, ${r.picks.length} picks, ledges ${r.took.join(' ') || '-'} | +${r.run.ore | 0} gems, +${r.run.gx | 0} xp, level ${b.now.l} | ${b.got.map(x => x[1]).join(' ') || '-'} | bought ${bought.join(' ') || '-'}`);
}
if (file) writeFileSync(file, JSON.stringify({ ...S, save })); const late = [...Object.keys(UNLOCK), ...Object.keys(save.xp).flatMap(g => Object.keys(MODS[g]).filter(id => MODS[g][id].goal))].filter(id => !S.when[id]);
console.log(`seed ${seed} ${gun} skill ${skill}: ${S.n} runs, ${(S.sec / 3600).toFixed(1)} h | past layer 1..7 on run ${[1, 2, 3, 4, 5, 6, 7].map(k => S.first[k] || '-').join(' ')} | ${S.line.join(' ')}\n   levels ${Object.entries(save.xp).map(([g, x]) => g + ' ' + gunLevel(x).l).join(', ')} | gems earned ${save.stats.ore | 0}, workshop ${Object.values(save.shop).reduce((a, b) => a + b, 0)} steps | unlocked on run: ${Object.entries(S.when).map(([k, n]) => k + ' ' + n).join(', ')} | not yet: ${late.join(' ') || '-'}`);
