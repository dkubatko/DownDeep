// The guardians, drawn: seven formations, each made of the layer it sits in. Their outlines come from bosses.js, so what you see is what you hit.
// Shapes are cut once (Path2D, cached), so a frame is mostly fills. One light, up and to the left.
import { TUBER, GEM, CAP, TOWER, GAP, LINK, STRIDE, rootNode, rootW, road, slabOf } from './bosses.js';
import { CELL, ROWS, X0, X1 } from './data.js';
const TAU = Math.PI * 2, { sin, cos, min, max, abs, PI, hypot, atan2, sqrt, asin, floor, round } = Math;
const LX = -.62, LY = -.785, LA = atan2(LY, LX);
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
const rng = s => () => { s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0; const n = Math.imul(s ^ s >>> 13, 3266489917); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const rgb = {}, hex = h => rgb[h] ||= [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, k) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => round(lerp(v, q[i], k)).toString(16).padStart(2, '0')).join(''); };
const fade = (h, a) => { const [r, g, b] = hex(h); return `rgba(${r},${g},${b},${a})`; };
// shade → light, in 24 steps; lit(ramp, angle) is the tone of a face whose normal points that way
const ramp = (...s) => Array.from({ length: 24 }, (_, i) => { const x = i / 23 * (s.length - 1), k = min(s.length - 2, floor(x)); return mix(s[k], s[k + 1], x - k); });
const tone = (R, k) => R[clamp(round((k + 1) * 11.5), 0, 23)], lit = (R, a, d = 0) => tone(R, cos(a - LA) + d);
const mem = f => { let v; return () => v ||= f(); };
const grads = {}, radial = (c, key, x, y, r0, r1, ...stops) => grads[key] ||= (() => { const g = c.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; })();

// ------------------------------------------------------------------ shapes
const P = (a, r) => [cos(a) * r, sin(a) * r];
const poly = (...L) => { const p = new Path2D(); for (const q of L) { q.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.closePath(); } return p; };
const line = (...L) => { const p = new Path2D(); for (const q of L) q.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); return p; };
const soft = q => { const p = new Path2D(), n = q.length, m = (i, j) => [(q[i][0] + q[j][0]) / 2, (q[i][1] + q[j][1]) / 2]; p.moveTo(...m(n - 1, 0)); q.forEach((v, i) => p.quadraticCurveTo(...v, ...m(i, (i + 1) % n))); p.closePath(); return p; };
const spline = (q, n = 7) => { const o = []; for (let i = 0; i < q.length - 1; i++) { const a = q[max(0, i - 1)], b = q[i], c = q[i + 1], d = q[min(q.length - 1, i + 2)]; for (let j = 0; j < n; j++) { const t = j / n, f = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3); o.push([f(0), f(1)]); } } o.push(q[q.length - 1]); return o; };
// a tapered root: body, and the ribbons of light and shade that belong on it
function strand(q, w0, w1, w2, n) {
  const S = spline(q, n), N = S.length - 1, side = (off, wd, facing) => { const A = [], B = []; S.forEach((p, i) => { const a = S[max(0, i - 1)], b = S[min(N, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, u = i / N, w = u < .5 ? lerp(w0, w1, u * 2) : lerp(w1, w2, u * 2 - 1), h = w * wd * (facing ? abs(nx * LX + ny * LY) : 1), x = p[0] + LX * w * off, y = p[1] + LY * w * off; A.push([x + nx * h, y + ny * h]); B.unshift([x - nx * h, y - ny * h]); }); const o = new Path2D(), Z = [...A, ...B]; Z.forEach((v, i) => i ? o.lineTo(...v) : o.moveTo(...v)); o.closePath(); if (!facing) { o.moveTo(S[0][0] + w0, S[0][1]); o.arc(...S[0], w0, 0, TAU); o.moveTo(S[N][0] + w2, S[N][1]); o.arc(...S[N], w2, 0, TAU); } return o; };
  return { body: side(0, 1), light: side(.42, .4, 1), shade: side(-.5, .5, 1) };
}
const fill = (c, p, f) => { c.fillStyle = f; c.fill(p); }, draw = (c, p, s, w) => { c.strokeStyle = s; c.lineWidth = w; c.stroke(p); };
const disc = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const oval = (c, x, y, rx, ry, f, a = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fill(); };
const tri = (c, x0, y0, x1, y1, x2, y2, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(x2, y2); c.closePath(); c.fill(); };
const root = (c, s, col, under) => { if (under) draw(c, s.body, under, 3.2); fill(c, s.body, col[1]); fill(c, s.shade, col[2]); fill(c, s.light, col[0]); };

// battered: a crack is a dark cut with a lit lower lip
const crack = (c, p, dark, light, w = 1.8) => { c.save(); c.translate(.8, 1); draw(c, p, light, w * .8); c.restore(); draw(c, p, dark, w); };

// ------------------------------------------------------------------ a broken shell: used by the Geode and the Centre
const shellCut = (seed, n, ro, rm, ri, j) => { const R = rng(seed); return Array.from({ length: n + 1 }, (_, i) => ({ u: clamp((i + (i && i < n ? (R() - .5) * .5 : 0)) / n), o: ro + (R() - .45) * j, m: rm + (R() - .5) * j * .8, i: ri + (R() - .5) * j * 1.1, k: (R() - .5) * .5, s: R() })); };
function shell(c, S, a, gap, R, face, rim) {
  const a0 = a + gap / 2, span = TAU - gap, V = S.map(v => { const q = a0 + v.u * span; return { q, o: P(q, v.o), m: P(q, v.m), i: P(q, v.i) }; });
  c.lineWidth = .8; const quad = (p, q, r, s, f) => { c.fillStyle = c.strokeStyle = f; c.beginPath(); c.moveTo(...p); c.lineTo(...q); c.lineTo(...r); c.lineTo(...s); c.closePath(); c.fill(); c.stroke(); };
  for (let i = 0; i < V.length - 1; i++) { const p = V[i], q = V[i + 1], h = (p.q + q.q) / 2; quad(p.m, q.m, q.i, p.i, lit(face, h, S[i].k * .6)); quad(p.o, q.o, q.m, p.m, lit(R, h, S[i].k)); }
  // the broken ends show the thickness of it
  for (const [v, s] of [[V[0], -1], [V[V.length - 1], 1]]) { const e = v.q + s * .1, x = P(e, hypot(...v.o) - 3.5), y = P(e + s * .03, hypot(...v.m) - 1), z = P(e - s * .01, hypot(...v.i) + 1); c.fillStyle = rim; c.beginPath(); c.moveTo(...v.o); c.lineTo(...x); c.lineTo(...y); c.lineTo(...z); c.lineTo(...v.i); c.lineTo(...v.m); c.closePath(); c.fill(); }
  return V;
}
// a crystal prism, base at r0, tip at r1, pointing along angle a
function prism(c, a, r0, r1, w, L, D, hot) {
  const x = cos(a), y = sin(a), n = r1 > r0 ? 1 : -1, sh = r1 - n * w * 1.15, at = (r, s) => [x * r - y * s, y * r + x * s], left = x * LY - y * LX > 0 ? 1 : -1;
  const F = (s, f, k) => { c.fillStyle = f; c.beginPath(); c.moveTo(...at(r0, k)); c.lineTo(...at(r0, s)); c.lineTo(...at(sh, s)); c.lineTo(...at(r1, k * .6)); c.closePath(); c.fill(); };
  const k = w * .22 * left; F(-w * left, D, k); F(w * left, L, k); if (hot) { c.fillStyle = hot; c.beginPath(); c.moveTo(...at(r1, k * .6)); c.lineTo(...at(sh, w * left)); c.lineTo(...at(sh - n * w * .5, k)); c.closePath(); c.fill(); }
}


const place = (P, x, y) => P.map(([a, b]) => [a + x, b + y]), inset = (P, k) => P.map(([a, b]) => [a * k, b * k]);
const chevron = (c, x, y, d, s, col, w = 3) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x - d * s * .5, y - s); c.lineTo(x + d * s * .5, y); c.lineTo(x - d * s * .5, y + s); c.stroke(); };

