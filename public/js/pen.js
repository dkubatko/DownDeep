// The drawing hand: one typeface, a few easings, and the rock sprites. Rocks are cut once per shape and stamped after that.
import { CELL } from './data.js';
export const FACE = 'Archivo, "Helvetica Neue", Arial, sans-serif', TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
export const ease = { out: k => 1 - (1 - k) ** 3, in: k => k * k * k, io: k => k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2, back: k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2, soft: k => k * k * (3 - 2 * k) };
const rgb = {}; export const hex = h => rgb[h] ||= [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, k) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(lerp(v, q[i], k)).toString(16).padStart(2, '0')).join(''); };
export const alpha = (h, a) => { const [r, g, b] = hex(h); return `rgba(${r},${g},${b},${a})`; };
export const font = (size, w = 600, wd = 'n') => `${w} ${size}px ${wd === 'e' ? 'ArchivoE, ' : wd === 's' ? 'ArchivoS, ' : ''}${FACE}`;
export function type(c, s, x, y, size, color, w = 600, wd = 'n', al = 'left') { c.font = font(size, w, wd); c.textAlign = al; c.textBaseline = 'alphabetic'; c.fillStyle = color; c.fillText(s, x, y); }
export const num = n => { n = Math.ceil(n - 1e-6); return n < 10000 ? '' + n : n < 1e6 ? (n / 1e3).toFixed(n < 1e5 ? 1 : 0) + 'k' : (n / 1e6).toFixed(1) + 'm'; };
export const h2 = (a, b) => { let n = Math.imul(a * 374761393 + b * 668265263 | 0, 1274126177); n ^= n >>> 13; return (Math.imul(n ^ n >>> 16, 1103515245) >>> 0) / 4294967296; };
// light and shade are shifts of hue as much as of value: warm toward the lamp, violet away from it
const hsl = h => { let [r, g, b] = hex(h).map(v => v / 255); const M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m; if (!d) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1)); return [60 * (M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4), s, l]; };
const unh = (h, s, l) => { h = (h % 360 + 360) % 360; const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(h / 60 % 2 - 1)), m = l - c / 2, [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]; return '#' + [r, g, b].map(v => Math.round(clamp(v + m) * 255).toString(16).padStart(2, '0')).join(''); };
const turn = (h, to, by) => { const d = ((to - h + 540) % 360) - 180; return h + Math.sign(d) * Math.min(Math.abs(d), by); }, memo = {};
export const shade = (h, k) => memo['s' + h + k] ||= (() => { const [a, s, l] = hsl(h); return unh(turn(a, 285, 34 * k), clamp(s * (1 + .1 * k)), l * (1 - .52 * k)); })();
export const light = (h, k) => memo['l' + h + k] ||= (() => { const [a, s, l] = hsl(h); return unh(turn(a, 48, 22 * k), clamp(s * (1 + .12 * k)), l + (1 - l) * .62 * k); })();
// a walk round a closed shape with rounded corners, given as [x, y, how round]: points a step apart, each with the way in (nx, ny) and how far along it is (s)
export function walk(P, step = 2.4) {
  const n = P.length, Q = [], unit = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; }, to = (x, y) => { const l = Q[Q.length - 1]; if (l && Math.hypot(x - l.x, y - l.y) < .05) return; Q.push({ x, y }); };
  const C = P.map((p, i) => { const u = unit(P[(i + n - 1) % n], p), v = unit(p, P[(i + 1) % n]), a = Math.acos(clamp(u[0] * v[0] + u[1] * v[1], -1, 1)), l = p[2] * Math.tan(a / 2); return { p, a, A: [p[0] - u[0] * l, p[1] - u[1] * l], B: [p[0] + v[0] * l, p[1] + v[1] * l], l: p[2] * a }; });
  C.forEach((q, i) => { const w = Math.cos(q.a / 2), m = Math.max(2, Math.ceil(q.l / step)); for (let j = 0; j <= m; j++) { const t = j / m, a = (1 - t) ** 2, b = 2 * w * t * (1 - t), e = t * t, d = a + b + e; to((a * q.A[0] + b * q.p[0] + e * q.B[0]) / d, (a * q.A[1] + b * q.p[1] + e * q.B[1]) / d); } const N = C[(i + 1) % n].A, L = Math.hypot(N[0] - q.B[0], N[1] - q.B[1]), k = Math.ceil(L / step); for (let j = 1; j < k; j++) to(lerp(q.B[0], N[0], j / k), lerp(q.B[1], N[1], j / k)); });
  if (Math.hypot(Q[0].x - Q[Q.length - 1].x, Q[0].y - Q[Q.length - 1].y) < .05) Q.pop(); let s = 0; Q.forEach((q, i) => { const a = Q[(i + Q.length - 1) % Q.length], b = Q[(i + 1) % Q.length], [x, y] = unit([a.x, a.y], [b.x, b.y]); q.nx = -y; q.ny = x; q.s = s; s += Math.hypot(b.x - q.x, b.y - q.y); }); return Q;
}
