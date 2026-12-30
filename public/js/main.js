// The loop, one finger, and what follows from what.
import { gunLevel, draws, RIG, X0, X1, ROWS, CELL, ZONES, HOLE, CENTRE, zoneAt, KINDS, ALLOYS, ABIL, ACTS, UNLOCK, about, seamAt, HEATS } from './data.js';
import { newRun, fate, migrate, draft, take, makeWorld, stats, learn, mends, gems, hands, fittings, ownOf, tools, room, arm, drop } from './run.js';
import { DT, World } from './sim.js';
import { save, store, earn, bank, treeOf, pool, note, flush } from './save.js';
import { dress } from './looks.js';
import { View } from './view.js';
import { Home } from './home.js';
import { Passage } from './hole.js';
import { Audio } from './audio.js';
import { makeUI } from './ui.js';
import { start as signOn, haptic } from './account.js';
const cv = document.querySelector('#cv'), g = { world: null, run: null, playing: false, aim: { on: false, a: Math.PI / 2, f: .5, ok: false }, hint: null }, view = new View(cv), title = new Home(view), au = new Audio(save.set);
let acc = 0, last = 0, hold = 0, slowmo = 0, ending = null, flyT = 0, passed = null, passage = null, gate = 0;
dress(() => save.looks);
const app = { g, au, view };
app.buzz = p => { if (save.set.buzz && !haptic(p)) try { navigator.vibrate?.(p); } catch {} };
app.refresh = () => { au.levels(); au.wake(); view.calm = !save.set.shake; view.nums = save.set.nums; };
app.busy = () => !title.on || !!title.go; app.changed = () => { app.refresh(); if (title.on && !ui.open()) ui.home(); else if (ui.open()) ui.again?.(); };
app.home = () => { if (title.show(save)) store(); document.body.classList.remove('off'); au.go('home', 0); au.slow(false); };
app.leave = () => { g.playing = false; view.says.hidden = true; g.world = null; g.run = null; g.hint = g.using = null; ending = null; gate = 0; document.body.classList.remove('lost'); };
app.shut = () => { if (g.playing) { ui.paint(zoneAt(g.world.here())); ui.bar(); ui.strip(g.run); au.slow(false); if (later) { later = false; auto(); } } };
app.ledgeOre = () => gems(g.run, g.world); app.ledgeMend = () => mends(g.run);

// ------------------------------------------------------------ beginning and ending
const saveRun = () => { save.run = { run: g.run, world: g.world.dump(), passed }; store(); };
function begin(run, from, was, held) { g.run = run; g.world = makeWorld(run, from); g.playing = true; g.hint = null; passed = was ?? null; ending = null; g.carry = g.using = null; document.body.classList.remove('lost'); view.reset(); view.shown = undefined; view.dead = 0; gate = 0; title.on = false; document.querySelector('#home').hidden = true; acc = 0; ui.hide(); mood(); if (!from) saveRun(); if (!held) { document.body.classList.remove('off'); next(); } }
app.dive = () => { if (title.go) return; title.go = .001; document.body.classList.add('off'); au.play('dive'); app.buzz(18); title.then = () => { const r = save.run; if (r) { try { const old = r.run.v < 5 && r.world.gen.zone >= HOLE, run = migrate(r.run, offer(r.run.gun), tools(save)); if (old) { run.in = HOLE; begin(run, null, r.passed == null ? null : HOLE); } else begin(run, r.world, r.passed); return; } catch (e) { console.error(e); save.run = null; store(); } } fresh(); }; };
const offer = gun => [...pool(), ...ownOf(save, gun)], dice = () => Math.random() * 4294967296 >>> 0, fresh = (far, held) => begin(newRun({ far, ...fate({ zone: save.bestZone, met: save.met, ground: save.ground, seed: dice() }), gun: save.gun, shop: save.shop, tree: treeOf(save.gun), xp0: save.xp[save.gun] || 0, pool: offer(save.gun), kit: tools(save), seed: dice(), heat: save.heat, alloys: save.bestZone >= 2, first: save.stats.runs === 0 }), null, null, held);
app.again = far => { au.play('dive'); if (far) app.far(); else fresh(); };
// Down the black hole and out at the other side: from the Centre, or straight from home once you have been there. What is on the screen goes in; `make` puts up the rest
function through(x, y, make, then) { document.body.classList.add('off'); au.play('hole'); app.buzz([20, 60, 30, 60, 40, 60, 60]); passage = new Passage(view, x, y, make); passage.then = () => { document.body.classList.remove('off'); then(); }; }
app.far = () => { if (passage) return; const [x, y] = title.on ? title.spot() : [view.vw / 2, view.vh / 2]; ui.shut(); title.on ? title.render(0) : view.render(g, 0); through(x, y, () => { fresh(true, true); view.render(g, 0); }, next); };
const mood = () => { const w = g.world; au.go(zoneAt(w.here()).id, w.boss ? 1 : 0); };
app.finish = by => {
  const run = g.run, w = g.world; if (!by && !run.won && !run.n.turns) { save.run = null; store(); ui.home(); return; } const d = Math.max(w.deep, run.won ? CENTRE : 0), best = save.best, zone = w.state === 'hole' ? HOLE - 1 : w.here(), got = bank(run, w); store(); report('end', by || 'quit'); au.slow(true); ui.over(run, { d, best, by, zone, ...got }); g.playing = false; if (got.got.length) au.play('geode');
};
const WHY = { rock: 'Rock reached the line.', vent: 'A vent erupted.', plume: 'The Plume erupted.', pulsar: 'A pulsar’s beam hit you.' };

