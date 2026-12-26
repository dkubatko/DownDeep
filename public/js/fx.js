// What an ability does to the ground, drawn once for both the shaft and the cards. Nothing here remembers anything: k is how far along it is, 0 to 1,
// t the clock, z the size of a unit (1 in the shaft). Each effect belongs to something: a rock's edge, a column, a blow. None is a symbol hanging in the air.
import { TAU, clamp, lerp, ease, alpha, mix, light, shade, h2 } from './pen.js';
const EMBER = ['#fff1cf', '#ff9f4a', '#c8401c'], DEEP = ['#d2571d', '#c8401c', '#8e2a12'], memo = new Map();
// a shape with an uneven edge
const lump = (c, x, y, R, seed, rough, n = 16) => { const P = Array.from({ length: n }, (_, i) => { const a = i / n * TAU, r = R * (1 - rough * h2(i, seed * 7 + 1 | 0)); return [x + Math.cos(a) * r, y + Math.sin(a) * r]; }); c.beginPath(); P.forEach((p, i) => { const q = P[(i + 1) % n], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; i ? c.quadraticCurveTo(...p, ...m) : (c.moveTo((P[n - 1][0] + p[0]) / 2, (P[n - 1][1] + p[1]) / 2), c.quadraticCurveTo(...p, ...m)); }); };
// an explosion: white in the middle, the colour of what burns around it, and a torn edge that reaches as far as it hurts
export function blaze(c, x, y, R, k, col, { z = 1, seed = 1, pale } = {}) {
  if (k < 0 || k >= 1) return; const o = 1 - k, r = R * ease.out(clamp(k * 1.25)), G = c.createRadialGradient(x, y, 0, x, y, r + 1), hot = pale ? light(col, .5) : '#fff6e2';
  G.addColorStop(0, alpha(hot, .95 * o * o)); G.addColorStop(.3 + .3 * k, alpha(light(col, .4), .6 * o * o)); G.addColorStop(.86, alpha(col, .4 * o)); G.addColorStop(1, alpha(col, .2 * o)); c.fillStyle = G; lump(c, x, y, r, seed, .2); c.fill();
  c.strokeStyle = alpha(light(col, .5), .6 * o * o); c.lineWidth = z * (2.6 * o + .3); c.stroke();
}
// a blow that travels: pointed at both ends, bright where it is, nothing where it was
export function streak(c, x0, y0, x1, y1, k, col, w = 5) {
  if (k <= 0 || k >= 1) return; const e = ease.out(clamp(k * 1.7)), b = ease.in(clamp(k * 1.1)), x = lerp(x0, x1, e), y = lerp(y0, y1, e), u = lerp(x0, x1, b), v = lerp(y0, y1, b), D = Math.hypot(x - u, y - v); if (D < .5) return; const nx = -(y - v) / D * w * .5, ny = (x - u) / D * w * .5, G = c.createLinearGradient(u, v, x, y), o = clamp((1 - k) * 2.2);
  G.addColorStop(0, alpha(col, 0)); G.addColorStop(.7, alpha(col, .7 * o)); G.addColorStop(1, alpha(light(col, .7), o)); c.fillStyle = G; const hx = lerp(u, x, .82), hy = lerp(v, y, .82); c.beginPath(); c.moveTo(u, v); c.quadraticCurveTo(lerp(u, hx, .6) + nx * .8, lerp(v, hy, .6) + ny * .8, hx + nx, hy + ny); c.lineTo(x, y); c.lineTo(hx - nx, hy - ny); c.quadraticCurveTo(lerp(u, hx, .6) - nx * .8, lerp(v, hy, .6) - ny * .8, u, v); c.fill();
}
// one piece of something brittle
export function sliver(c, x, y, a, r, col, o = 1) { c.save(); c.translate(x, y); c.rotate(a); c.globalAlpha *= o; c.fillStyle = col; c.beginPath(); c.moveTo(r * 1.7, 0); c.lineTo(-r * .5, -r * .5); c.lineTo(-r * 1.2, r * .12); c.fill(); c.fillStyle = shade(col, .3); c.beginPath(); c.moveTo(r * 1.7, 0); c.lineTo(-r * 1.2, r * .12); c.lineTo(-r * .3, r * .5); c.fill(); c.restore(); }
// where something brittle broke: its pieces fly out and fall
export function splinter(c, x, y, k, col, { R = 22, n = 9, z = 1, seed = 1 } = {}) { if (k < 0 || k >= 1) return; for (let i = 0; i < n; i++) { const a = (i + h2(i, seed) * .8) / n * TAU, q = R * (.5 + .7 * h2(i + 5, seed)) * (.3 + .7 * ease.out(k)); sliver(c, x + Math.cos(a) * q, y + Math.sin(a) * q + 26 * z * k * k, h2(i, seed + 6) * TAU + k * 7 * (h2(i, 9) - .5), z * (2.4 + 2.8 * h2(i, seed + 3)) * (1 - k * k), i % 3 ? col : light(col, .5)); } }
// light inside a rock, from its edges in. path: the rock's own outline. wave: a second blow runs through it, k is where it is
export function within(c, path, w, h, col, k, { z = 1, wave } = {}) {
  if (k >= 1) return; const o = 1 - k; c.save(); c.clip(path); c.lineJoin = 'round'; for (const [lw, a] of [[26, .13], [17, .17], [9, .26], [4, .4]]) { c.strokeStyle = alpha(col, a * o * (wave ? .7 : 1)); c.lineWidth = lw * z; c.stroke(path); }
  if (wave) { const D = Math.hypot(w, h) / 2 + 12 * z; for (const d of [0, .22]) { const q = clamp((k - d) / (1 - d) * 1.25); if (q <= 0 || q >= 1) continue; const r = D * ease.out(q), G = c.createRadialGradient(w / 2, h / 2, Math.max(0, r - 13 * z), w / 2, h / 2, r + 3 * z); G.addColorStop(0, alpha(col, 0)); G.addColorStop(.75, alpha(light(col, .5), .85 * (1 - q))); G.addColorStop(1, alpha(col, 0)); c.fillStyle = G; c.fillRect(-4, -4, w + 8, h + 8); } } c.restore();
}
// a soft round light of one colour, made once
const GLOW = {}, glow = col => { if (GLOW[col]) return GLOW[col]; const v = document.createElement('canvas'), k = v.getContext('2d'), g = k.createRadialGradient(24, 24, 0, 24, 24, 24); v.width = v.height = 48; for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, alpha(col, (1 - i / 8) ** 2)); k.fillStyle = g; k.fillRect(0, 0, 48, 48); return GLOW[col] = v; };
// a rock that burns on some of its sides. rim: a walk round its outline (pen.js), so the fire goes round its corners as they are; path: that same outline.
// sides: [x0, y0, x1, y1, heat], heat 0 to 1 and more for the moment it bites. Sides that meet burn as one, and an end thins out
export function burning(c, rim, path, sides, t, { z = 1, seed = 1, day } = {}) {
  const n = rim.length, E = day ? DEEP : EMBER, W = rim.map(p => { let m = 0; for (const [a, b, u, v, h] of sides) { const X = u - a, Y = v - b, k = clamp(((p.x - a) * X + (p.y - b) * Y) / (X * X + Y * Y)), d = Math.hypot(p.x - a - X * k, p.y - b - Y * k) / z, q = clamp((15 - d) / 11); m = Math.max(m, h * q * q * (3 - 2 * q)); } return m; });
  const runs = [], dark = W.findIndex(w => w <= .01); if (dark < 0) runs.push(Array.from({ length: n + 1 }, (_, i) => i % n)); else for (let i = 1, l = null; i <= n; i++) { const k = (dark + i) % n; if (W[k] > .01) { l || runs.push(l = [(k + n - 1) % n]); l.push(k); } else if (l) { l.push(k); l = null; } }
  // between two lines that run along the edge: in is into the rock
  const band = (l, from, to) => { c.beginPath(); for (const i of l) { const p = rim[i], d = from(i); c.lineTo(p.x + p.nx * d, p.y + p.ny * d); } for (let j = l.length - 1; j >= 0; j--) { const p = rim[l[j]], d = to(l[j]); c.lineTo(p.x + p.nx * d, p.y + p.ny * d); } c.fill(); }, on = i => Math.min(1, W[i] * 1.8), much = i => Math.min(1.7, W[i]);
  // it soaks into the rock, and lights the air a little: soft light laid along the edge, so no corner shows in it
  const lit = (R, a, step, col) => { for (let i = 0; i < n; i += step) if (W[i] > .03) { c.globalAlpha = Math.min(1, a * Math.min(1.5, W[i])); c.drawImage(glow(col), rim[i].x - R, rim[i].y - R, R * 2, R * 2); } };
  c.save(); const A = c.globalAlpha; lit(11 * z, .16 * A, 2, E[1]); c.clip(path); lit(20 * z, .3 * A, 2, E[2]); lit(9 * z, .34 * A, 2, day ? E[1] : '#f0601f'); c.restore();
  // the seam of it: uneven, never still
  const T = i => { const s = rim[i].s / z; return z * on(i) * (1.1 + 2.7 * Math.min(1.4, much(i) + .25) * Math.max(.2, .62 + .26 * Math.sin(s * .21 + t * 2.1 + seed) + .2 * Math.sin(s * .47 - t * 3.1 + seed * 2) + .1 * Math.sin(s * 1.05 + t * 4.7))); };
  for (const l of runs) for (const [q, col] of [[1, alpha(E[1], .5)], [.72, E[1]], [.32, E[0]]]) { c.fillStyle = col; band(l, i => -T(i) * q * .42, i => T(i) * q); }
}
// what a fire gives off: sparks that climb, sway and go out. Over x..x+w, from y up by h
export function sparks(c, x, y, w, h, n, heat, t, { z = 1, seed = 1, day, slow = 1 } = {}) { const E = day ? DEEP : EMBER; for (let i = 0; i < n; i++) { const s = h2(i, seed), T = (1 + s * .9) * slow, q = (t / T + h2(i + 3, seed)) % 1, o = clamp(q * 7) * (1 - q) * clamp(heat * 1.4), r = z * (.8 + 1.1 * h2(i + 8, seed)) * (1 - q * .55), u = x + w * (h2(i + 1, seed + (t / T + h2(i + 3, seed) | 0) % 9) * .84 + .08) + Math.sin(t * 2.6 + i * 2 + q * 5) * 3.4 * z, v = y - h * ease.soft(q); c.fillStyle = alpha(q < .3 ? E[0] : q < .65 ? E[1] : E[2], o); c.beginPath(); c.arc(u, v, r, 0, TAU); c.fill(); } }
// a column of heat: soft at the sides, strongest at the foot. Kept as a picture, it is the same every frame
export function shaft(c, x, y0, w, h, a, { day, over } = {}) {
  const K = [w | 0, h | 0, day ? 1 : 0].join(), s = memo.get(K) || (() => { const s = document.createElement('canvas'), W = Math.max(8, Math.round(w * 2)), H = Math.max(8, Math.round(h / 2)), g = (s.width = W, s.height = H, s.getContext('2d')), G = g.createLinearGradient(0, 0, W, 0), V = g.createLinearGradient(0, H, 0, 0), col = day ? '#d2571d' : '#ff9a4e'; for (const [o, q] of [[0, 0], [.1, .5], [.22, .8], [.5, 1], [.78, .8], [.9, .5], [1, 0]]) G.addColorStop(o, alpha(col, q)); g.fillStyle = G; g.fillRect(0, 0, W, H); for (const [o, q] of [[0, 1], [.3, .7], [.7, .42], [1, .2]]) V.addColorStop(o, `rgba(0,0,0,${q})`); g.globalCompositeOperation = 'destination-in'; g.fillStyle = V; g.fillRect(0, 0, W, H); if (memo.size > 24) memo.clear(); memo.set(K, s); return s; })();
  c.save(); c.globalAlpha *= a; if (!day) c.globalCompositeOperation = 'lighter'; c.drawImage(s, x, y0, w, h); c.restore();
}
// the heat in it: threads that waver as they climb, and thin out
export function shimmer(c, x, y1, w, h, a, t, { z = 1, seed = 1, day } = {}) {
  if (a <= .02) return; const E = day ? DEEP : EMBER; c.save(); c.lineCap = 'round'; if (!day) c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 9; i++) { const s = h2(i, seed), T = 2.1 + 1.7 * h2(i, 5), p = t / T + i * .618 + seed * .37, q = p % 1, l = h * (.12 + .14 * s), foot = y1 - (h + l) * q + l, v0 = Math.min(y1, foot), v1 = Math.max(y1 - h, foot - l); if (v0 - v1 < 3) continue; const b = x + w * (.14 + .72 * ((i * .382 + (p | 0) * .27) % 1)), at = v => b + (Math.sin(v * .045 / z + t * 1.7 + i * 2.3) * 2.8 + Math.sin(v * .11 / z + t * 2.9 + i) * .9) * z, o = Math.sin(Math.PI * q) * a, W = (1.2 + 2.2 * h2(i, 9)) * z, n = 12;
    for (const [m, k] of [[3.6, .14], [1.6, .2], [.8, .4]]) { c.fillStyle = alpha(m > 2 ? E[1] : day ? E[0] : '#ffc27a', k * o); c.beginPath(); for (let j = 0; j <= n; j++) { const u = j / n, v = lerp(v0, v1, u); c.lineTo(at(v) - W * m * Math.sin(Math.PI * u) * .5, v); } for (let j = n; j >= 0; j--) { const u = j / n, v = lerp(v0, v1, u); c.lineTo(at(v) + W * m * Math.sin(Math.PI * u) * .5, v); } c.fill(); } } c.restore();
}
// water, or worse, straight up a column from y1 to y0: ropes of it, each at its own pace, torn at the top, and the foot leaves the ground last
export function jet(c, x, y1, y0, w, k, t, { z = 1, seed = 1, cols = ['#8ec4d2', '#cfe6ec', '#ffffff'], mist = '#d7e8ec' } = {}) {
  if (k <= 0 || k >= 1) return; const H = y1 - y0, fade = clamp((1 - k) * 3), up = ease.out(clamp(k * 2.5)), off = ease.io(clamp((k - .5) / .5)), head = y1 - H * up, foot = lerp(y1, head, off * .92), L = foot - head; if (L < 2) return;
  // the body of it, soft at the sides, its edges swallowing as it climbs
  const n = 20, B = Math.max(1, Math.sqrt(w / z / 34)), wob = (u, q) => (Math.sin(u * 9 - t * 21 + q + seed) * 2.6 + Math.sin(u * 23 - t * 34 + q * 2) * 1.3) * z * B, half = (u, q) => w * (.38 + .22 * u * up + .1 * Math.sin(u * 5 - t * 9) + .07 * Math.sin(u * 13 - t * 17 + q * 3)), side = (q, m) => { c.beginPath(); for (let i = 0; i <= n; i++) { const u = i / n; c.lineTo(x - half(u, q) * m + wob(u, q), foot - L * u); } for (let i = n; i >= 0; i--) { const u = i / n; c.lineTo(x + half(u, q + 4) * m + wob(u, q + 2), foot - L * u); } c.fill(); };
  for (const [m, col, a] of [[1.16, cols[0], .2], [1, cols[0], .24], [.84, cols[0], .28], [.68, cols[1], .26], [.52, cols[1], .3], [.36, cols[2], .34], [.2, cols[2], .42]]) { const G = c.createLinearGradient(0, foot, 0, head); G.addColorStop(0, alpha(col, 0)); G.addColorStop(.09, alpha(col, a * fade * (1 - off * .6))); G.addColorStop(.7, alpha(col, a * fade)); G.addColorStop(1, alpha(col, a * fade * .55)); c.fillStyle = G; side(m * 9, m); }
  // what rushes up inside it
  c.lineCap = 'round'; for (let i = 0; i < 14; i++) { const s = h2(i, seed * 5 | 0), q = (t * (1.7 + s) + s * 7) % 1, l = (.05 + .09 * h2(i, 3)) * H, y = foot - (L + l) * q, a = Math.max(head, y - l), b = Math.min(foot, y); if (b - a < 4) continue; const u = x + (h2(i, 7) - .5) * w * .8; c.strokeStyle = alpha(cols[2], .5 * fade * Math.sin(Math.PI * q)); c.lineWidth = z * (1 + 1.6 * h2(i, 11)); c.beginPath(); c.moveTo(u, b); c.lineTo(u + wob(q, i), a); c.stroke(); }
  // its head: foam, rolling outward and over
  for (let i = 0; i < 15; i++) { const s = h2(i, 13), q = (t * 1.9 + s) % 1, a = (h2(i, 19) - .5) * 2, sp = w * (.3 + .55 * up + .35 * k), u = x + a * sp * (.35 + .65 * q), y = head + Math.abs(a) * 9 * z + (q * q * 22 - 7) * z, r = z * (3.2 + 6 * s) * (1 - q * .55) * (.6 + .4 * up); c.fillStyle = alpha(i % 3 ? cols[2] : cols[1], .55 * fade * (1 - q)); c.beginPath(); c.arc(u, y, r, 0, TAU); c.fill(); }
  // drops thrown clear of it, and the mist it leaves
  for (let i = 0; i < 20; i++) { const s = h2(i, 41 + seed | 0), q = clamp(k * 1.5 - s * .45); if (q <= 0 || q >= 1) continue; const a = (h2(i, 17) - .5) * 2, y = y1 - H * (.35 + .65 * h2(i, 23)) - 26 * z * q + 70 * z * q * q, u = x + a * (w * .5 + 26 * z * q); c.fillStyle = alpha(cols[1 + i % 2], (1 - q) * .9); c.beginPath(); c.arc(u, y, z * (.9 + 1.7 * h2(i, 31)) * (1 - q * .4), 0, TAU); c.fill(); }
  for (let i = 0; i < 6; i++) { const q = clamp((k - .16 - i * .03) / .8); if (q <= 0) continue; const r = z * (10 + 18 * ease.out(q)), u = x + (i - 2.5) * w * .42 * (.5 + q), y = y0 + (8 + 7 * (i % 2)) * z - 10 * z * q, G = c.createRadialGradient(u, y, 0, u, y, r), a = .4 * Math.sin(Math.PI * Math.min(1, q * 1.02)); G.addColorStop(0, alpha(mist, a)); G.addColorStop(1, alpha(mist, 0)); c.fillStyle = G; c.beginPath(); c.arc(u, y, r, 0, TAU); c.fill(); }
}
// the drill, nose along +x, half as wide as r: a brass collar and a cone of steel with its thread running back
export function borer(c, r, t, { z = 1 } = {}) {
  const L = r * (r > 24 * z ? 1.35 : 1.75) + 7 * z, cone = () => { c.beginPath(); c.moveTo(0, -r); c.bezierCurveTo(L * .4, -r * .86, L * .72, -r * .36, L, 0); c.bezierCurveTo(L * .72, r * .36, L * .4, r * .86, 0, r); c.closePath(); }, G = c.createLinearGradient(0, -r, 0, r);
  for (const [o, q] of [[0, '#59606f'], [.22, '#c9cfd8'], [.36, '#f4f6f8'], [.6, '#a3abb9'], [1, '#3d4350']]) G.addColorStop(o, q); c.fillStyle = G; cone(); c.fill();
  // its thread: grooves round a cone, so each one bows toward the nose and they close up on the way there
  c.save(); cone(); c.clip(); const N = 5, o = t * 5 % 1; for (let i = -1; i <= N; i++) { const q = (i + 1 - o) / N, u = L * (1 - (1 - clamp(q, -.3, 1)) ** 1.25), b = r * .34 * (1 - clamp(q) * .7), s = r * .2, w = Math.max(1, r * .15 * (1.1 - clamp(q))); for (const [d, col, m] of [[0, 'rgba(38,42,56,.72)', 1], [w * .85, 'rgba(255,255,255,.5)', .55]]) { c.strokeStyle = col; c.lineWidth = w * m; c.beginPath(); c.moveTo(u + d + s, -r * 1.05); c.quadraticCurveTo(u + d + b * 2, 0, u + d - s, r * 1.05); c.stroke(); } } c.restore();
  const B = c.createLinearGradient(0, -r, 0, r); for (const [o, q] of [[0, '#6f4a24'], [.3, '#f3d397'], [.6, '#c2955a'], [1, '#5c3a1b']]) B.addColorStop(o, q); const h = Math.min(9 * z, r * .42); c.fillStyle = B; c.beginPath(); c.roundRect(-h, -r * 1.07, h + z, r * 2.14, 1.8 * z); c.fill(); c.fillStyle = 'rgba(40,24,10,.4)'; c.fillRect(-h * .42, -r * 1.05, Math.max(.8 * z, h * .13), r * 2.1);
}
// the air it drags along
export function draught(c, L, r, col, a) { const G = c.createLinearGradient(-L, 0, 0, 0); G.addColorStop(0, alpha(col, 0)); G.addColorStop(1, alpha(col, a)); c.fillStyle = G; c.beginPath(); c.moveTo(-L, -r * .25); c.quadraticCurveTo(-L * .4, -r * .95, 0, -r); c.lineTo(0, r); c.quadraticCurveTo(-L * .4, r * .95, -L, r * .25); c.fill(); }
// a cord from one rock to another: it hangs a little, and goes taut and bright when a blow runs along it. grown: how much of it is there
export function cord(c, x0, y0, x1, y1, col, hot, t, { z = 1, grown = 1, seed = 1, day } = {}) {
  const D = Math.hypot(x1 - x0, y1 - y0) || 1, sag = Math.min(16 * z, D * .16) * (1 - hot * .85), nx = -(y1 - y0) / D, ny = (x1 - x0) / D, n = Math.max(6, Math.round(D / (6 * z))), P = []; for (let i = 0; i <= n; i++) { const u = i / n * grown, e = Math.sin(Math.PI * u), q = hot * Math.sin(u * 19 - t * 70 + seed) * 2.4 * z * e; P.push([lerp(x0, x1, u) + nx * q, lerp(y0, y1, u) + ny * q + sag * e]); }
  const go = (w, f) => { c.strokeStyle = f; c.lineWidth = w * z; c.beginPath(); P.forEach(p => c.lineTo(...p)); c.stroke(); }; c.lineCap = c.lineJoin = 'round'; go(4.6, day ? 'rgba(255,250,240,.75)' : 'rgba(14,9,16,.6)'); if (hot > .02) go(9, alpha(col, .4 * hot)); go(2.2 + hot, mix(col, day ? '#2c2030' : '#ffffff', hot * .7));
  // twisted: a darker turn every so often. And a knot where it is made fast
  c.fillStyle = shade(col, .45); for (let i = 1; i < P.length - 1; i++) { const [x, y] = P[i], a = Math.atan2(P[i + 1][1] - P[i - 1][1], P[i + 1][0] - P[i - 1][0]) + .9; c.save(); c.translate(x, y); c.rotate(a); c.fillRect(-1.5 * z, -.45 * z, 3 * z, .9 * z); c.restore(); }
  for (const [x, y] of grown < 1 ? [P[0]] : [P[0], P[n]]) { c.fillStyle = day ? 'rgba(255,250,240,.75)' : 'rgba(14,9,16,.6)'; c.beginPath(); c.arc(x, y, 3.3 * z, 0, TAU); c.fill(); c.fillStyle = mix(col, '#ffffff', hot * .6); c.beginPath(); c.arc(x, y, 2 * z, 0, TAU); c.fill(); }
}
