// What stays between runs, kept in this browser, one save for each account that plays here (account.js carries it further). Every read is checked: a damaged save becomes a fresh one, never a crash.
// v2 began everyone again from nothing (new guns, new ground). Only the settings came along.
import { SHOP, GOALS, GUNS, ALLOYS, ABIL, PARTS, BENCH, BENCHCOST, HEATS, FOES, SEAMS } from './data.js';
import { guns } from './run.js';
const GUEST = 'downdeep.v2', WHO = 'downdeep.who', num = (v, d = 0) => Number.isFinite(v) ? v : d, NUMS = ['runs', 'wins', 'rocks', 'geodes', 'slabs', 'fallTurn', 'hitTurn', 'clean', 'ore', 'turns', 'press'];
const blank = () => ({ v: 2, ore: 0, shop: {}, bench: {}, goals: [], fresh: [], gun: 'shot', heat: {}, heatMax: {}, best: 0, bestZone: 0, seenBest: 0, seenWare: [], told: [], run: null, seenAb: [], seenGun: ['shot'], alloys: [], kinds: [], met: {}, ground: {}, set: { sound: true, music: true, buzz: true, shake: true, nums: true, point: true }, stats: { ...Object.fromEntries(NUMS.map(k => [k, 0])), gunWon: [] } });
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
let who = (w => w && /^\d+$/.test(w.id) ? w : null)(read(WHO)); const keyOf = w => w ? `${GUEST}.${w.id}` : GUEST; let KEY = keyOf(who);
export function load(key = KEY) { const b = blank(), d = read(key); if (d && typeof d === 'object') return clean(d); const old = read('downdeep.v1')?.set; if (old) for (const k in b.set) if (typeof old[k] === 'boolean') b.set[k] = old[k]; return b; }
// a save from anywhere, with everything in it checked. Longer sight is no longer sold, as it did nothing for half the guns: everyone has it, and what it cost is given back
function clean(d) {
  const b = blank();
  for (const k of ['ore', 'best', 'bestZone']) b[k] = Math.max(0, num(d[k])); for (let i = Math.min(3, num(d.shop?.sight) | 0); i-- > 0;) b.ore += [30, 90, 220][i]; for (const id in SHOP) if (num(d.shop?.[id])) b.shop[id] = Math.min(SHOP[id].cost.length, Math.max(0, d.shop[id] | 0)); for (const g in GUNS) { if (num(d.bench?.[g])) b.bench[g] = Math.min(BENCH.length, Math.max(0, d.bench[g] | 0)); b.heatMax[g] = Math.min(HEATS, Math.max(0, num(d.heatMax?.[g]) | 0)); b.heat[g] = Math.min(b.heatMax[g], Math.max(0, num(d.heat?.[g]) | 0)); }
  const list = (a, ok) => Array.isArray(a) ? [...new Set(a.filter(x => typeof x === 'string' && ok(x)))] : []; b.goals = list(d.goals, x => GOALS.some(f => f.id === x)); b.fresh = list(d.fresh, x => b.goals.includes(x)); b.alloys = list(d.alloys, x => !!ALLOYS[x]); b.seenAb = list(d.seenAb, x => !!(ABIL[x] || PARTS[x])); b.kinds = list(d.kinds, () => true); b.told = list(d.told, () => true); for (let z = 0; z < 7; z++) { if (FOES.some(f => f.id === d.met?.[z])) b.met[z] = d.met[z]; if (Object.hasOwn(SEAMS, d.ground?.[z] ?? '')) b.ground[z] = d.ground[z]; } b.seenBest = Math.min(b.best, num(d.seenBest, b.best)); b.seenWare = Array.isArray(d.seenWare) ? list(d.seenWare, x => !!SHOP[x]) : b.best > 0 ? Object.keys(SHOP).filter(x => b.bestZone >= SHOP[x].tier) : []; b.seenGun = list(d.seenGun, x => !!GUNS[x]); if (guns(b).includes(d.gun)) b.gun = d.gun;
  for (const k in b.set) if (typeof d.set?.[k] === 'boolean') b.set[k] = d.set[k]; for (const k of NUMS) b.stats[k] = Math.max(0, num(d.stats?.[k])); b.stats.gunWon = list(d.stats?.gunWon, x => !!GUNS[x]); b.bestZone = Math.min(b.bestZone | 0, 6);
  if (d.run?.run?.v === 2 && d.run.world && GUNS[d.run.run.gun] && Array.isArray(d.run.world.rocks)) b.run = d.run; return b;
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
// ------------------------------------------------------------ goals: three open at a time, in order
export const tally = () => ({ ...save.stats, zone: save.bestZone, alloys: save.alloys.length, gunWins: save.stats.gunWon.length });
export const progress = f => Math.min(f.n, f.at(tally()));
export const open = (n = 3) => GOALS.filter(f => !save.goals.includes(f.id)).slice(0, n);
export function newGoals() { const got = GOALS.filter(f => !save.goals.includes(f.id) && progress(f) >= f.n); for (const f of got) { save.goals.push(f.id); save.fresh.push(f.id); if (f.ore) save.ore += f.ore; } return got; }
// ------------------------------------------------------------ the workshop, and each gun's bench
export const level = id => save.shop[id] || 0, price = id => SHOP[id].cost[level(id)], forSale = id => save.bestZone >= SHOP[id].tier;
export const benchOf = g => save.bench[g] || 0, benchPrice = g => BENCHCOST[benchOf(g)];
// what is new since you last looked. That is all a red dot ever means: never that something could be bought
const newWares = () => Object.keys(SHOP).filter(id => forSale(id) && !save.seenWare.includes(id));
export const news = () => ({ guns: guns(save).some(g => !save.seenGun.includes(g)), shop: newWares().length > 0, goals: save.fresh.length > 0 });
export function seeWares() { const l = newWares(); if (l.length) { save.seenWare.push(...l); store(); } return l; }
export function buy(id) { const p = price(id); if (p === undefined || p > save.ore || !forSale(id)) return false; save.ore -= p; save.shop[id] = level(id) + 1; store(); return true; }
export function work(g) { const p = benchPrice(g); if (p === undefined || p > save.ore) return false; save.ore -= p; save.bench[g] = benchOf(g) + 1; store(); return true; }
// ------------------------------------------------------------ the run log. Kept here until the server says it has it, so nothing is lost to a bad line
const LOG = 'downdeep.log'; let sending = false;
export function note(o) { try { const l = read(LOG) || []; l.push(o); while (l.length > 60) l.shift(); localStorage.setItem(LOG, JSON.stringify(l)); } catch {} flush(); }
export async function flush() { if (sending) return; sending = true; try { for (;;) { const l = read(LOG) || []; if (!l.length) break; const r = await fetch('log', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(l[0]) }); if (!r.ok && r.status !== 400 && r.status !== 413) break; const m = read(LOG) || []; m.shift(); localStorage.setItem(LOG, JSON.stringify(m)); } } catch {} sending = false; }