// ================================================================== Taproot: a tuber the size of a house, and three roots that climb
const WOOD = ['#dca06a', '#a5684a', '#6f4238'], BARK = ['#b97a4c', '#84513f', '#472a2a'];
const tuber = mem(() => { const body = soft(TUBER), arc = (r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [cos(a) * r * .92, sin(a) * r * 1.12]; }); return { body, lit: soft(TUBER.map(([x, y]) => [x * .84 - 4, y * .86 - 5])), rings: [44, 35, 27].map(r => soft(arc(r, 0, TAU, 16).slice(0, -1).map(([x, y], i) => [x + sin(i * 2.3) * 1.6, y * .86 - 3 + cos(i * 1.7) * 1.6]))), hair: [[-50, 20, -70, 34], [48, 26, 68, 44], [20, 58, 34, 82], [-24, 58, -40, 78], [2, 76, -4, 104], [54, 0, 74, 4]].map(([a, b, x, y]) => strand([[a, b], [(a + x) / 2 + 3, (b + y) / 2 - 3], [x, y]], 4, 2.6, .8, 5)), cracks: line([[-44, -34], [-33, -24], [-36, -12], [-26, -2]], [[46, -30], [36, -20], [40, -8]], [[30, 44], [20, 36], [22, 24]]) }; });
const rootPath = (b, i, len) => { const q = [], n = floor(len); for (let j = 0; j <= n; j++) q.push(rootNode(b, i, j)); const f = len - n; if (f > .02) { const a = rootNode(b, i, n), z = rootNode(b, i, n + 1); q.push([lerp(a[0], z[0], f), lerp(a[1], z[1], f)]); } return q; };
export function limb(c, q, w0, w1) { if (q.length < 2) return; root(c, strand(q, w0, (w0 + w1) / 2, w1, 5), WOOD, BARK[2]); }
function taproot(c, b, m) {
  const K = tuber(); b.roots.forEach((r, i) => { const len = b.show ? b.show[i] : r.hp.length;
    // where it will be after your next shot
    if (!m.still && m.plan && i !== (b.turn + 1) % 3) { const a = rootNode(b, i, r.hp.length), z = rootNode(b, i, r.hp.length + 1), k = (m.t * .9) % 1; c.setLineDash([3, 6]); c.lineDashOffset = -m.t * 14; c.strokeStyle = fade('#f3d3a4', .75); c.lineWidth = 2.2; c.beginPath(); c.moveTo(...a); c.lineTo(...z); c.stroke(); c.setLineDash([]); c.globalAlpha = sin(k * PI); disc(c, lerp(a[0], z[0], k), lerp(a[1], z[1], k), 3, '#fbe7c6'); c.globalAlpha = 1; }
    if (len < .05) return; const q = rootPath(b, i, len); limb(c, q, rootW(len, 0), max(4, rootW(len, len)));
    r.hp.forEach((h, j) => { const [x, y] = rootNode(b, i, j + .5), s = j % 2 ? 1 : -1, k = h / b.cut; if (j < len - .5) { c.strokeStyle = BARK[1]; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + s * 12, y - 2, x + s * 17, y - 11 + (m.still ? 0 : sin(m.t * 1.6 + j + i) * 1.5)); c.stroke(); } if (k < .98) { c.strokeStyle = fade('#2a1512', .85); c.lineWidth = 1.8; c.beginPath(); c.moveTo(x - 8, y - 3); c.lineTo(x - 1, y + 2); c.lineTo(x + 5, y - 3); if (k < .55) { c.moveTo(x + 7, y + 7); c.lineTo(x, y + 9); c.lineTo(x - 5, y + 5); } c.stroke(); } });
    const [tx, ty] = q[q.length - 1]; disc(c, tx, ty, max(4, rootW(len, len)) + .6, WOOD[0]); });
  c.save(); c.translate(b.x, b.y + m.hurt * 2); for (const h of K.hair) root(c, h, BARK); fill(c, K.body, BARK[2]); c.save(); c.clip(K.body); fill(c, K.lit, BARK[1]); c.restore(); K.rings.forEach((p, i) => { fill(c, p, i % 2 ? WOOD[1] : i ? '#3a2124' : WOOD[2]); draw(c, p, fade(WOOD[0], .3), 1); }); draw(c, K.body, fade(WOOD[0], .35), 1.2); if (m.bad) crack(c, K.cracks, '#2a1512', '#d2a276', 2); c.restore();
}

