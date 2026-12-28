// What a gun, its shots and their trails can look like. Looks only: nothing here has a size, a speed or a number the rules know about.
// A colour that tells you something (acid, marked, split, hot) always wins over a look.
import { TAU, mix, alpha } from './pen.js';
export const STEEL = ['#e9ebee', '#a9b0bc', '#6d7484', '#3d4352'], BRASS = ['#f1d8a4', '#c69a5c', '#8a6238', '#533823'];
// the two metals a gun is turned from. seam: gold run into cracks. etch: the grain of iron that fell from the sky. halo: light round the edge of something black
export const FIN = {
  steel: { S: STEEL, B: BRASS },
  blued: { S: ['#cdd8f2', '#5b72ab', '#374775', '#1f2947'], B: BRASS },
  copper: { S: ['#f6c9a6', '#c27c50', '#86492d', '#4d2819'], B: ['#c9e8d8', '#74ab97', '#467463', '#294840'] },
  obsidian: { S: ['#a39db3', '#332e42', '#1d1929', '#100d18'], B: ['#fbe6ae', '#d8aa4c', '#946a26', '#553c14'], seam: 1 },
  meteor: { S: ['#e6e2da', '#98938c', '#625e5a', '#373432'], B: ['#c9c1b2', '#756e64', '#4b463f', '#2c2925'], etch: 1 },
  horizon: { S: ['#4a4266', '#14111f', '#0b0912', '#060509'], B: ['#fff0cf', '#ffb163', '#cf6231', '#6d2a18'], halo: 1 },
};
const PLAIN = { metal: {}, shot: 'plain', trail: 'plain' }; let from = () => PLAIN, trying = null;
// whose looks are used: the save's. tryOn: something else for one picture, before it is bought
export const dress = f => { from = f; }; export const worn = () => trying || from() || PLAIN; export function tryOn(o, f) { trying = o; try { f(); } finally { trying = null; } }
export const metalOf = gun => FIN[worn().metal?.[gun]] ? worn().metal[gun] : 'steel';

