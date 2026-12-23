// One player from an empty save, run after run: shops, unlocks, dives again. The question it answers: how many runs to the centre?
// node tools/campaign.js [seed] [gun or "mix"] [skill 0..2] [runs]     env: HP=8 numbers  CAP=seconds  STATE=file to carry on from  Q=1 only the summary
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { play, blank, settle, shopping, guns } from './player.js';
import { HP, GOALS } from '../public/js/data.js'; import { Rng } from '../public/js/sim.js';
const [seed = 1, gun = 'shot', skill = 1, max = 60] = process.argv.slice(2), E = process.env, t0 = Date.now(), cap = (+E.CAP || 50) * 1000; if (E.HP) HP.at = E.HP.split(',').map(Number);
const file = E.STATE, S = file && existsSync(file) ? JSON.parse(readFileSync(file)) : { save: blank(), n: 0, sec: 0, first: {}, line: [] }, R = new Rng(seed * 31 + S.n); let won = S.first[7];
while (S.n < +max && !won && Date.now() - t0 < cap) {
  const have = guns(S.save), g = gun === 'mix' ? (R.next() < .5 ? have[have.length - 1] : R.pick(have)) : have.includes(gun) ? gun : 'shot', t1 = Date.now(), r = play(S.save, { gun: g, seed: seed * 1000 + S.n, skill: +skill, cap: Math.max(20000, cap - (t1 - t0)) }); if (r.cut) { console.log('  cut short'); break; }
  S.n++; S.sec += r.sec; const got = settle(S.save, r), bought = shopping(S.save, g), z = Math.floor(r.z); for (let k = 1; k <= z; k++) S.first[k] ||= S.n; won = S.first[7]; S.line.push((r.z + 1).toFixed(1));
  if (!E.Q) console.log(`  run ${S.n} ${g} ended ${(r.z + 1).toFixed(1)} | ${(r.sec / 60).toFixed(1)} min, ${r.T} turns, ${r.picks.length} picks ${r.run.mods.length} parts | +${r.run.ore | 0} ore | ${got.map(x => x.gun || x.abil || 'ore').join(' ') || '-'} | bought ${bought.join(' ') || '-'}`);
}
if (file) writeFileSync(file, JSON.stringify(S)); console.log(`seed ${seed} ${gun} skill ${skill}: ${S.n} runs, ${(S.sec / 3600).toFixed(1)} h | got past layer 1..7 on run ${[1, 2, 3, 4, 5, 6, 7].map(k => S.first[k] || '-').join(' ')} | ${S.line.join(' ')}`);