// ================================================================== The Leviathan: an old skeleton, still swimming
const BONE = ['#f1e7cb', '#d3c5a0', '#8f8a78', '#4d5a5d'], INKB = '#22343a';
const spine = mem(() => ({ body: poly([[-15, -9], [-9, -12.5], [9, -12.5], [15, -9], [12, 0], [15, 9], [9, 12.5], [-9, 12.5], [-15, 9], [-12, 0]]), top: poly([[-14, -8.6], [-9, -11.6], [9, -11.6], [14, -8.6], [11, -4], [-11, -4]]), skull: soft([[-24, -15], [-10, -21], [6, -17], [20, -8], [44, -3], [47, 2], [30, 7], [8, 13], [-12, 17], [-24, 13], [-28, 0]]), lit: soft([[-21, -12], [-9, -18], [6, -14.5], [19, -6], [40, -2.5], [20, -1], [2, -4], [-16, -6]]) }));
function vertebra(c, i, n, w, m) { const K = spine(), k = 1 - .32 * (i / max(6, n)), len = (i === n - 1 ? 10 : 21) * k; c.scale(k + .08, k + .08); c.lineCap = 'round'; for (const s of [-1, 1]) for (const [q, f] of [[4.6, BONE[2]], [2.8, BONE[1]]]) { c.strokeStyle = f; c.lineWidth = q; c.beginPath(); c.moveTo(2, s * 10); c.quadraticCurveTo(1, s * (12 + len * .7), -13, s * (12 + len) + w * 2); c.stroke(); } fill(c, K.body, BONE[2]); c.save(); c.translate(-.6, -1); fill(c, K.body, BONE[1]); c.restore(); fill(c, K.top, BONE[0]); }
function levi(c, b, m) {
  const n = b.seg.length, s = b.show ?? b.s, K = spine(), at = i => { const d = s - i * LINK - (b.lag?.[i] || 0), p = road(d), w = m.still ? 0 : sin(m.t * 2.1 - i * .75) * 2.4; return [p[0] - sin(p[2]) * w, p[1] + cos(p[2]) * w, p[2]]; };
  c.save(); if (!m.still) { c.beginPath(); c.rect(X0 - 3, -140, X1 - X0 + 6, 900); c.clip(); }
  if (m.plan) { const e = b.s + STRIDE + b.shed * 9; c.fillStyle = fade('#f1e7cb', .55); for (let d = b.s + 46 + (m.t * 16 % 12); d < e + 24; d += 12) { const [x, y] = road(d); disc(c, x, y, 2, fade('#f1e7cb', .6)); } const [x, y, a] = road(e + 30); c.save(); c.translate(x, y); c.rotate(a); chevron(c, 0, 0, 1, 7, fade('#f1e7cb', .85), 2.6); c.restore(); }
  c.strokeStyle = BONE[3]; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); for (let d = 0; d <= (n - 1) * LINK; d += 7) { const [x, y] = at(d / LINK); d ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.strokeStyle = BONE[2]; c.lineWidth = 3; c.stroke();
  for (let i = n - 1; i > 0; i--) { const [x, y, a] = at(i); c.save(); c.translate(x, y); c.rotate(a); if (Math.cos(a) < 0) c.scale(1, -1); if (i === n - 1) { c.fillStyle = BONE[1]; c.beginPath(); c.moveTo(-10, 0); c.quadraticCurveTo(-26, -4, -36, -20); c.quadraticCurveTo(-30, 0, -36, 18); c.quadraticCurveTo(-24, 4, -10, 0); c.fill(); } vertebra(c, i, n, m.still ? 0 : sin(m.t * 2.1 - i * .75), m); c.restore(); }
  { const [x, y, a] = at(0), open = m.still ? .16 : .1 + .1 * (sin(m.t * 1.1) * .5 + .5) + m.hurt * .1; c.save(); c.translate(x, y); c.rotate(a); if (Math.cos(a) < -.001) c.scale(1, -1);
    c.save(); c.rotate(open); c.fillStyle = BONE[2]; c.beginPath(); c.moveTo(-18, 9); c.lineTo(10, 14); c.lineTo(43, 7); c.lineTo(42, 11); c.lineTo(12, 21); c.lineTo(-14, 19); c.fill(); c.fillStyle = BONE[0]; for (let i = 0; i < 7; i++) tri(c, 13 + i * 4, 13 - i * .8, 16 + i * 4, 12.4 - i * .8, 14.6 + i * 4, 7.6 - i * .6, BONE[0]); c.restore();
    fill(c, K.skull, BONE[2]); c.save(); c.translate(-.6, -1.2); fill(c, K.skull, BONE[1]); c.restore(); fill(c, K.lit, BONE[0]); for (let i = 0; i < 8; i++) tri(c, 14 + i * 3.8, 7 - i * .55, 17 + i * 3.8, 6.4 - i * .55, 15.4 + i * 3.8, 11.5 - i * .6, BONE[0]);
    disc(c, 13, -4, 6.8, BONE[3]); c.strokeStyle = BONE[0]; c.lineWidth = 1.8; c.beginPath(); for (let i = 0; i < 12; i++) { const q = i / 12 * TAU; c.moveTo(13 + cos(q) * 4.3, -4 + sin(q) * 4.3); c.lineTo(13 + cos(q) * 6.2, -4 + sin(q) * 6.2); } c.stroke(); disc(c, 13, -4, 3.9, INKB); oval(c, 30, -2, 3.2, 1.2, BONE[3], .15); c.restore(); }
  c.restore();
}

