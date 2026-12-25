// What is only found past the black hole, and what the abilities that come from there look like. Drawn in the ground's units; the view says where and when
import { CELL } from './data.js';
import { TAU, alpha, light, mix, clamp, lerp, ease, h2 } from './pen.js';
const { cos, sin, PI, hypot, atan2 } = Math, disc = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); };

// Wormholes. The two ends of one are the same colour, and what goes in at one is out at the other. open: both ends are in reach
export const FOLD = ['#bcd6ff', '#f2c48c', '#cbb2f4'];
export function gate(c, x, y, r, i, t, open = true) {
  const col = FOLD[(i || 0) % 3], k = open ? 1 : .42, R = r * 1.16; c.save(); c.translate(x, y); c.globalAlpha *= k; const G = c.createRadialGradient(0, 0, 0, 0, 0, R); G.addColorStop(0, '#03040a'); G.addColorStop(.42, '#03040a'); G.addColorStop(.86, mix(col, '#03040a', .7)); G.addColorStop(1, mix(col, '#03040a', .45)); c.fillStyle = G; disc(c, 0, 0, R); c.fill();
  c.lineCap = 'round'; if (open) for (let i = 0; i < 3; i++) for (let j = 0; j < 9; j++) { const u = j / 9, v = (j + 1.1) / 9, q = s => { const a = -t * 1.5 + i / 3 * TAU + (1 - s) * 2.6, d = r * (.34 + .72 * s); return [cos(a) * d, sin(a) * d]; }; c.strokeStyle = alpha(col, .12 + .8 * u); c.lineWidth = r * (.05 + .13 * u); c.beginPath(); c.moveTo(...q(u)); c.lineTo(...q(v)); c.stroke(); }
  c.strokeStyle = light(col, .25); c.lineWidth = 1.7; if (!open) c.setLineDash([3, 5]); disc(c, 0, 0, R); c.stroke(); c.restore();
}

// A pulsar's beam: where it will strike, or where it just did (now: 1 fading to 0). bad: it would strike you
export function ray(c, x, y, x1, y1, col, t, now = 0) {
  const L = hypot(x1 - x, y1 - y); if (L < 1) return; const a = atan2(y1 - y, x1 - x); c.save(); c.translate(x, y); c.rotate(a); c.lineCap = 'butt'; for (const [w, o] of now ? [[22 * now, .3 * now], [11 * now, .7 * now], [4 * now + 1, now]] : [[12, .12], [5, .2]]) { const G = c.createLinearGradient(0, 0, L, 0); G.addColorStop(0, alpha(col, o)); G.addColorStop(1, alpha(col, o * (now ? 1 : .55))); c.fillStyle = G; c.fillRect(0, -w / 2, L, w); }
  if (!now) { c.strokeStyle = alpha(col, .95); c.lineWidth = 1.7; c.setLineDash([9, 7]); c.lineDashOffset = -t * 30; c.beginPath(); c.moveTo(0, 0); c.lineTo(L, 0); c.stroke(); c.setLineDash([]); c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(L, -9); c.lineTo(L, 9); c.stroke(); } c.restore();
}
// which way it swings next: a short arc past its corner
export function swing(c, x, y, face, spin, col) { const a = (face - 1) * TAU / 4, r = 32, to = a + spin * .95; c.save(); c.strokeStyle = c.fillStyle = col; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r, a + spin * .32, to, spin < 0); c.stroke(); const X = x + cos(to) * r, Y = y + sin(to) * r, d = to + spin * PI / 2; c.beginPath(); c.moveTo(X + cos(d) * 7, Y + sin(d) * 7); c.lineTo(X + cos(d + 2.2) * 5, Y + sin(d + 2.2) * 5); c.lineTo(X + cos(d - 2.2) * 5, Y + sin(d - 2.2) * 5); c.fill(); c.restore(); }
// the side it shines from, on its own rock
export function lens(c, w, h, a, col) { c.save(); c.translate(w / 2, h / 2); c.rotate(a); c.fillStyle = col; c.beginPath(); c.moveTo(w / 2 - 1.5, -8); c.quadraticCurveTo(w / 2 - 8, 0, w / 2 - 1.5, 8); c.fill(); c.restore(); }