// ------------------------------------------------------------ between turns: the choices you have earned, then the hint worth giving
// Past a guardian there is one thing to take: an active ability, shields, or gems. A full bar never waits
const full = () => { view.lvlDue = 0; view.full = false; au.play('level'); app.buzz(14); };          // heard when the bar is seen to fill
function next() {
  const run = g.run, w = g.world; if (!g.playing) return; if (w.state === 'hole' || w.state === 'out') { gate = .01; return; } if (w.state !== 'aim') return;
  if (run.fits > 0) { outfit(); return; }
  if (passed !== null) { ledge(); return; }
  if (run.owed > 0) { const ids = run.hand?.length ? run.hand : run.hand = draft(run); if (!ids.length) { w.mend(run.owed); run.owed = 0; run.hand = null; } else { if (view.lvlDue || view.full) full(); au.slow(true); deal(ids); return; } }
  if (ui.open()) ui.hide(); turn();
}
let later = false;                                                     // turned on in the pause menu: it begins when that closes
// It is your turn. What Auto wants to use goes off before you can take aim, and what is said waits until it is done
function turn() { saveRun(); if (!auto()) hint(); }
// Auto: true if something is going on now. Its button lights up, and it goes off where there is most to hit, at once
function auto() {
  const w = g.world; if (!save.set.auto || !g.playing || ui.open() || ending || gate || passage) return false; let q, n = 0;
  while (w.state === 'aim' && (q = w.wish()) && w.use(q.id, q.x, q.y)) { n++; ui.pop(q.id); } if (n) for (const e of w.drain()) feel(e); if (n && w.state === 'aim') saveRun(); return w.state === 'use';
}
// you begin at the black hole: the active abilities first, one for every place on your belt
function outfit() { const run = g.run, l = run.offer ||= fittings(run), end = () => { run.fits = 0; run.offer = null; next(); }; if (!l.length) { end(); return; } saveRun(); au.slow(true); ui.kit(l, { none: end, done: id => { run.fits--; run.offer = null; arm(run, id); g.world.refit(stats(run)); next(); } }); }
const go = () => { g.world.refit(stats(g.run)); if (g.run.owed) { next(); return; } ui.hide(); turn(); };
// What a guardian leaves: three active abilities, shields or gems, and one of them is yours. With two hands there is another to take, if anything is left; what the first
// one was is kept with the run. What you are shown stays the same if you go away and come back
function ledge(again) {
  const run = g.run, w = g.world, T = run.took || []; run.offer ||= fittings(run); if (!ui.left(T).length) { passed = null; run.took = null; run.offer = null; go(); return; } au.slow(true); saveRun();
  ui.reward(passed, run.offer, { again, done: (k, id, out) => {
    if (k === 'hull') { w.mend(app.ledgeMend()); au.play('mend'); view.hullPop = 1; } else if (k === 'gems') { if (run.far) run.owed++; else { run.ore += app.ledgeOre(); au.play('ore'); } } else { arm(run, id, out); run.offer = run.offer.filter(x => x !== id); run.picks.push([run.n.turns, id]); }
    run.took = [...T, k]; w.refit(stats(run)); if (run.took.length < hands(run) && ui.left(run.took).length) { ledge(true); return; } passed = null; run.took = null; run.offer = null; go();
  } });
}
// a line in the game's own log on the server it came from, so balance can be judged by real runs. Nothing about you, only the run
const born = Date.now(); function report(what, by) { try { const run = g.run, w = g.world, S = save.stats; note({ v: 2, what, by, at: new Date().toISOString(), mins: Math.round((Date.now() - born) / 6e3) / 10, run: run && { id: run.seed, far: run.far, out: run.out, gun: run.gun, tree: run.tree.join(''), xp: Math.round(run.xp0 + run.gx), heat: run.heat, level: run.level, turns: run.n.turns, rocks: run.n.rocks, ore: Math.floor(run.ore), secs: Math.round(run.secs || 0), picks: run.picks, offers: run.offers, foes: run.foes, seams: run.seams, abil: run.abil, alloys: run.alloys, parts: run.parts, acts: run.acts, won: run.won }, world: w && { zone: w.gen.zone, boss: w.boss?.id, hp: w.boss && Math.round(w.boss.hp / w.boss.max * 100), hull: w.hull, deep: Math.round(w.deep), log: w.log, dmg: Object.fromEntries(Object.entries(w.by).map(([k, v]) => [k, Math.round(v)])) }, save: { shop: save.shop, tree: save.tree, got: save.got.length, own: save.own, runs: S.runs, wins: S.wins, turns: S.turns, best: Math.round(save.best), ore: save.ore } }); } catch {} }
function deal(ids) {
  const run = g.run; saveRun(); ui.draft(ids, { title: 'Choose one', pass: () => { run.owed--; run.hand = null; run.picks.push([run.n.turns, '-']); if (run.owed) { next(); return; } ui.hide(); turn(); }, drop: id => { run.owed--; run.hand = null; run.picks.push([run.n.turns, '-' + id]); drop(run, id); g.world.refit(stats(run)); if (run.owed) { next(); return; } ui.hide(); turn(); }, done: id => {
    run.offers.push(ids.join(' ')); run.hand = null; if (id === null) { deal(run.hand = draft(run)); return; } run.owed--; run.picks.push([run.n.turns, id]); const made = take(run, id); g.world.refit(stats(run)); const on = () => { if (run.owed) { next(); return; } ui.hide(); turn(); }; made ? ui.alloyed(made, on) : on();
  } });
}
// what is worth saying, said once, when it is true
const say = (s, o = {}) => { g.hint = { s, ...o }; }, told = k => save.told.includes(k), once = (k, s, o) => { if (told(k)) return false; save.told.push(k); store(); say(s, o); return true; };
const HOW = { shot: ['Drag to aim, release to fire.', 'drag'], slug: ['You get two lobs per turn. Aim the second while the first still falls, or wait.', 'drag'], scatter: ['Drag farther to tighten the spread.', 'far'], needle: ['Touch where the needles should strike. Drag to bend their path.', 'thread'], prism: ['Hold to fire the beam, move to steer it.', 'sweep'], comet: null };                  // the comet says it in flight, when there is something to tap
// It stays this many seconds, whatever you do meanwhile, or until it is tapped itself. The next one waits for the turn after
const STAY = 10;
function hint() {
  const w = g.world, run = g.run; if (g.hint) return; if (HOW[run.gun] && !told('gun-' + run.gun)) { say(HOW[run.gun][0], { drag: HOW[run.gun][1], gun: 1 }); return; }
  const near = !w.boss && [...w.rocks.values()].some(r => r.cells.some(c => c[1] <= w.top + 1)); if (run.n.turns >= 1 && once('rise', 'The ground rises one row every turn, and farther when there is no rock near the line.')) return; if (near && told('rise') && once('line', 'Rock that reaches the line breaks a shield.', { line: 1 })) return;
  if (run.n.turns >= 2 && !w.boss) { const d = [...w.rocks.values()].filter(r => r.deep && r.cells.every(c => c[1] < w.top + 8)).map(r => [r, w.hung(r).length]).sort((a, b) => b[1] - a[1])[0]; if (d && d[1] > 1 && !told('deep')) { save.told.push('deep'); store(); view.point = d[0]; say('Dark rock holds up the rock around it. Break it to drop the rest.', { r: d[0] }); return; } }
  if (run.xp > 22 && run.level === 1 && !run.picks.length && once('bar', 'Break rock to earn your next ability.', { bar: 1 })) return;
  if (save.set.auto) told('auto') || save.told.push('auto'); else if (Object.keys(run.acts).some(id => told('act-' + ACTS[id].how)) && once('auto', 'Tap Auto to have your active abilities used for you.', { on: '.as .auto' })) return;
  if (!save.set.auto) for (const id in run.acts) { const h = ACTS[id].how; if (!w.boss && w.ready4(id) && !told('act-' + h) && once('acth-' + h, { spot: 'Drag it onto the rock you want to hit.', column: 'Drag it over the column you want to hit.', now: 'Drag it into the shaft to set it off.', turn: 'Tap it, then fire. It works for that turn.' }[h], { act: id, on: `[data-act="${id}"]`, pull: h !== 'turn' })) return; }
  const X = !run.n.turns && seamAt(w.gen.zone, run.seams); if (X && !told('seam-' + X.name)) { save.told.push('seam-' + X.name); store(); say(`${X.name}. ${X.line}`); return; }
  if (w.boss) { const k = 'boss-' + w.boss.id, p = k + (w.boss.phase ? '-' + w.boss.phase : ''); if (!save.kinds.includes(p)) { save.kinds.push(p); if (!save.kinds.includes(k)) save.kinds.push(k); say(about(w.boss), { foe: 1 }); } return; }
  for (const r of w.rocks.values()) if (r.kind !== 'rock' && !r.veil && KINDS[r.kind] && !save.kinds.includes(r.kind) && r.cells.every(c => c[1] < w.top + 8)) { save.kinds.push(r.kind); say(`${KINDS[r.kind].name}. ${KINDS[r.kind].text}`, { r }); return; }
  const Q = w.gates.find(q => Math.max(q.a[1], q.b[1]) < w.top + 8); if (Q && !save.kinds.includes('gate')) { save.kinds.push('gate'); say(`${KINDS.gate.name}. ${KINDS.gate.text}`, { cells: [Q.a, Q.b] }); return; }
  const V = bared && w.rocks.get(bared); if (V && !save.kinds.includes('veil')) { save.kinds.push('veil'); say(`${KINDS.veil.name}. ${KINDS.veil.text}`, { r: V }); }
}
let bared = 0;