// ================================================================== The Fault: a wall of granite in two halves, and what runs beneath the gap
const nextSlip = b => b.gx + b.dir * CELL < 78 || b.gx + b.dir * CELL > 282 ? -b.dir : b.dir;
function fault(c, b, m) {
  const F = ROWS * CELL + 90, gx = b.gx, y = b.y, T = m.still ? 0 : m.t, P = [['#8c6a86', '#b98ba3', '#6a4f70', '#d9b0be'], ['#605484', '#8478a6', '#473c66', '#a9a0cb']];
  // the vein, seen down the gap
  const g = c.createLinearGradient(0, y + 20, 0, y + 170); g.addColorStop(0, 'rgba(60,20,48,.92)'); g.addColorStop(.45, '#a8465c'); g.addColorStop(.75, '#f0a077'); g.addColorStop(1, '#ffd9a4'); c.fillStyle = g; c.fillRect(gx - GAP - 10, y + 4, GAP * 2 + 20, 176); c.fillStyle = '#ffd9a4'; c.fillRect(gx - GAP - 10, y + 178, GAP * 2 + 20, max(0, F - y - 178));
  c.lineCap = 'round'; for (const [w, f] of [[24, fade('#f0a077', .55)], [17, '#ffcf98'], [8, '#fff1d6']]) { c.strokeStyle = f; c.lineWidth = w + (w > 20 ? sin(T * 3) * 3 : 0) + m.hurt * 4; c.beginPath(); for (let x = -GAP; x <= GAP; x += 6) c.lineTo(gx + x, y + 104 + sin(x * .12 + T * 2.2) * 2.6); c.stroke(); }
  [-1, 1].forEach((s, i) => { const q = slabOf(b, s), p = poly(q), C = P[i], jolt = m.hurt * 1.2; c.save(); c.translate(0, jolt); c.fillStyle = 'rgba(8,3,14,.35)'; c.save(); c.translate(0, -5); c.fill(p); c.restore(); fill(c, p, C[0]); c.save(); c.clip(p);
    // courses of stone, tilted, and moving with the slab
    const e = gx + s * GAP; for (let j = 0; j < 8; j++) { const Y = y + 14 + j * 38; c.fillStyle = j % 2 ? C[2] : fade(C[1], .35); c.globalAlpha = j % 2 ? .5 : 1; c.beginPath(); c.moveTo(e, Y); c.lineTo(e + s * 330, Y - 46); c.lineTo(e + s * 330, Y - 30); c.lineTo(e, Y + 15 + (j % 3) * 4); c.fill(); } c.globalAlpha = 1; for (let j = 0; j < 26; j++) disc(c, e + s * (12 + j * 41 % 250), y + 26 + j * 67 % 190, 1 + j % 3 * .7, fade(j % 2 ? C[3] : C[2], .55));
    const k = c.createLinearGradient(e, 0, e + s * 44, 0); k.addColorStop(0, fade('#f0a077', .5)); k.addColorStop(1, fade('#f0a077', 0)); c.fillStyle = k; c.fillRect(min(e, e + s * 44), y + 30, 44, F); const d = c.createLinearGradient(0, y + 40, 0, y + 190); d.addColorStop(0, 'rgba(20,10,34,0)'); d.addColorStop(1, 'rgba(20,10,34,.62)'); c.fillStyle = d; c.fillRect(X0 - 4, y + 40, 350, F); c.restore();
    c.strokeStyle = C[3]; c.lineWidth = 2; c.lineJoin = 'round'; c.beginPath(); q.slice(0, -4).forEach((v, i) => i ? c.lineTo(...v) : c.moveTo(...v)); c.stroke(); if (m.bad) crack(c, line([[e + s * 30, y - 2], [e + s * 40, y + 20], [e + s * 32, y + 40], [e + s * 48, y + 62]], [[e + s * 96, y - 8], [e + s * 90, y + 18], [e + s * 104, y + 34]]), '#23142f', '#f0d0cc', 2.2);
    c.restore(); });
  if (m.plan) { const d = nextSlip(b); for (const s of [-1, 1]) { const e = gx + s * (GAP + 34); for (let j = 0; j < 3; j++) { const k = clamp(sin(T * 4 - j * .8)); chevron(c, e + d * (j - 1) * 13, y + 36, d, 8, fade('#fbe9df', .3 + .65 * k), 3); } } }
}