// a stream: one body, from its first star to its last. P: where they are now
export function river(c, P, col) { if (P.length < 2) return; c.save(); c.lineCap = c.lineJoin = 'round'; for (const [w, o] of [[CELL + 9, .16], [CELL + 2, .5]]) { c.strokeStyle = alpha(col, o); c.lineWidth = w; c.beginPath(); P.forEach(p => c.lineTo(...p)); c.stroke(); } c.restore(); }
// a cell where something will be next turn
export function next(c, x, y, col, t, r = 6) { c.save(); c.strokeStyle = alpha(col, .8); c.lineWidth = 1.7; c.setLineDash([6, 6]); c.lineDashOffset = -t * 9; c.beginPath(); c.roundRect(x - CELL / 2 + 4, y - CELL / 2 + 4, CELL - 8, CELL - 8, r); c.stroke(); c.fillStyle = alpha(col, .09); c.fill(); c.restore(); }
export function chevron(c, x, y, a, col, s = 6) { c.save(); c.translate(x, y); c.rotate(a); c.strokeStyle = col; c.lineWidth = 2.4; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(-s * .5, -s); c.lineTo(s * .5, 0); c.lineTo(-s * .5, s); c.stroke(); c.restore(); }

// Constellation: a line from star to star
export function figure(c, P, col, a = 1) { if (P.length < 2) return; c.save(); c.lineCap = c.lineJoin = 'round'; for (const [w, o] of [[7, .22], [2, .95]]) { c.strokeStyle = alpha(col, o * a); c.lineWidth = w; c.beginPath(); P.forEach(p => c.lineTo(...p)); c.stroke(); } c.restore(); }
// a meteor, k of the way from (x0, y0) to (x, y)
export function meteor(c, x0, y0, x, y, k, big = 1) { const e = k * k * .4 + k * .6, X = lerp(x0, x, e), Y = lerp(y0, y, e), a = atan2(y - y0, x - x0), L = 130 * big * clamp(k * 3), r = 7 * big; c.save(); c.translate(X, Y); c.rotate(a); for (const [w, o, col] of [[1.5, .3, '#ff9a4e'], [.8, .85, '#ffd9a0']]) { const G = c.createLinearGradient(-L, 0, 0, 0); G.addColorStop(0, alpha(col, 0)); G.addColorStop(1, alpha(col, o)); c.fillStyle = G; c.beginPath(); c.moveTo(-L, 0); c.lineTo(0, -r * w); c.arc(0, 0, r * w, -PI / 2, PI / 2); c.lineTo(-L, 0); c.fill(); } c.fillStyle = '#6b3a2a'; c.beginPath(); for (let i = 0; i < 7; i++) { const q = i / 7 * TAU, d = r * (.62 + .2 * h2(i, 3)); c.lineTo(cos(q) * d, sin(q) * d); } c.fill(); c.restore(); }
// Antimatter: rock and its opposite. For a moment there is a hole in the light, and then nothing
export function undo(c, x, y, k, big = 1) { const r = 30 * big, a = ease.out(clamp(k * 2.4)), b = ease.in(clamp(k * 1.5 - .5)), R = r * (a - b); if (R < .3) return; c.save(); c.fillStyle = '#05040c'; disc(c, x, y, R); c.fill(); c.strokeStyle = '#f3ecff'; c.lineWidth = 3.4 * big * (1 - b) + .4; c.stroke(); c.strokeStyle = alpha('#cbb2f4', .5 * (1 - k)); c.lineWidth = 6 * big * (1 - k); disc(c, x, y, r * (1 + k)); c.stroke(); c.restore(); }