// one flat colour for each, where there is no room for the thing itself: a needle, a pellet far away
export const COL = { plain: '#fbf3e2', pearl: '#f6e4e0', ice: '#bfe4f2', onyx: '#8f88a6', moon: '#c9ccd4', ringed: '#e9c48e', corona: '#ffe2b0' };
// a round shot. dim: on pale ground everything pale gets an edge
export function ball(c, id, x, y, r, t = 0, dim = false) {
  const disc = (f, q = r, dx = 0, dy = 0) => { c.fillStyle = f; c.beginPath(); c.arc(x + dx * r, y + dy * r, q, 0, TAU); c.fill(); }; if (dim && id !== 'ice') disc('#2c2536', r + 1.3);
  if (id === 'pearl') { const g = c.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r * 1.05); g.addColorStop(0, '#ffffff'); g.addColorStop(.4, '#f8e3df'); g.addColorStop(.75, '#cdbfd6'); g.addColorStop(1, '#a9b9c9'); disc(g); }
  else if (id === 'ice') { const a = t * .8, P = (q, n = 6) => { c.beginPath(); for (let i = 0; i < n; i++) c.lineTo(x + Math.cos(a + i / 6 * TAU) * q, y + Math.sin(a + i / 6 * TAU) * q); c.closePath(); c.fill(); }; if (dim) { c.fillStyle = '#2c2536'; P(r * 1.12 + 1.6); } c.fillStyle = '#8cc3dc'; P(r * 1.12); c.fillStyle = '#eafaff'; c.beginPath(); c.moveTo(x, y); for (const i of [3, 4, 5]) c.lineTo(x + Math.cos(a + i / 6 * TAU) * r * 1.12, y + Math.sin(a + i / 6 * TAU) * r * 1.12); c.fill(); c.fillStyle = '#c5e8f5'; P(r * .5); }
  else if (id === 'onyx') { disc('#cfc8e6'); disc('#1a1624', r * .84); disc('#8f88a6', r * .24, -.32, -.36); }
  else if (id === 'moon') { disc('#8f93a0'); disc('#d5d7dd', r * .88, -.1, -.1); if (r > 2.6) for (const [u, v, q] of [[.2, -.3, .24], [-.35, .15, .2], [.25, .4, .16]]) disc('#a5a9b5', r * q, u, v); }
  else if (id === 'ringed') { const ring = (a, b) => { c.save(); c.translate(x, y); c.rotate(-.42); c.scale(1, .32); c.strokeStyle = dim ? '#8a5a2c' : '#f7e2bd'; c.lineWidth = r * .42; c.lineCap = 'butt'; c.beginPath(); c.arc(0, 0, r * 1.62, a, b); c.stroke(); c.restore(); }; ring(Math.PI, TAU); disc('#b87f4c', r * .95); disc('#e9b87c', r * .78, -.12, -.14); ring(0, Math.PI); }
  else if (id === 'corona') { const g = c.createRadialGradient(x, y, r * .7, x, y, r * 2.3), k = dim ? '#c9701c' : '#ffbe6e'; g.addColorStop(0, alpha(dim ? '#c9701c' : '#ffe2b0', .95)); g.addColorStop(.25, alpha(k, .4)); g.addColorStop(1, alpha(k, 0)); disc(g, r * 2.3); disc('#fff3d8', r * 1.08); disc('#0c0a14', r * .92); }
  else disc(COL.plain);
}
// a needle is too thin to wear any of them, so it wears it as a pin does: the shaft takes the one colour, the head at its end is the thing itself
export function head(c, id, x, y, r, t = 0, dim = false) { if (id && id !== 'plain') ball(c, id, x, y, id === 'ringed' ? r * .84 : id === 'corona' ? r * .92 : r, t, dim); }
const h = n => { const q = Math.sin(n * 127.1) * 43758.5453; return q - Math.floor(q); };
// A trail is two things. The streak hangs on the shot. The grains do not: each is left behind where the shot was, and from then on lives its own life there.
// SHED: how many grains a shot leaves in a second, and how long the longest of them lives
export const SHED = { dust: [44, .85], ember: [46, .8], frost: [30, 1.15], star: [42, 1.2], aurora: [52, .75], shift: [15, .6] };
// the streak. P: where the shot has been, newest first. w: how wide it is. gone: how far it has flown in all, so that what waves stays in its place. a: how strong
export function tail(c, id, P, w, t, { seed = 0, a: A0 = 1, dim = false, col = COL.plain, len: long = 34, gone = 0 } = {}) {
  if (P.length < 2) return; let L = 0; const A = [0]; for (let i = 1; i < P.length; i++) A.push(L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); if (L < 2) return; const z = Math.max(.55, Math.min(1.5, w / 9)), tone = k => dim ? mix(k, '#2c2536', .45) : k;
  const on = d => { d = Math.max(0, Math.min(L, d)); let i = 1; while (i < P.length - 1 && A[i] < d) i++; const k = Math.min(1, (d - A[i - 1]) / (A[i] - A[i - 1] || 1)), a = P[i - 1], b = P[i]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, b[1] - a[1], a[0] - b[0]]; };
  // where it bounced, sideways turns gradually and the streak draws in, or a wide one goes square there. The fifth number: how much of it is left
  const turn = Math.max(2, w * .7), at = d => { const p = on(d), a = on(d - turn), b = on(d + turn), x = b[1] - a[1], y = a[0] - b[0]; return [p[0], p[1], x, y, Math.min(1, Math.hypot(x, y) / (Math.min(L, d + turn) - Math.max(0, d - turn) || 1))]; };
  // one shape with one gradient, so nothing overlaps and no seams show
  const taper = (len, col, w0, a0, wave) => {
    const M = Math.min(L, len * z), n = wave ? 28 : 14, l = [], r = [];
    for (let i = 0; i <= n; i++) { const u = i / n, p = at(Math.max(.01, M * u)), m = Math.hypot(p[2], p[3]) || 1, q = w0 * .5 * (1 - u * .85) * Math.max(.45, p[4]), o = wave ? wave(M * u, u) * p[4] ** 2 : 0; l.push([p[0] + p[2] / m * (o + q), p[1] + p[3] / m * (o + q)]); r.unshift([p[0] + p[2] / m * (o - q), p[1] + p[3] / m * (o - q)]); }
    const a = at(.01), b = at(M), g = c.createLinearGradient(a[0], a[1], b[0], b[1]); for (let i = 0; i <= 4; i++) g.addColorStop(i / 4, alpha(tone(typeof col === 'function' ? col(i / 4) : col), a0 * A0 * (1 - i / 4))); c.fillStyle = g; c.beginPath(); for (const p of [...l, ...r]) c.lineTo(p[0], p[1]); c.closePath(); c.fill();
  };
  const sway = (k, s) => (d, u) => Math.sin((gone - d) * .085 / z + t * s + k) * w * .55 * Math.min(1, u * 2.4);
  if (id === 'dust') taper(22, '#d9bd8e', w * .8, .3);
  else if (id === 'ember') { const f = 1 + Math.sin(t * 47 + seed) * .14 + Math.sin(t * 29 + seed * 2) * .14; taper(38 * f, '#e2572a', w * 1.05, .5); taper(22 * f, '#ffc46e', w * .6, .8); }
  else if (id === 'frost') taper(46, '#cfeefb', w * .8, .42);
  else if (id === 'star') taper(70, '#8fa6e8', w * .5, .3);
  else if (id === 'aurora') { taper(130, u => mix('#7fe0c4', '#8a6be0', Math.min(1, u * 1.35)), w * 1.1, .42, sway(0, 7)); taper(110, u => mix('#c9fff0', '#b39cf5', Math.min(1, u * 1.35)), w * .4, .75, sway(2.2, -5)); }
  else if (id === 'shift') { const f = u => u < .3 ? mix('#dfeaff', '#7fa0ff', u / .3) : mix('#7fa0ff', '#f0608f', Math.min(1, (u - .3) / .3)); taper(120, f, w * .9, .6); }
  else taper(long, col, w * .85, .36);
}
// one grain, age seconds after it was left at x, y by a shot flying along u, v (a unit). n: its number, no two alike. down: which way things fall, 1 or -1
export function grain(c, id, x, y, u, v, age, n, w, { dim = false, a: A0 = 1, down = 1 } = {}) {
  const r = h(n), q = h(n * 3 + 1), e = h(n * 7 + 2) - .5, life = SHED[id][1] * (.55 + .45 * q), k = age / life; if (k >= 1 || k < 0 || A0 <= 0) return;
  const z = Math.max(.55, Math.min(1.5, w / 9)), tone = m => dim ? mix(m, '#2c2536', .5) : m, slow = (1 - Math.exp(-age * 4)) / 4, f = 1 - k;
  // it starts somewhere across the width of the shot, and is thrown a little further to that side
  const go = (side, on) => { x += (-v * e * (w * .8 + side * z * slow * 2)) + u * on * z * slow; y += (u * e * (w * .8 + side * z * slow * 2)) + v * on * z * slow; }, dot = (m, R, a) => { c.fillStyle = alpha(m, a * A0); c.beginPath(); c.arc(x, y, Math.max(.1, R), 0, TAU); c.fill(); }, puff = (m, R, a) => { const g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, alpha(m, a * A0)); g.addColorStop(.5, alpha(m, a * A0 * .45)); g.addColorStop(1, alpha(m, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill(); };
  if (id === 'dust') {
    if (r < .3) { go(24, 34); y -= down * 5 * age * z; puff(tone('#d8bb8c'), (4 + 11 * Math.sqrt(k)) * z, .42 * f); return; }
    go(70, 50); y += down * 150 * age * age * z; const s = (1.3 + q * 2.1) * z * (1 - k * k * .6), o = age * (e * 26); c.save(); c.translate(x, y); c.rotate(o); c.fillStyle = alpha(tone(q < .5 ? '#ecd2a4' : '#b8976a'), Math.min(1, f * 1.8) * A0); c.fillRect(-s / 2, -s / 2, s, s * .8); c.restore();
  } else if (id === 'ember') {
    go(60, 42); x += Math.sin(age * 11 + n) * 3 * k * z; y -= down * (12 * age + 46 * age * age) * z; const m = k < .35 ? mix('#fff0c4', '#ffab52', k / .35) : mix('#ffab52', '#b8371c', (k - .35) / .65), l = f * (.72 + .28 * Math.sin(age * 38 + n * 5));
    if (r < .45) puff(m, (6.5 - 2 * k) * z, .55 * l); dot(tone(m), (.7 + r * 1.2) * z * (1 - k * .55), Math.min(1, l * 1.5));
  } else if (id === 'frost') {
    if (r < .25) { go(16, 24); puff(tone('#cfeefb'), (3 + 10 * Math.sqrt(k)) * z, .3 * f); return; }
    go(44, 30); x += Math.sin(age * 4.2 + n) * 4.5 * k * z; y += down * 26 * age * z; const s = (1.7 + q * 2.5) * z * Math.min(1, age * 14), o = n + age * (e * 7); c.strokeStyle = alpha(tone('#eafaff'), Math.min(1, f * 1.7) * .95 * A0); c.lineWidth = Math.max(.7, z * .95); c.beginPath(); for (let i = 0; i < 3; i++) { const g = o + i * TAU / 6; c.moveTo(x - Math.cos(g) * s, y - Math.sin(g) * s); c.lineTo(x + Math.cos(g) * s, y + Math.sin(g) * s); } c.stroke();
  } else if (id === 'star') {
    go(56, 18); const l = Math.min(1, f * 1.6) * (.45 + .55 * Math.sin(age * (9 + q * 7) + n)) ** 2, m = tone(q < .25 ? '#ffd9b0' : q < .6 ? '#cfdcff' : '#ffffff'); dot(m, (.6 + r * .7) * z, Math.max(.25 * f, l));
    if (r < .4) { const s = (2.4 + q * 4) * z * l, b = .55 * z; c.fillStyle = alpha(m, l * A0); c.beginPath(); for (const [i, j] of [[0, -s], [b, -b], [s, 0], [b, b], [0, s], [-b, b], [-s, 0], [-b, -b]]) c.lineTo(x + i, y + j); c.fill(); }
  } else if (id === 'aurora') {
    // rays that stand over the way it came, and sway
    const H = (9 + 17 * r) * z * Math.min(1, age * 7) * (1 - k * .3), o = Math.sin(age * 5 + x * .05) * 4 * k * z, l = Math.sin(Math.min(1, k * 4) * Math.PI / 2) * f * (.7 + .3 * Math.sin(age * 16 + n)); x += e * w; const g = c.createLinearGradient(0, y, 0, y - down * H); g.addColorStop(0, alpha(tone('#8ff0d0'), .5 * l * A0)); g.addColorStop(.45, alpha(tone('#7fb4e6'), .3 * l * A0)); g.addColorStop(1, alpha(tone('#9a6bea'), 0)); c.strokeStyle = g; c.lineWidth = 2.2 * z; c.beginPath(); c.moveTo(x, y); c.lineTo(x + o, y - down * H); c.stroke();
  } else if (id === 'shift') {
    // the waves it sends back: each spreads from where it was sent, and turns from blue to red as it stretches
    const R = (w * .45 + 34 * age * z), g = Math.atan2(-v, -u), m = k < .4 ? mix('#9db8ff', '#b08cf0', k / .4) : mix('#b08cf0', '#ff5f7f', (k - .4) / .6); c.strokeStyle = alpha(tone(m), .8 * f * A0); c.lineWidth = (1.9 - k) * z; c.beginPath(); c.arc(x, y, R, g - .95, g + .95); c.stroke();
  }
}
// every grain that is in the air at a moment, for pictures that are drawn from the clock alone. at(s): where the shot was then: [x, y, u, v]. It flew from t0 to t1
export function wake(c, id, at, w, t, t0, t1, { seed = 0, few = 1, ...o } = {}) {
  const [rate, life] = SHED[id], g = 1 / (rate * few), S = Math.round(seed * 97); for (let i = Math.max(1, Math.ceil((t - life - t0) / g)); i * g + t0 <= Math.min(t, t1); i++) { const s = t0 + i * g, p = at(s, i), m = Math.hypot(p[2], p[3]) || 1; grain(c, id, p[0], p[1], p[2] / m, p[3] / m, t - s, i + S, w, o); }
}
// the Light fires nothing that could leave a trail: its beam takes the colour. [the glow outside, the warmth inside]
export const BEAM = { plain: ['#ffcf8a', '#ffcf8a'], dust: ['#b8976a', '#e3c79a'], ember: ['#e0562a', '#ff9a4c'], frost: ['#8fc8e6', '#cfeefb'], star: ['#7088d8', '#cfdcff'], aurora: ['#8a6be0', '#7fe0c4'], shift: ['#f0608f', '#7fa0ff'] };