// ================================================================== The Garnet: one cut stone, and the crystals that feed it
const RED = ['#3f0f27', '#6a1c35', '#94293f', '#bd444f', '#dd7a70', '#efb09c'];
const gemCut = mem(() => { const A = GEM, T = [[0, -44], [25, -24], [28, 16], [0, 42], [-28, 16], [-25, -24]], F = []; for (let i = 0; i < 6; i++) { const j = (i + 1) % 6, mid = [(A[i][0] + A[j][0]) / 2, (A[i][1] + A[j][1]) / 2], a = atan2((A[i][1] + A[j][1]) / 1.6, A[i][0] + A[j][0]), v = cos(a - LA); F.push([v, poly([A[i], mid, T[i]])], [v * .7 - .2, poly([mid, A[j], T[j]])], [v * .6 + .25, poly([mid, T[i], T[j]])]); } return { out: poly(A), F, table: poly(T), sheen: poly([[-25, -24], [0, -44], [6, -39], [-26, 0]]), edge: line([...A, A[0]]), cracks: line([[-40, -40], [-26, -28], [-30, -14]], [[50, 20], [34, 14], [30, 26]], [[-20, 60], [-12, 44], [-20, 34]]) }; });
function garnet(c, b, m) {
  const K = gemCut(); c.save(); c.translate(b.x, b.y + m.hurt * 1.5 + (m.still ? 0 : sin(m.t * 1.2) * 1.5)); fill(c, K.out, RED[1]); const g = m.still ? 9 : (m.t * .3 % 1) * 9 - 2; K.F.forEach(([v, p], i) => { const s = clamp(1 - abs(i / 2 - g)) * .3; fill(c, p, RED[clamp(round((v + 1 + s * 2) * 2.2), 0, 5)]); }); fill(c, K.table, '#7c2038'); c.save(); c.clip(K.table); fill(c, K.sheen, 'rgba(239,176,156,.34)'); c.restore(); draw(c, K.edge, fade('#f6cdb8', .7), 1.3); if (m.bad) crack(c, K.cracks, '#2b0719', '#f6cdb8', 2);
  // shielded: a skin of green over it
  if (b.fed) { c.save(); c.scale(1.1, 1.09); c.fillStyle = fade('#b7d06f', .14 + .05 * sin(m.t * 3)); c.fill(K.out); draw(c, K.edge, fade('#d3e591', .85), 2.4); c.restore(); } c.restore();
}