// ------------------------------------------------------------ what just happened
const SND = { cut: 'crack', snap: 'geode', piece: 'geode', close: 'quake', dig: 'rise', jump: 'arc', shift: 'quake', swim: 'rise', calm: 'mend', phase: 'boss', shot: 'shot', wall: 'wall', clang: 'clang', burst: 'burst', arc: 'arc', back: 'back', quake: 'quake', erupt: 'erupt', shatter: 'crack', loose: 'crack', home: 'home', boss: 'boss', mended: 'mend', thump: 'thump', lodge: 'lodge', ring: 'clang', recall: 'recall', wire: 'arc', echo: 'thump', fed: 'back', veer: 'veer', muzzle: 'burst', dark: 'dark', under: 'crack', through: 'crack', crack: 'frost', gold: 'gold', geyser: 'geyser', burnt: 'sizzle', warp: 'warp', pulse: 'pulse', weigh: 'rise', link: 'back', meteor: 'veer', struck: 'burst', anti: 'undo', pit: 'pit', wait: 'still', sunk: 'lodge', lit: 'crack', launch: 'geyser', rammed: 'burst', untied: 'back', stun: 'quake', zap: 'arc', scorched: 'sizzle', steam: 'sizzle', paid: 'gold', set: 'still', riposte: 'thump', armed: 'pick', boom: 'boom', bolt: 'bolt', frozen: 'frost', hauled: 'thump', guarded: 'clang', brake: 'still' };
const saw = k => { if (!save.saw.includes(k)) save.saw.push(k); };
function feel(e) {
  const run = g.run, w = g.world, owed = run.owed, r = learn(run, w, e); view.hear(e, w, run); if (run.owed > owed && r !== 'level') view.hear({ type: 'level' }, w, run); if (e.type === 'layer' || e.type === 'boss') report('layer'); if (r === 'gun') { view.hear({ type: 'gun', l: gunLevel(run.xp0 + run.gx).l }, w, run); au.play('gun'); app.buzz(14); } if (r === 'level') { view.hear({ type: 'level' }, w, run); } if (r === 'ore' || r === 'gem') { au.play('ore'); app.buzz(5); } if (r === 'geode') au.play('geode');
  switch (e.type) {
    case 'fire': if (!w.gun.light) au.play('fire'); if (!told('gun-' + run.gun)) save.told.push('gun-' + run.gun); ui.due(); if (g.hint) g.hint.drag = null; if (w.gun.turns && !told('veer') && (!g.hint || g.hint.gun)) say('Tap where the comet should go.'); break; case 'veer': if (!told('veer')) save.told.push('veer'); break; case 'hit': if (e.how === 'shot') au.play(e.crit ? 'crit' : 'hit', e.n); else if (e.how === 'burn') au.play('burn', e.n); break; case 'again': saveRun(); ui.due(); hint(); break;
    case 'smash': au.play(e.how === 'fall' ? 'fall' : 'smash', e.n); if (e.r.cells.length > 2) app.buzz(6); break; case 'rise': au.play('rise'); break; case 'bosshit': if (e.how === 'shot') au.play('bosshit', w.tally?.hits || 0); else if (e.how === 'burn') au.play('burn', 20); break;
    case 'boss': g.hint = null; mood(); saw('boss-' + w.boss.id); { const z = w.gen.zone; if (z < HOLE) save.met[z] = w.boss.id; if (run.seams?.[z]) save.ground[z] = run.seams[z]; else delete save.ground[z]; } break; case 'phase': if (g.hint?.foe) g.hint = null; break; case 'bossdown': if (g.hint?.foe) g.hint = null; au.play('bossdown'); slowmo = 1.1; app.buzz([30, 40, 60]); break; case 'layer': passed = e.zone; mood(); save.bestZone = Math.max(save.bestZone, e.last ? HOLE - 1 : e.zone); break;
    case 'hole': gate = 1.9; saveRun(); if (!run.told) { run.told = true; won(); } break; case 'out': gate = 1.7; if (!run.gone) { run.gone = true; climb(run); save.stats.outs++; if (!save.stats.gunOut.includes(run.gun)) save.stats.gunOut.push(run.gun); report('out'); } saveRun(); break;
    case 'crossed': w.refit(stats(run)); save.bestZone = Math.max(save.bestZone, HOLE); mood(); break; case 'bare': bared = e.r.id; saw('veil'); break;
    case 'ouch': au.play('ouch'); app.buzz([40, 30, 40]); run.by = e.how === 'boss' ? `${(w.boss?.name || 'A guardian').replace(/^Taproot/, 'The Taproot')} reached the line.` : WHY[e.how]; break; case 'wind': au.play('wind'); app.buzz([60, 260, 120]); break;
    case 'dead': au.play('dead'); view.dead = .001; ending = { t: 0 }; app.buzz([40, 30, 40, 110, 160]); document.body.classList.add('lost'); g.hint = null; view.says.hidden = true; document.querySelector('#pause').hidden = true; break;
    case 'pace': case 'mended': case 'paid': case 'armed': ui.due(); break; case 'use': g.using = e.id; ui.due(); if (e.id === 'winch') au.play('rise'); if (e.id === 'dyn') au.play('fizz'); if (e.id === 'drill') au.play('bore'); app.buzz(12); g.aim.on = false; break; case 'used': g.using = null; saveRun(); ui.due(); if (save.set.auto) { if (!auto()) hint(); } break; case 'guarded': app.buzz(20); break; case 'ready': g.using = null; ui.due(); for (const r of w.rocks.values()) if (r.kind !== 'rock' && w.seen(r)) saw(r.kind); next(); break;
  } if (SND[e.type]) au.play(SND[e.type]);
}
// The Centre is broken: that is the win, whatever you do next. It is counted once; the question can be put again if you come back to it later
function won() { const run = g.run, S = save.stats, G = run.gun; run.fresh = climb(run); S.wins++; S.press = Math.max(S.press, run.heat); if (!S.gunWon.includes(G)) S.gunWon.push(G); store(); report('win'); }
// the next step of pressure opens when you get through the Centre, or out of the galaxy, at the last one
const climb = run => save.heatMax <= run.heat && run.heat < HEATS && (save.heatMax = run.heat + 1);
function arrived() {
  const run = g.run, w = g.world; if (w.state === 'out') { au.play('win'); ui.out(run, () => app.finish()); return; }
  au.play('win'); ui.win(run, run.fresh, () => app.finish(), () => { ui.hide(); view.render(g, 0); const [x, y] = view.spot(); through(x, y, () => { w.cross(); for (const e of w.drain()) feel(e); view.shown = undefined; view.render(g, 0); }, () => {}); });
}

