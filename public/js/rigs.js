// The six rigs: what hangs on the end of the line. Steel and brass, turned, one lamp each. Drawn pointing down, about 44 tall, the line at 0,-22.
import { TAU, light, shade, mix } from './pen.js';
import { FIN, STEEL, BRASS, metalOf } from './looks.js';
let S = STEEL, B = BRASS; const D = ['#6d7180', '#434857', '#2b2f3b', '#1b1e28'];
let c, ghost = null;
// a turned part: a stack of [y, half-width], shaded as a cylinder lit from the left
function turned(P, M) {
  const path = (a, b) => { c.beginPath(); P.forEach(([y, w], i) => i ? c.lineTo(w * b, y) : c.moveTo(w * b, y)); [...P].reverse().forEach(([y, w]) => c.lineTo(w * a, y)); c.closePath(); c.fill(); };
  if (ghost) { c.fillStyle = ghost; path(-1, 1); return; } c.fillStyle = M[1]; path(-1, 1); c.fillStyle = M[0]; path(-.72, -.3); c.fillStyle = M[2]; path(.34, 1); c.fillStyle = M[3]; path(.8, 1);
}
const poly = (f, ...P) => { c.fillStyle = ghost || f; c.beginPath(); P.forEach(q => c.lineTo(...q)); c.closePath(); c.fill(); }, seam = (y, w, col = '#00000055') => { if (ghost) return; c.fillStyle = col; c.fillRect(-w, y, w * 2, 1); }, cap = () => { turned([[-22, 1.6], [-19, 1.6], [-18.5, 3.6], [-15, 3.6]], B); };
const glass = (x, y, r, lit) => { if (ghost) return; c.fillStyle = D[2]; c.beginPath(); c.arc(x, y, r + 1.2, 0, TAU); c.fill(); c.fillStyle = mix('#d99a50', '#ffe9b8', lit); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.fillStyle = mix('#f3c987', '#ffffff', lit); c.beginPath(); c.arc(x, y, r, 2.4, 5.5); c.fill(); };
const RIGS = {
  // a plumb bob, bored through
  shot(k) { cap(); turned([[-15, 9.8], [-12.5, 11.8], [1, 13], [4, 11.4]], S); turned([[-9.5, 12.7], [-7, 12.8]], B); turned([[4, 10.8], [8.5, 8], [15.5, 4], [18 + k, 3.2]], B); seam(4, 10.8); glass(0, -1.6, 4, k); },
  // short and heavy, a mortar
  slug(k) { cap(); turned([[-15, 6.5], [-12, 12.5], [8 + k, 13.5], [11 + k, 12]], S); turned([[-7, 13], [-3.5, 13.2]], B); turned([[4 + k, 13.6], [7.5 + k, 13.7]], B); turned([[11 + k, 10], [16 + k, 9]], D); glass(0, 0, 3.1, k); },
  // a bell mouth
  scatter(k) { cap(); turned([[-15, 6], [-10, 7.5], [-3, 7.2], [3, 8.5], [9, 12], [14 + k, 17]], B); turned([[14 + k, 17], [16.5 + k, 17.2]], S); seam(-3, 7.2); turned([[-8, 7.8], [-5.5, 7.8]], S); if (!ghost) for (const x of [-10.5, -3.5, 3.5, 10.5]) { c.fillStyle = D[3]; c.beginPath(); c.arc(x, 13 + k, 1.7, 0, TAU); c.fill(); } glass(0, 1.6, 2.7, k); },
  // long, and very thin at the end
  needle(k) { cap(); turned([[-15, 5], [-12, 6.5], [-2, 6.5], [1, 4.6]], S); turned([[-7, 7], [-4.5, 7]], B); for (const q of [-1, 1]) { c.fillStyle = ghost || S[q < 0 ? 1 : 2]; c.fillRect(q * 5.6 - .8, -3, 1.6, 12); } turned([[1, 3.2], [8, 2.5], [23 + k * 1.5, .7]], S); turned([[7, 6.6], [9.5, 6.6]], B); glass(0, -10, 2.1, k); },
  // a lamp and a cut lens
  prism(k) { cap(); turned([[-15, 6], [-12, 10.5], [-6, 10.5]], B); if (ghost) { poly(0, [-11.5, -6], [11.5, -6], [0, 18]); return; } poly('#cfd9dd', [-11.5, -6], [11.5, -6], [0, 18]); poly('#f6f8f4', [-11.5, -6], [-3, -6], [0, 18]); poly('#8fa3ad', [11.5, -6], [3.5, -6], [0, 18]); poly(mix('#f0d9a4', '#ffffff', k), [-3, -6], [3.5, -6], [0, 8]); c.fillStyle = B[2]; c.fillRect(-11.5, -7, 23, 1.4); },
  // a cradle holding one ball
  comet(k) { cap(); turned([[-15, 5], [-12.5, 7], [-10, 7]], B); const ring = (r, w, f, a = 0, b = TAU) => { c.strokeStyle = ghost || f; c.lineWidth = w; c.beginPath(); c.arc(0, 4, r, a, b); c.stroke(); }; ring(14, 3, S[2]); ring(14, 3, S[1], 1.9, 5.2); ring(14.6, 1.2, S[0], 3.1, 4.7); for (const q of [-1, 1]) { c.fillStyle = ghost || (q < 0 ? B[1] : B[2]); c.fillRect(q * 14 - 2, 1, 4, 6); } if (ghost) { c.fillStyle = ghost; c.beginPath(); c.arc(0, 4, 8.5, 0, TAU); c.fill(); } else if (!k) orb(c, 0, 4, 8.5, S); },
};
// a steel ball
export function orb(cc, x, y, r, M = STEEL) { cc.fillStyle = M[2]; cc.beginPath(); cc.arc(x, y, r, 0, TAU); cc.fill(); cc.fillStyle = M[1]; cc.beginPath(); cc.arc(x - r * .1, y - r * .12, r * .86, 0, TAU); cc.fill(); cc.fillStyle = M[0]; cc.beginPath(); cc.arc(x - r * .28, y - r * .32, r * .42, 0, TAU); cc.fill(); }
// k: 0..1 how hard it is firing. off: the ball is out. dark: a silhouette, for one you haven't found. fin: a metal other than the one it wears
export function rig(cc, id, { k = 0, dark = null, off = false, fin = metalOf(id) } = {}) { const F = FIN[fin] || FIN.steel; if (!dark && (F.seam || F.etch || F.halo)) { worked(cc, id, fin, F, k, off); return; } plain(cc, id, dark, F, k, off); }
function plain(cc, id, dark, F, k, off) { c = cc; ghost = dark; S = F.S; B = F.B; c.save(); c.lineCap = 'butt'; c.lineJoin = 'round'; (RIGS[id] || RIGS.shot)(id === 'comet' ? (off ? 1 : 0) : k); c.restore(); ghost = null; S = STEEL; B = BRASS; }
// What is worked into the metal has to stay inside its outline, so these are made once, as sharp as they are needed, and kept
const kept = new Map();
function worked(cc, id, fin, F, k, off) {
  const m = cc.getTransform(), R = Math.min(8, Math.ceil(Math.hypot(m.a, m.b) * 2) / 2 || 1), q = id === 'comet' ? +off : Math.round(k * 4) / 4, key = [id, fin, q, R].join(); let P = kept.get(key);
  if (!P) {
    P = document.createElement('canvas'); P.width = P.height = Math.ceil(64 * R); const g = P.getContext('2d'); g.scale(R, R); g.translate(32, 32); plain(g, id, null, F, q, off); g.globalCompositeOperation = 'source-atop'; g.lineJoin = 'round';
    if (F.etch) { g.lineWidth = .7; for (const a of [.35, 1.4, 2.45]) { g.save(); g.rotate(a); for (let i = -30; i < 30; i += 5) { g.strokeStyle = i % 2 ? 'rgba(255,250,238,.26)' : 'rgba(20,18,16,.24)'; g.beginPath(); g.moveTo(-40, i + a * 7 % 2); g.lineTo(40, i + a * 7 % 2); g.stroke(); } g.restore(); } }
    if (F.seam && id !== 'comet') { g.strokeStyle = 'rgba(247,205,112,.9)'; g.lineWidth = .8; for (const l of [[-14, -9, -6, -4, -8, 2, -1, 8, -3, 17], [12, -13, 7, -8, 10, -1, 5, 6]]) { g.beginPath(); for (let i = 0; i < l.length; i += 2) g.lineTo(l[i], l[i + 1]); g.stroke(); } }
    if (F.halo) { const o = document.createElement('canvas'); o.width = o.height = P.width; const O = o.getContext('2d'); O.drawImage(P, 0, 0); O.globalCompositeOperation = 'source-in'; O.fillStyle = '#ffb163'; O.fillRect(0, 0, o.width, o.height); g.globalCompositeOperation = 'destination-over'; g.setTransform(1, 0, 0, 1, 0, 0); for (const [d, a] of [[2.4, .1], [1.3, .22], [.55, 1]]) { g.globalAlpha = a / 3; for (let i = 0; i < 12; i++) g.drawImage(o, Math.cos(i / 12 * TAU) * d * R, Math.sin(i / 12 * TAU) * d * R); } }
    if (kept.size > 60) kept.clear(); kept.set(key, P);
  }
  cc.drawImage(P, -32, -32, 64, 64);
}