// ================================================================== The Plume: rock so hot it climbs
const CRUST = ramp('#2f1018', '#4c1d26', '#74313a', '#a04e47', '#cf7f62');
const capCut = mem(() => ({ all: poly(CAP), crown: poly([[-100, 4], [-94, -20], [-66, -44], [-26, -57], [26, -57], [66, -44], [94, -20], [100, 4], [70, 20], [-70, 20]]), plates: [[[-96, 0], [-90, -19], [-66, -40], [-52, -14], [-66, 14]], [[-62, -42], [-27, -54], [-33, -35], [-43, -10], [-49, -14]], [[-22, -54], [24, -54], [30, -35], [-28, -36]], [[28, -54], [64, -42], [54, -16], [45, -11], [35, -34]], [[69, -39], [91, -19], [97, 1], [70, 16], [58, -12]], [[-50, -11], [-43, -7], [-37, 17], [-61, 16]], [[-40, -8], [-30, -32], [32, -31], [42, -8], [36, 18], [-34, 18]], [[45, -8], [54, -12], [66, 16], [39, 17]]].map(p => ({ p: poly(p), k: (p.reduce((a, q) => a + q[0] * LX + q[1] * LY, 0) / p.length) / 60 })), seams: line([[-50, -13], [-41, -8], [-31, -34], [33, -33], [43, -9], [56, -13]], [[-41, -8], [-35, 18]], [[43, -9], [37, 18]], [[-66, -41], [-50, -13], [-64, 15]], [[66, -41], [56, -13], [68, 17]], [[-25, -55], [-31, -34]], [[33, -33], [26, -55]]) }));
function plume(c, b, m) {
  const K = capCut(), h = m.heat, T = m.still ? 0 : m.t, x = b.x, y = b.y;
  if (m.plan && b.pips <= 2) { const n = b.pips === 1 ? 1 : .45; for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const q = (T * .9 + j / 4 + i * .13) % 1, X = x - 56 + i * 28, Y = lerp(y - 60, 6, q); c.globalAlpha = sin(q * PI) * n; c.strokeStyle = '#ffb27a'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(X - 6, Y + 6); c.lineTo(X, Y); c.lineTo(X + 6, Y + 6); c.stroke(); } c.globalAlpha = 1; }
  c.save(); c.translate(x, y); const s = 1 + h * .03 + (m.still ? 0 : sin(T * (2 + h * 14)) * h * .008); c.scale(s, s); c.globalAlpha = .3 + h * .6; disc(c, 0, -14, 128, radial(c, 'plG', 0, -14, 60, 128, [0, 'rgba(240,130,70,.6)'], [1, 'rgba(240,120,60,0)'])); c.globalAlpha = 1;
  // the stem: melt climbing
  fill(c, K.all, '#b34a30'); c.save(); c.clip(K.all); for (let j = 0; j < 4; j++) { c.strokeStyle = fade(j % 2 ? '#ffbd74' : '#e8804a', .4 + h * .35); c.lineWidth = 9 - j * 1.6; c.beginPath(); for (let Y = 270; Y > 10; Y -= 9) c.lineTo((j - 1.5) * 11 + sin(Y * .045 + T * 2.6 + j * 1.9) * (6 + j), Y); c.stroke(); } const g = c.createLinearGradient(-36, 0, 36, 0); g.addColorStop(0, 'rgba(47,16,24,.75)'); g.addColorStop(.3, 'rgba(47,16,24,0)'); g.addColorStop(.7, 'rgba(47,16,24,0)'); g.addColorStop(1, 'rgba(47,16,24,.85)'); c.fillStyle = g; c.fillRect(-40, 18, 80, 250); c.restore();
  fill(c, K.crown, mix('#c65432', '#ffd28c', h)); for (const [i, p] of K.plates.entries()) { fill(c, p.p, i === 6 ? '#3b151d' : tone(CRUST, p.k * 1.1 - .15 + h * .18)); draw(c, p.p, fade('#e6a07c', .25), 1); } draw(c, K.seams, mix('#e06a3c', '#fff0c8', h), 1.6 + h * 3.2); if (m.bad) draw(c, line([[-80, -8], [-68, -14], [-70, -26]], [[74, -4], [64, -12], [72, -24]], [[4, -50], [10, -42], [4, -36]]), '#ffe3ad', 2.6); c.restore();
}