// ------------------------------------------------------------ one finger. Most guns: drag, let go. The light burns while you hold; the comet turns where you tap
let from = null, tick = 0, downAt = 0, press = null, early = null;    // press: a finger that came down on the hint, and where. early: one that came down while an ability was still at work; it takes aim once that is done
const point = e => { const [x, y] = view.at(e.clientX, e.clientY), A = g.aim; let dx, dy, q; if (g.world?.gun.lodge) { Object.assign(A, World.draw(from, [Math.max(X0, Math.min(X1, x)), y])); A.ok = y > 16; const n = Math.round(A.a * 24) + Math.round(A.h / 14) * 100; if (n !== tick && A.ok) { tick = n; au.play('aim'); } return; } if (save.set.point) { dx = x - RIG.x; dy = y - RIG.y; q = Math.hypot(dx, dy); A.ok = dy > 16; A.f = draws(q, RIG.x, dx / (q || 1), 95, 330); if (g.world?.gun.heavy) { const a = World.lob(x, y, g.world.gun, g.world.gun.r * g.world.s.size); dx = Math.cos(a); dy = Math.sin(a); } } else { dx = from[0] - x; dy = from[1] - y; q = Math.hypot(dx, dy); dy = Math.abs(dy) < 1e-3 ? 1e-3 : dy; if (dy < 0) { dx = -dx; dy = -dy; } A.ok = q > 14; A.f = draws(q, from[0], (x - from[0]) / (q || 1), 40, 170); } const a = Math.min(Math.PI - .13, Math.max(.13, Math.atan2(dy, dx))), n = Math.round(a * 24); if (n !== tick && A.ok) { tick = n; if (!g.world.ray) au.play('aim'); } A.a = a; };
// An active ability on its way to where it will be used: g.carry = { id, how, at }. It comes off its slot under the finger, or with a tap, and then waits for a touch in the shaft.
// Those for the coming shot need no place: a tap turns them on, another off again
const CARRY = 12; let lift = null; const inShaft = (x, y) => y < view.dock - 4 && y > view.oy - 26;
const drag = e => { const c = g.carry, [x, y] = view.at(e.clientX, e.clientY); c.at = inShaft(e.clientX, e.clientY) ? [Math.max(X0, Math.min(X1, x)), Math.max(0, Math.min(ROWS * CELL, y))] : null; const n = c.at ? (c.how === 'column' ? Math.floor((c.at[0] - X0) / CELL) : Math.round(c.at[0] / 14) * 100 + Math.round(c.at[1] / 14)) : -1; if (n !== tick) { tick = n; if (c.at) au.play('aim'); } };
const away = () => { g.carry = null; ui.due(); }, set4 = () => { const c = g.carry, w = g.world; g.carry = null; if (c?.at && w.use(c.id, ...c.at)) { if (g.hint?.act) g.hint = null; if (!told('act-' + c.how)) save.told.push('act-' + c.how); } ui.due(); };
app.act = id => ({
  down: e => { const w = g.world; lift = null; if (!g.playing || ui.open() || ending || gate || passage || w.state !== 'aim' || !w.ready4(id) || ACTS[id].how === 'turn') return; lift = { id, x: e.clientX, y: e.clientY, was: g.carry?.id }; },
  move: e => { if (!lift) return; if (!lift.on && Math.hypot(e.clientX - lift.x, e.clientY - lift.y) > CARRY) { lift.on = true; g.aim.on = false; g.carry = { id, how: ACTS[id].how }; ui.due(); } if (lift.on) drag(e); },
  up: e => { const l = lift; lift = null; if (!l?.on) return false; e.type === 'pointerup' ? set4() : away(); return true; },
  // false: it is not its time, so the tap asks what it is
  tap: () => { const w = g.world; if (!g.playing || ending || gate || w.state !== 'aim' || !w.ready4(id)) return false; if (ACTS[id].how === 'turn') { w.use(id); for (const e of w.drain()) feel(e); if (!told('act-turn')) save.told.push('act-turn'); saveRun(); } else if (g.carry?.id === id) { away(); au.play('ui'); } else { g.carry = { id, how: ACTS[id].how }; au.play('ui'); ui.due(); } return true; },
});
// All of them or none. Turned on, it begins at once if it is your turn; turned off, what it had turned on for the coming shot is yours to decide again
app.auto = () => { const w = g.world, on = save.set.auto = !save.set.auto; if (!told('auto')) save.told.push('auto'); store(); if (g.hint?.act || g.hint?.on) g.hint = null; away(); later = on && ui.open(); if (!w || w.state !== 'aim' || w.left) return on; if (!on) { for (const id in w.armed) w.use(id); w.drain(); saveRun(); } else auto(); ui.due(); return on; };
cv.addEventListener('pointerdown', e => {
  au.wake(); if (ending && ending.t > .8) { ending.t = 9; return; } if (!g.playing || ui.open() || !e.isPrimary || ending || gate || passage) return; try { cv.setPointerCapture(e.pointerId); } catch {} const w = g.world; if (w.state === 'aim' && e.clientY > view.dock) return; from = view.at(e.clientX, e.clientY); downAt = performance.now(); press = view.onHint(e.clientX, e.clientY) ? [e.clientX, e.clientY] : null; early = w.state === 'use' && !press ? [e.clientX, e.clientY] : null;
  if (w.state === 'aim' && g.carry) { g.carry.on = true; drag(e); return; } if (w.open()) { g.aim.on = true; point(e); } else if (w.ray) { g.aim.lit = true; point(e); w.steer(g.aim.a); w.burn(true); } else { if (!press && w.gun.turns && w.veer(from[0], from[1])) app.buzz(8); hold = downAt; }
});
cv.addEventListener('pointermove', e => { if (!e.isPrimary) return; if (g.carry?.on) { drag(e); return; } if (early && g.world?.state === 'aim' && g.world.open() && Math.hypot(e.clientX - early[0], e.clientY - early[1]) > CARRY) { early = null; hold = 0; g.aim.on = true; } if (g.aim.on) point(e); else if (g.aim.lit && g.world?.ray) { point(e); g.world.steer(g.aim.a); } });
const up = e => { hold = 0; if (!e.isPrimary) return; early = null; const A = g.aim, w = g.world; if (g.carry?.on) { g.carry.on = false; if (e.type === 'pointerup' && g.carry.at) set4(); else g.carry.at = null; return; } if (press && e.type === 'pointerup' && performance.now() - downAt < 400 && Math.hypot(e.clientX - press[0], e.clientY - press[1]) < 12) { g.hint = null; A.ok = false; app.buzz(8); } press = null;
  if (A.lit) { A.lit = false; w?.burn(false); return; } if (!A.on) return; A.on = false; if (e.type === 'pointerup' && A.ok && g.playing && !ui.open() && !w.gun.light && w.fire(A.a, A)) flyT = 0; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
for (const t of ['touchmove', 'gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(t, e => { if (t !== 'touchmove' || !e.target.closest?.('.pane')) e.preventDefault(); }, { passive: false });
document.addEventListener('visibilitychange', () => { if (document.hidden) { au.sleep(); hold = 0; g.aim.on = g.aim.lit = false; g.world?.burn(false); } else { last = 0; flush(); } });
// whatever changes the room there is, and however late the page hears of it: measure again, and draw at once so that nothing blinks
const refit = () => { if (passage) return; if (view.size()) title.on ? title.render(0) : g.world && view.render(g, 0); }; addEventListener('resize', refit); new ResizeObserver(refit).observe(cv);

// ------------------------------------------------------------ the loop
function tickWorld(dt) {
  const w = g.world, now = performance.now(); if (ending) { ending.t += dt; view.dead = ending.t; if (ending.t > 2.4) { const by = g.run.by || WHY.rock; ending = null; app.finish(by); } return; } g.run.secs = (g.run.secs || 0) + dt;
  if (g.hint && view.reads(g)) { g.hint.age = (g.hint.age || 0) + dt; if (g.hint.age > STAY) g.hint = null; }
  if (gate) { gate -= dt; if (gate <= 0) { gate = 0; arrived(); return; } }
  if (w.gun.light && g.aim.on && g.aim.ok && w.state === 'aim' && now - downAt > 230) { g.aim.on = false; g.aim.lit = true; w.fire(g.aim.a); au.play('light'); }
  flyT = w.state === 'fly' && !w.ray ? flyT + dt : 0; const slowGun = w.gun.gain || w.gun.heavy; let sp = g.aim.on ? 1 : hold && now - hold > (w.gun.turns ? 320 : 120) && !w.ray && w.state === 'fly' ? 3 : 1 + Math.min(1.6, Math.max(0, flyT - (slowGun ? 5 : 3.2)) * .32); if (slowmo > 0) { slowmo -= dt; sp = .3; } acc = Math.min(acc + dt * sp, .15); while (acc >= DT) { acc -= DT; w.step(DT); if (w.events.length) for (const e of w.drain()) { feel(e); if (!g.playing) return; } if (ui.open() || ending) { acc = 0; return; } }
}
function frame(now) { requestAnimationFrame(frame); let dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60; last = now; { const q = Math.round(dt / DT) * DT; if (q && Math.abs(dt - q) < .0026) dt = q; }                  // screens keep time better than their clocks: whole steps, or movement stutters
  if (passage) { if (passage.step(dt)) { const p = passage; passage = null; if (g.world) view.render(g, 0); p.then(); } return; }
  if (title.on) { if (title.render(dt) && title.then) { const f = title.then; title.then = null; f(); } return; } if (!g.world) return; if (g.playing && !ui.open()) { tickWorld(dt); if (g.playing && g.world && ui.hue !== zoneAt(g.world.here())) { ui.paint(zoneAt(g.world.here())); mood(); } } if (g.world) { ui.aside(g.playing && !ui.open() && (g.aim.on || g.aim.lit || !!g.carry || g.world.state !== 'aim')); view.render(g, dt); if (view.full) full(); if (view.procs.length) { for (const id of new Set(view.procs)) ui.proc(id); view.procs.length = 0; } } }
const ui = makeUI(app); app.ui = ui; app.refresh(); if (new URLSearchParams(location.search).has('dev')) window.dev = { app, ui, g, save, store, view, title, au, begin, next, newRun, stats, take, arm, ZONES, ALLOYS, ABIL, ACTS, UNLOCK };
const start = () => { if (earn().length) store(); view.size(); ui.home(); requestAnimationFrame(frame); report('open'); signOn(app); }; Promise.race([Promise.all([document.fonts.load('800 20px Archivo'), document.fonts.load('600 20px ArchivoE'), document.fonts.load('600 20px ArchivoS')]), new Promise(r => setTimeout(r, 2500))]).then(start, start);
