// What stays between runs, kept in this browser, one save for each account that plays here (account.js carries it further). Every read is checked: a damaged save becomes a fresh one, never a crash.
// v2 began everyone again from nothing (new guns, new ground). Only the settings came along.
import { SHOP, UNLOCK, GUNS, GUNABIL, TREE, LEVELS, ALLOYS, ABIL, any, HEATS, FOES, BOSSES, SEAMS, FARSEAMS, BANLEAST, FIRSTWIN, FIRSTOUT, LOOKS, CENTRE, HOLE, LAST, SPACE, gunLevel, spent, reachable } from './data.js';
import { guns, known } from './run.js';
const GUEST = 'downdeep.v2', WHO = 'downdeep.who', num = (v, d = 0) => Number.isFinite(v) ? v : d, NUMS = ['runs', 'wins', 'rocks', 'geodes', 'slabs', 'fallTurn', 'hitTurn', 'clean', 'ore', 'turns', 'press', 'dark', 'gas', 'fell', 'gems', 'vents', 'brink', 'streak', 'outs', 'moons', 'lit', 'murk', 'bosses'];
const blank = () => ({ v: 2, ore: 0, shop: {}, xp: {}, tree: {}, did: {}, own: {}, got: [], fresh: [], freshGun: [], haveGun: ['shot'], home: [], gun: 'shot', heat: 0, heatMax: 0, best: 0, bestZone: 0, seenBest: 0, seenWare: [], told: [], run: null, seenAb: [], alloys: [], kinds: [], saw: [], met: {}, ground: {}, looks: { own: [], metal: {}, shot: 'plain', trail: 'plain' }, seenLook: [], era: 2, set: { sound: true, music: true, buzz: true, shake: true, nums: true, point: true, auto: false }, stats: { ...Object.fromEntries(NUMS.map(k => [k, 0])), gunWon: [], gunOut: [], beat: [] } });
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
let who = (w => w && /^\d+$/.test(w.id) ? w : null)(read(WHO)); const keyOf = w => w ? `${GUEST}.${w.id}` : GUEST; let KEY = keyOf(who);
export function load(key = KEY) { const b = blank(), d = read(key); if (d && typeof d === 'object') return clean(d); const old = read('downdeep.v1')?.set; if (old) for (const k in b.set) if (typeof old[k] === 'boolean') b.set[k] = old[k]; return b; }
// Before 1.3.0 a gun had a bench and all goals stood in one list. A bench step is a level now, with its point to spend; what goals and benches had opened stays open,
// and where a part has become a skill its first point is already there
const WAS = { g1: 'key', g2: 'acid', g4: 'cave', g5: 'arc', g7: 'echo', g8: 'bank', g9: 'facet', g12: 'frac', g14: 'brake', g16: 'quake', g17: 'back' }, MADE = { shot: [], slug: ['sledge'], scatter: [null, null, 'choke'], needle: ['pins', null, 'core'], prism: [null, 'wide'], comet: [null, 'ember'] };
function renew(d) {
  if (d.xp || !(d.bench || d.goals)) return d; const o = { ...d, xp: {}, tree: {}, own: {}, did: {}, got: (Array.isArray(d.goals) ? d.goals : []).map(g => WAS[g]).filter(Boolean), saw: d.kinds, stats: { ...d.stats, beat: BOSSES.slice(0, Math.max(0, num(d.bestZone))).map(b => b.id) } };
  for (const g in GUNS) { const b = Math.min(LEVELS.length, Math.max(0, num(d.bench?.[g]) | 0)); if (!b) continue; o.xp[g] = LEVELS.slice(0, b).reduce((a, q) => a + q, 0); if (b >= 2 && (g === 'scatter' || g === 'prism')) o.tree[g] = [1, 1]; o.own[g] = MADE[g].filter((id, i) => id && b >= [2, 5, 8][i]); }
  o.haveGun = Object.keys(GUNS).filter(g => GUNS[g].past <= num(d.bestZone)); return o;
}
// a look is written down as kind:name, and a metal as metal:gun:name
const isLook = x => { const [k, a, m] = x.split(':'); return k === 'metal' ? !!GUNS[a] && !!LOOKS.metal[m]?.cost : (k === 'shot' || k === 'trail') && m === undefined && Object.hasOwn(LOOKS[k], a) && !!LOOKS[k][a].cost; };
// a save from anywhere, with everything in it checked. What is no longer sold in the workshop: what it cost is given back
const GONE = [['sight', [30, 90, 220]], ['fifth', [2500]], ['swap', [900]]];
// goal(id): what a gun's own ability asks for, if anything
const goal = id => ABIL[id].goal;
function clean(d) {
  d = renew(d); const b = blank(), list = (a, ok) => Array.isArray(a) ? [...new Set(a.filter(x => typeof x === 'string' && ok(x)))] : [];
  // before there was a black hole you could go on past the centre, back up
  for (const k of ['ore', 'best', 'bestZone']) b[k] = Math.max(0, num(d[k])); b.bestZone = Math.min(b.bestZone | 0, LAST); if (b.best > CENTRE && b.best < SPACE[0].from) b.best = CENTRE; for (const [id, cost] of GONE) for (let i = Math.min(cost.length, num(d.shop?.[id]) | 0); i-- > 0;) b.ore += cost[i]; for (const id in SHOP) if (num(d.shop?.[id])) b.shop[id] = Math.min(SHOP[id].cost.length, Math.max(0, d.shop[id] | 0));
  for (const g in GUNS) {
    const xp = Math.max(0, num(d.xp?.[g])); if (xp) b.xp[g] = xp;
    let left = gunLevel(xp).l; const T = TREE[g].map((q, i) => { const n = Math.min(q.v.length, left, Math.max(0, num(d.tree?.[g]?.[i]) | 0)); left -= n; return n; }); T.forEach((n, i) => { if (n && !reachable(T, i)) T[i] = 0; }); if (spent(T)) b.tree[g] = T;
    // guns had parts before they had abilities of their own. Three came with the gun, two do now: whoever has the gun keeps the third
    const own = list([...(Array.isArray(d.own?.[g]) ? d.own[g] : []), ...(d.era || !d.haveGun?.includes?.(g) ? [] : [{ scatter: 'rubber', prism: 'fork', comet: 'twin' }[g]])], x => GUNABIL[g].includes(x) && !!goal(x)); if (own.length) b.own[g] = own; for (const id of GUNABIL[g]) if (goal(id) && num(d.did?.[g]?.[id]) > 0) (b.did[g] ||= {})[id] = Math.min(goal(id).n, d.did[g][id]);
  }
  // pressure was once climbed with each gun on its own: the farthest of them is how far you are
  const far = (v, m) => Math.min(m, Math.max(0, ...(typeof v === 'object' ? Object.values(v || {}) : [v]).map(x => num(x) | 0))); b.heatMax = Math.max(b.bestZone >= HOLE ? 1 : 0, far(d.heatMax, HEATS)); b.heat = typeof d.heat === 'number' ? far(d.heat, b.heatMax) : far(d.heat?.[d.gun], b.heatMax);
  // four abilities became parts of the guns they worked with: whoever had earned them has those parts
  for (const id of ['bank', 'back']) if (Array.isArray(d.got) && d.got.includes(id)) if (!b.own.shot?.includes(id)) (b.own.shot ||= []).push(id); b.own = Object.fromEntries(Object.keys(GUNS).filter(g => b.own[g]).map(g => [g, b.own[g]]));
  // Follow-through and Cave-in are one
  for (const k of ['got', 'fresh', 'home', 'seenAb']) if (Array.isArray(d[k])) d[k] = [...new Set(d[k].map(x => x === 'through' ? 'cave' : x))];
  b.got = list(d.got, x => !!UNLOCK[x]); b.fresh = list([...(Array.isArray(d.fresh) ? d.fresh : []), ...(Array.isArray(d.freshPart) ? d.freshPart.map(x => String(x).split(':')[1]) : [])], x => b.got.includes(x) || !!ABIL[x]?.gun && !!b.own[ABIL[x].gun]?.includes(x)); b.freshGun = list(d.freshGun, x => !!GUNS[x]); b.haveGun = [...new Set(['shot', ...list(d.haveGun, x => guns(b).includes(x))])]; b.alloys = list(d.alloys, x => !!ALLOYS[x]); b.seenAb = list(d.seenAb, x => !!any(x)); b.home = list(d.home, x => known(b).includes(x)).slice(0, b.shop.ban || 0); for (const k of ['kinds', 'saw', 'told']) b[k] = list(d[k], () => true); for (let z = 0; z <= LAST; z++) { if (z < HOLE && FOES.some(f => f.id === d.met?.[z])) b.met[z] = d.met[z]; if (Object.hasOwn(z < HOLE ? SEAMS : FARSEAMS, d.ground?.[z] ?? '')) b.ground[z] = d.ground[z]; } b.seenBest = Math.min(b.best, num(d.seenBest, b.best)); b.seenWare = list(d.seenWare, x => !!SHOP[x]); if (guns(b).includes(d.gun)) b.gun = d.gun;
  for (const k in b.set) if (typeof d.set?.[k] === 'boolean') b.set[k] = d.set[k]; for (const k of NUMS) b.stats[k] = Math.max(0, num(d.stats?.[k])); b.stats.gunWon = list(d.stats?.gunWon, x => !!GUNS[x]); b.stats.gunOut = list(d.stats?.gunOut, x => !!GUNS[x]); b.looks.own = list(d.looks?.own, isLook); b.seenLook = list(d.seenLook, isLook); for (const k of ['shot', 'trail']) if (b.looks.own.includes(k + ':' + d.looks?.[k])) b.looks[k] = d.looks[k]; for (const g in GUNS) if (b.looks.own.includes(`metal:${g}:${d.looks?.metal?.[g]}`)) b.looks.metal[g] = d.looks.metal[g]; b.stats.beat = list(d.stats?.beat, x => FOES.some(f => f.id === x));
  // guardians were not counted before 1.11.2: at least as many as the rest of the save shows
  { const S = b.stats; S.bosses = Math.max(S.bosses, S.beat.length, S.clean, S.brink, S.wins * HOLE + S.outs * (LAST + 1 - HOLE)); }
  if ([2, 3, 4, 5, 6].includes(d.run?.run?.v) && d.run.world && GUNS[d.run.run.gun] && Array.isArray(d.run.world.rocks)) b.run = d.run; return b;
}
// the game can move to another address: the old one sends the save along in the link, and the new one takes it if it has nothing of its own
const pack = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_'), unpack = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
if (location.hash.startsWith('#save=')) { try { const s = unpack(location.hash.slice(6)); if (JSON.parse(s)?.v === 2 && !(read(GUEST)?.stats?.runs > 0)) localStorage.setItem(GUEST, s); } catch {} history.replaceState(null, '', location.pathname + location.search); }
export const moving = (() => { const to = document.documentElement.dataset.moved; if (!to || to === location.origin) return false; const s = localStorage.getItem(KEY); location.replace(to + '/' + (s ? '#save=' + pack(s) : '')); return true; })();
export const save = load(); let broke = false;
export function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); broke = false; } catch { broke = true; } if (who) setSync({ ...sync(), dirty: true }); heard?.(); return !broke; }
// ------------------------------------------------------------ accounts: which save is in use, and how it stands against the server's copy
// a made-up name for this browser, so it knows its own saves again
export const device = (() => { const K = 'downdeep.device'; let d = null; try { d = localStorage.getItem(K); if (!/^[\w-]{16,40}$/.test(d || '')) localStorage.setItem(K, d = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('')); } catch {} return d; })();
let heard = null; export const onStore = f => { heard = f; }, account = () => who, slot = () => save, guest = () => load(GUEST);
export const played = d => !!d && (d.stats?.runs > 0 || d.ore > 0 || !!d.run);
export const sync = () => ({ rev: 0, dirty: false, ...(who && read('downdeep.sync.' + who.id)) });
export function setSync(o) { if (who) try { localStorage.setItem('downdeep.sync.' + who.id, JSON.stringify(o)); } catch {} return o; }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
export function replace(d) { Object.assign(save, d ? clean(d) : blank()); keep(); }
export function setAccount(w) {
  if (!w && who && !sync().dirty) for (const k of [KEY, 'downdeep.sync.' + who.id]) localStorage.removeItem(k);      // signed out, and all of it is safe in the account: leave nothing behind
  const same = w?.id === who?.id; who = w && { id: w.id, name: w.name }; try { who ? localStorage.setItem(WHO, JSON.stringify(who)) : localStorage.removeItem(WHO); } catch {} KEY = keyOf(who); if (!same) Object.assign(save, load());
}
export function dropGuest() { try { localStorage.removeItem(GUEST); } catch {} }
export function wipe() { const set = save.set; Object.assign(save, blank(), { set }); store(); }
// ------------------------------------------------------------ goals. An ability's is shown once you have met what it is about, that of a gun's own always is
export const seen = id => !UNLOCK[id].see || (UNLOCK[id].see === 'boss' ? save.saw.some(k => k.startsWith('boss-')) : save.saw.includes(UNLOCK[id].see)), progress = id => save.got.includes(id) ? UNLOCK[id].n : Math.min(UNLOCK[id].n, UNLOCK[id].at(save.stats));
export const owns = id => !goal(id) || !!save.own[ABIL[id].gun]?.includes(id), toward = id => Math.min(goal(id).n, save.did[ABIL[id].gun]?.[id] || 0);
// what has been earned since it was last asked: [sort, id]
export function earn() {
  const out = [], news = g => { if (!save.freshGun.includes(g)) save.freshGun.push(g); }; for (const g of guns(save)) if (!save.haveGun.includes(g)) { save.haveGun.push(g); news(g); out.push(['gun', g]); }
  for (const g in GUNS) for (const id of GUNABIL[g]) if (!owns(id) && toward(id) >= goal(id).n) { (save.own[g] ||= []).push(id); save.fresh.push(id); out.push(['ability', id]); }
  for (const id in UNLOCK) if (!save.got.includes(id) && progress(id) >= UNLOCK[id].n) { save.got.push(id); save.fresh.push(id); out.push(['ability', id]); } return out;
}
// the end of a run, however it came: all it brought. Returns what is worth showing
export function bank(run, w) {
  const S = save.stats, n = run.n, g = run.gun, was = gunLevel(save.xp[g] || 0); S.runs++; for (const k of ['rocks', 'geodes', 'slabs', 'dark', 'gas', 'clean', 'turns', 'fell', 'gems', 'vents', 'brink', 'moons', 'lit', 'murk', 'bosses']) S[k] += n[k] || 0; S.streak = Math.max(S.streak, n.streak || 0); S.ore += run.ore; S.fallTurn = Math.max(S.fallTurn, n.fellMax); S.hitTurn = Math.max(S.hitTurn, n.hitMax); for (const id of run.beat) if (!S.beat.includes(id)) S.beat.push(id);
  for (const id in run.did) { const q = ABIL[id]?.goal; if (!q) continue; const D = save.did[g] ||= {}; D[id] = Math.min(q.n, q.top ? Math.max(D[id] || 0, run.did[id]) : (D[id] || 0) + run.did[id]); }
  const first = (run.won && S.wins === 1 && !run.paid ? FIRSTWIN : 0) + (run.out && S.outs === 1 && !run.paid ? FIRSTOUT : 0); run.paid = 1; save.xp[g] = (save.xp[g] || 0) + run.gx; const now = gunLevel(save.xp[g]); if (now.l > was.l && points(g) > 0 && !save.freshGun.includes(g)) save.freshGun.push(g);
  save.ore += Math.floor(run.ore) + first; save.best = Math.max(save.best, run.won ? CENTRE : 0, w.deep); save.bestZone = Math.max(save.bestZone, run.won ? HOLE - 1 : 0, w.state === 'hole' ? 0 : w.gen.zone); save.run = null; return { got: earn(), was, now, first };
}
// ------------------------------------------------------------ guns: a point for every level
export const treeOf = g => save.tree[g] || [0, 0, 0, 0, 0, 0], points = g => gunLevel(save.xp[g] || 0).l - spent(treeOf(g));
export function skill(g, i) { const T = [...treeOf(g)]; if (points(g) < 1 || T[i] >= TREE[g][i].v.length || !reachable(T, i)) return false; T[i]++; save.tree[g] = T; store(); return true; }
export function lookAt(g) { const i = save.freshGun.indexOf(g); if (i < 0) return false; save.freshGun.splice(i, 1); store(); return true; }
// ------------------------------------------------------------ the workshop
export const level = id => save.shop[id] || 0, price = id => SHOP[id].cost[level(id)];
// the second shelf is there once you have been through the black hole. needs: what must be yours first
export const wares = () => Object.keys(SHOP).filter(id => !SHOP[id].far || save.bestZone >= HOLE), lacks = id => { const n = SHOP[id].needs; return n && !level(n) ? n : null; };
// What is new since you last looked. That is all a red dot ever means: never that something could be bought. A dot always leads to another, down to the new thing
// itself, and goes out when that has been on the screen. A workshop never opened is new as a whole: nothing in it to point at
const newWares = () => wares().filter(id => !save.seenWare.includes(id));
const newPoint = g => save.freshGun.includes(g) && points(g) > 0;
export const newOn = (g, tab) => tab === 'skills' ? newPoint(g) : tab === 'looks' && newLooks(g).length > 0;
// another gun's place on the rack: the gun itself, a point or a metal for it
export const newGun = g => save.freshGun.includes(g) || newLooks(g).some(q => q[0] === 'metal');
export const news = () => ({ guns: guns(save).some(g => g === save.gun ? ['skills', 'looks'].some(t => newOn(g, t)) : newGun(g)), shop: save.seenWare.length > 0 && newWares().length > 0, goals: save.fresh.length > 0 });
// active: the ones on that page alone
export const newAbils = active => save.fresh.filter(id => !!ABIL[id] !== active);
export function seeAbils(active) { const l = newAbils(active); if (l.length) { save.fresh = save.fresh.filter(id => !l.includes(id)); store(); } return l; }
export function seeWares() { const l = newWares(), some = save.seenWare.length > 0; if (l.length) { save.seenWare.push(...l); store(); } return some ? l : []; }
export function buy(id) { const p = price(id); if (p === undefined || p > save.ore || lacks(id) || !wares().includes(id)) return false; save.ore -= p; save.shop[id] = level(id) + 1; store(); return true; }
// ------------------------------------------------------------ looks: a goal opens one, then it is bought, then it is simply worn or not
export const lookKey = (kind, id, gun) => kind === 'metal' ? `metal:${gun}:${id}` : `${kind}:${id}`, hasLook = (kind, id, gun) => !LOOKS[kind][id].cost || save.looks.own.includes(lookKey(kind, id, gun)), wears = (kind, id, gun) => id === (kind === 'metal' ? save.looks.metal[gun] || 'steel' : save.looks[kind]);
// what opens it: [what to do, how far, out of, whether you know of it yet]
export function lookGoal(kind, id, gun) {
  const q = LOOKS[kind][id]; if (!q.cost) return ['', 1, 1, true]; if (q.level) return [`Reach level ${q.level} with this gun`, Math.min(q.level, gunLevel(save.xp[gun] || 0).l), q.level, true]; if (q.out) return ['Get out of the galaxy with this gun', save.stats.gunOut.includes(gun) ? 1 : 0, 1, save.bestZone >= HOLE];
  return [q.text, Math.min(q.n, q.at(save.stats)), q.n, !q.see || save.saw.includes(q.see)];
}
export const opened = (kind, id, gun) => { const [, p, n] = lookGoal(kind, id, gun); return p >= n; };
export function wear(kind, id, gun) { if (!hasLook(kind, id, gun)) return false; if (kind !== 'metal') save.looks[kind] = id; else if (id === 'steel') delete save.looks.metal[gun]; else save.looks.metal[gun] = id; store(); return true; }
export function buyLook(kind, id, gun) { const p = LOOKS[kind][id].cost; if (hasLook(kind, id, gun) || !opened(kind, id, gun) || save.ore < p) return false; save.ore -= p; save.looks.own.push(lookKey(kind, id, gun)); return wear(kind, id, gun); }
// the ones that can be bought and have not been looked at since. gun: only what shows on that gun's page
const allLooks = gun => [...(gun ? [gun] : guns(save)).flatMap(g => Object.keys(LOOKS.metal).map(id => ['metal', id, g])), ...['shot', 'trail'].flatMap(k => Object.keys(LOOKS[k]).map(id => [k, id]))];
export const looksOn = () => save.bestZone > 0, newLooks = gun => looksOn() ? allLooks(gun).filter(q => LOOKS[q[0]][q[1]].cost && !hasLook(...q) && opened(...q) && !save.seenLook.includes(lookKey(...q)) && !(q[0] === 'shot' && GUNS[gun || save.gun].light)) : [];
export function seeLooks(gun, kind) { const l = newLooks(gun).filter(q => !kind || q[0] === kind).map(q => lookKey(...q)); if (l.length) { save.seenLook.push(...l); store(); } return l; }
// abilities you never want to be offered: as many as were paid for, and never so many that there is nothing left to choose from
export const pool = () => known(save).filter(id => !save.home.includes(id));
export function stay(id) { const l = save.home, i = l.indexOf(id); if (i >= 0) l.splice(i, 1); else { if (pool().length <= BANLEAST) return 'few'; if (l.length >= level('ban')) return 'full'; l.push(id); } store(); return ''; }
// ------------------------------------------------------------ the run log. Kept here until the server says it has it, so nothing is lost to a bad line
const LOG = 'downdeep.log'; let sending = false;
export function note(o) { try { const l = read(LOG) || []; l.push(o); while (l.length > 60) l.shift(); localStorage.setItem(LOG, JSON.stringify(l)); } catch {} flush(); }
export async function flush() { if (sending) return; sending = true; try { for (;;) { const l = read(LOG) || []; if (!l.length) break; const r = await fetch('log', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(l[0]) }); if (!r.ok && r.status !== 400 && r.status !== 413) break; const m = read(LOG) || []; m.shift(); localStorage.setItem(LOG, JSON.stringify(m)); } } catch {} sending = false; }