// ================================================================== The Dynamo: two poles, one current
const IRON = ramp('#1a141c', '#33292f', '#5a4d4c', '#8f8178', '#d2c6b4'), COPPER = ramp('#4a2412', '#7d4219', '#b87430', '#e2ab5a', '#f7dda0');
const bolt = (c, x0, y0, x1, y1, t, w, col, seed) => { c.strokeStyle = col; c.lineWidth = w; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x0, y0); const n = 9; for (let i = 1; i < n; i++) { const q = i / n, k = sin(q * PI) * 15, s = sin(seed + i * 12.9 + floor(t * 17) * 7.3); c.lineTo(lerp(x0, x1, q), lerp(y0, y1, q) + s * k); } c.lineTo(x1, y1); c.stroke(); };
function dynamo(c, b, m) {
  const T = m.still ? 1 : m.t, y = b.y, T0 = poly(TOWER); for (let i = 0; i < 3; i++) { const o = m.still ? .8 : clamp(.5 + .5 * sin(T * 13 + i * 2)); bolt(c, 98, y - 58 + i * 3, 262, y - 58 + i * 3, T + i, 4.5, fade('#ffd98f', .16 * o), i * 5); bolt(c, 98, y - 58, 262, y - 58, T + i, 1.7, fade('#fff3d2', .85 * o), i * 5); }
  for (const q of [-1, 1]) { const x = 180 + q * 118, on = q === b.live, k = on ? 1 : 0; if (on && !m.still) for (let i = 0; i < 3; i++) { const r = (T * .7 + i / 3) % 1; c.globalAlpha = (1 - r) * .5; c.strokeStyle = '#fff0cc'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, 40 + r * 60, 66 + r * 60, 0, 0, TAU); c.stroke(); } c.globalAlpha = 1;
    c.save(); c.translate(x, y + (on ? m.hurt * 1.5 : 0)); if (on) disc(c, 0, 0, 100, radial(c, 'dyG', 0, 0, 20, 100, [0, 'rgba(255,214,140,.55)'], [1, 'rgba(255,200,120,0)'])); fill(c, T0, IRON[3]); c.fillStyle = IRON[6]; c.fillRect(-30, -52, 60, 134);
    for (let j = 0; j < 8; j++) { const Y = -34 + j * 14; for (let i = 0; i < 8; i++) { const a = -PI / 2 + (i + .5) / 8 * PI; c.fillStyle = tone(COPPER, cos(a + .55) * .9 - .35 + (on ? .45 + .12 * sin(T * 9 - j) : -.25)); c.fillRect(sin(a - PI / 16) * 34, Y, (sin(a + PI / 16) - sin(a - PI / 16)) * 34 + .5, 11); } }
    c.fillStyle = IRON[12]; c.fillRect(-36, -47, 72, 9); c.fillStyle = IRON[17]; c.fillRect(-36, -47, 72, 2); c.fillStyle = IRON[10]; c.fillRect(-36, 76, 72, 8);
    // the maker's plate, riveted across the windings
    c.fillStyle = 'rgba(20,10,8,.4)'; c.beginPath(); c.roundRect(-32, 2.5, 64, 30, 4); c.fill(); c.fillStyle = IRON[on ? 9 : 7]; c.beginPath(); c.roundRect(-32, 0, 64, 30, 4); c.fill(); c.fillStyle = IRON[on ? 4 : 3]; c.beginPath(); c.roundRect(-30.4, 1.6, 60.8, 26.8, 3); c.fill(); for (const u of [-26.6, 26.6]) for (const v of [5.4, 24.6]) disc(c, u, v, 1.4, IRON[on ? 14 : 9]);
    disc(c, 0, -58, 15, IRON[5]); disc(c, 0, -58, 13, on ? '#fff3d2' : IRON[11]); disc(c, -3.5, -62, 5, on ? '#ffffff' : IRON[17]); if (m.bad) crack(c, line([[-28, -20], [-16, -10], [-20, 6]], [[26, 30], [14, 40], [18, 54]]), '#1a0f0a', '#f7dda0', 2); c.restore(); }
}
const POLES = { 1: ['#e9f4f5', '#88bada', '#506ca8', '#cde6ed'], '-1': ['#fadbe0', '#e36a93', '#8d306c', '#f0a6bd'], 0: ['#f6e9bf', '#e0b251', '#9e6430', '#ecd490'] };
export function plate(c, sign, t = 0) {
  const C = POLES[sign > 0 ? 1 : -1], a = t * .6 % TAU; disc(c, .8, 1.6, 13, 'rgba(29,13,20,.4)'); disc(c, 0, 0, 13, '#5a5861'); disc(c, -.6, -.8, 12.1, '#96979f'); c.strokeStyle = '#eaecf0'; c.lineWidth = 1.4; c.beginPath(); c.arc(0, 0, 12, PI * .95, PI * 1.6); c.stroke();
  c.fillStyle = '#5a5861'; for (let i = 0; i < 6; i++) { const [x, y] = P(a + i / 6 * TAU, 10.2); c.beginPath(); c.arc(x, y, 1.15, 0, TAU); c.fill(); }
  disc(c, 0, 0, 7.8, '#302a37'); c.strokeStyle = C[1]; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(-4.2, 0); c.lineTo(4.2, 0); if (sign > 0) { c.moveTo(0, -4.2); c.lineTo(0, 4.2); } c.stroke(); c.strokeStyle = C[0]; c.lineWidth = 1.1; c.stroke();
}

// ================================================================== The Centre
const VIO = ramp('#231638', '#3a2559', '#603c83', '#8c5db4', '#cfa1ea'), VIOF = ramp('#301d49', '#4d3173', '#724b98', '#9f6fc2'), CRIM = ramp('#4b1636', '#7b2644', '#af4157', '#e16c6e', '#e9a893'), GOLD = ramp('#9a4c39', '#c77643', '#daa24e', '#e4c67d', '#f4e9c7');
// one of the Earth's shells: a ring of cut stones, sorted by tone so the whole ring is a handful of fills
const course = (seed, n, r0, r1) => { const R = rng(seed), by = new Map(), rm = lerp(r0, r1, .52); for (let i = 0; i < n; i++) { const a0 = (i + (R() - .5) * .2) / n * TAU, a1 = a0 + TAU / n, h = (a0 + a1) / 2, k = (R() - .5) * .4; for (const [v, x, y] of [[k, rm, r1], [k * .5 - .3, r0, rm]]) { const t = clamp(round((cos(h - LA) + v + 1) * 5.75) * 2, 0, 23); by.set(t, [...(by.get(t) || []), [P(a0, x), P(a0, y), P(h, y + .8), P(a1, y), P(a1, x), P(h, x)]]); } } return { stones: [...by].map(([t, q]) => [t, poly(...q)]), seams: line(...Array.from({ length: n }, (_, i) => null).map((_, i) => { const S = rng(seed); let a = 0; for (let j = 0; j <= i; j++) { a = (j + (S() - .5) * .2) / n * TAU; S(); } return [P(a, r0), P(a, r1)]; })) }; };
const centreCut = mem(() => ({ shell: shellCut(9, 14, 72.5, 65.5, 58, 2.4), inner: course(4, 13, 47.5, 58), outer: course(8, 12, 57.5, 72.5), mid: course(15, 16, 47.5, 58),
  cracks: line([[36, -60], [30, -50], [37, -43], [30, -35]], [[-70, 4], [-60, 7], [-54, 0], [-45, 4]], [[63, 24], [54, 22], [48, 30]]) }));
const ringOf = (c, K, R) => { for (const [t, p] of K.stones) fill(c, p, R[t]); };
function centre(c, b, m) {
  const K = centreCut(), ph = b.phase || 0, h = m.heat, t = m.still ? 0 : m.t;
  if (ph === 0) {
    const a = b.a, gap = b.gap || 1.6; c.save(); c.translate(...P(a, 62)); disc(c, 0, 0, 40, radial(c, 'cenGlow', 0, 0, 2, 40, [0, 'rgba(226,170,110,.45)'], [1, 'rgba(226,170,110,0)'])); c.restore();
    disc(c, 0, 0, 66, '#752644'); const n = max(3, round(gap / .19)); for (let k = 0; k < 2; k++) for (let i = k; i < n; i += 2) { const g = a + ((i + .5) / n - .5) * gap * .95, mid = 1 - abs((i + .5) / n - .5) * 2; prism(c, g, 50, (k ? 70 : 64) + mid * 4, 6.8, k ? '#e1bf71' : '#dc8859', k ? '#da7b4e' : '#b64355', k ? '#f5eaca' : '#deae64'); }
    ringOf(c, K.inner, CRIM); shell(c, K.shell, a, gap, VIO, VIOF, '#e2b772');
    const a0 = a + gap / 2 + .12, a1 = a + TAU - gap / 2 - .12; c.lineCap = 'butt'; c.strokeStyle = '#e2b772'; c.lineWidth = 2.8; c.beginPath(); c.arc(0, 0, 58, a0, a1); c.stroke(); c.lineCap = 'round';
  } else if (ph === 1) {
    disc(c, 0, 0, 72, '#4b1636'); ringOf(c, K.outer, CRIM); ringOf(c, K.mid, GOLD); const g = mix('#591a3b', '#e7cd8a', h); draw(c, K.outer.seams, g, 1.8 + h * 3); draw(c, K.mid.seams, mix('#894334', '#f8f1da', h), 1.4 + h * 1.6); c.strokeStyle = g; c.lineWidth = 2.2 + h * 1.6; c.beginPath(); c.arc(0, 0, 57.8, 0, TAU); c.stroke();
  } else { for (let i = 0; i < 4; i++) { c.globalAlpha = .16 + i * .06; disc(c, 0, 0, 71 - i * 4.5 + (m.still ? 0 : sin(t * 1.6 - i * .8) * 1.6), '#dcb15b'); } c.globalAlpha = 1; disc(c, 0, 0, 53, '#eaca97'); }
  disc(c, 0, 0, 47.5, ph === 2 ? '#f5e6cd' : '#321131'); if (ph === 2) { for (let i = 0; i < 3; i++) { c.strokeStyle = '#bd8c52'; c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, 43 - i * 5, t * (.2 + i * .1), t * (.2 + i * .1) + 5); c.stroke(); } disc(c, 0, 0, 29, '#42202f'); } else { disc(c, -1, -1.4, 45, '#4e1a3f'); disc(c, -6, -8, 36, '#622449'); }
  if (m.bad) crack(c, K.cracks, '#231638', '#e7c28a', 2);
}

// ------------------------------------------------------------------ calling it. b is where things appear to be, in the shaft's own coordinates
const CAST = { root: taproot, levi, fault, garnet, plume, dynamo };
// plan: show what it is about to do
export function guardian(c, b, o = {}) {
  const m = { t: o.t || 0, still: !!o.still, plan: !!o.plan, hurt: clamp(o.hurt || 0), heat: clamp(o.heat || 0), bad: (o.hp ?? 1) < .35 };
  c.save(); c.lineCap = c.lineJoin = 'round'; if (b.id === 'centre') { c.translate(b.x, b.y + m.hurt * 1.5); centre(c, { gap: 0, phase: 0, ...b }, m); } else (CAST[b.id] || taproot)(c, b, m); c.restore();
}
// a small likeness, for the field guide: 156 units square, about the middle
export function likeness(c, id) {
  const at = { root: [180, 300, .56], levi: [186, 326, .47], fault: [180, 210, .5], garnet: [180, 200, .78], plume: [180, 216, .68], dynamo: [180, 196, .5], centre: [180, 200, .98] }[id], b = { id, x: 180, y: 200, turn: 0, a: -.7, gx: 180, dir: 1, live: -1, pips: 2, phase: 0, gap: id === 'centre' ? 1.6 : 0, roots: [3, 4, 2].map(n => ({ hp: Array(n).fill(1) })), cut: 1, seg: Array(8).fill(1), s: 590, shed: 0, fed: 0 }; if (id === 'root') b.y = 372; if (id === 'levi') b.show = 640;
  c.save(); c.scale(at[2], at[2]); c.translate(-at[0], -at[1]); guardian(c, b, { still: true, t: 1, heat: id === 'plume' ? .45 : 0 }); c.restore();
}
const BITS = { root: ['#c9925e', '#8f5f45', '#5a3b34'], levi: ['#f1e7cb', '#d3c5a0', '#8f8a78'], fault: ['#b98ba3', '#8478a6', '#6a4f70', '#f0a077'], garnet: ['#bd444f', '#94293f', '#efb09c'], plume: ['#eda35c', '#c65a38', '#6b2f33'], dynamo: ['#e2ab5a', '#8f8178', '#5a4d4c'], centre: ['#e9d3a0', '#c9935a', '#8a4650', '#4a3a55'] };
export const chunks = id => BITS[id] || BITS.root;
