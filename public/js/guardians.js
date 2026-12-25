// The guardians, drawn: sixteen formations, each made of the layer it sits in. Their outlines come from bosses.js, so what you see is what you hit.
// Shapes are cut once (Path2D, cached), so a frame is mostly fills. One light, up and to the left.
import { TUBER, GEM, CAP, TOWER, GAP, LINK, STRIDE, HOLES, HOLE, SHELL, MOUTH, PLATES, MOONR, stoneOf, stoneMid, rootNode, rootW, road, slabOf, starAt, giantR } from './bosses.js';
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

// ================================================================== The second guardian of each layer
const eachPiece = (b, f) => b.bits.forEach((q, i) => { if (q.hp > 0) f(q, i, q.hp / q.max); });
const bitten = (c, x, y, r, k, dark, light, seed = 1) => { if (k > .7) return; const R = rng(seed), n = k < .35 ? 3 : 2, L = []; for (let i = 0; i < n; i++) { let a = R() * TAU, d = r * .92; const q = [P(a, d)]; for (let j = 0; j < 3; j++) { a += (R() - .5) * .7; d -= r * .16; q.push(P(a, d)); } L.push(q.map(([u, v]) => [u + x, v + y])); } crack(c, line(...L), dark, light, 1.8); };

// ------------------------------------------------------------------ The Warren: three burrows, dug into one bank of clay
const CLAY = ramp('#2c1713', '#4c2b21', '#7a4833', '#a86b45', '#d09a68');
const mound = mem(() => [5, 8, 13].map(s => { const R = rng(s), n = 13, q = Array.from({ length: n }, (_, i) => { const r = HOLE + 1 + (R() - .4) * 5; return P(i / n * TAU, r); }); return { out: soft(q), lit: soft(q.map(([x, y]) => [x * .87 - 3, y * .87 - 3.6])), clods: Array.from({ length: 9 }, () => { const a = R() * TAU, r = 28 + R() * 7; return [...P(a, r), 1.6 + R() * 2.6, a]; }), hair: [0, 1].map(j => { const a = PI * (.2 + .6 * R()), p = P(a, 34), q = P(a + .15, 46), z = P(a - .1 + R() * .3, 58); return strand([p, q, z], 3, 2, .7, 4); }) }; }));
function warren(c, b, m) {
  const y = b.y, K = mound(), up = i => b.bits[i].hp > 0;
  // the tunnels that join them
  for (const [w, f] of [[25, '#4c2b21'], [17, '#1c0f10']]) { c.strokeStyle = f; c.lineWidth = w; c.beginPath(); c.moveTo(HOLES[0], y + 8); c.quadraticCurveTo(126, y + 34, HOLES[1], y + 10); c.quadraticCurveTo(234, y + 34, HOLES[2], y + 8); c.stroke(); }
  K.forEach((k, i) => {
    const x = HOLES[i]; c.save(); c.translate(x, y); for (const h of k.hair) root(c, h, BARK);
    if (!up(i)) { c.globalAlpha = .75; fill(c, k.out, CLAY[3]); fill(c, k.lit, CLAY[5]); c.globalAlpha = 1; for (const [u, v, r] of k.clods) disc(c, u * .7, v * .7 + 5, r * 1.5, CLAY[8]); c.restore(); return; }
    c.translate(0, m.hurt * 1.5); fill(c, k.out, CLAY[7]); c.save(); c.clip(k.out); fill(c, k.lit, CLAY[14]); c.restore(); draw(c, k.out, fade('#d09a68', .3), 1.2);
    for (const [u, v, r, a] of k.clods) { disc(c, u + .7, v + 1, r, CLAY[5]); disc(c, u, v, r, lit(CLAY, a, .25)); }
    // the way in: a rim, trodden smooth, and the dark
    disc(c, 0, 0, 27.5, CLAY[4]); c.strokeStyle = CLAY[19]; c.lineWidth = 2.2; c.beginPath(); c.arc(0, 0, 26.6, PI * .08, PI * .72); c.stroke(); disc(c, 0, .6, 25, '#1c0f10'); disc(c, 1.5, 4, 19, '#120a0c'); bitten(c, 0, 0, HOLE, b.bits[i].hp / b.bits[i].max, '#1c0f10', '#d09a68', i + 3); c.restore();
    if (m.plan && b.turn % 2 === 0) for (let j = 0; j < 3; j++) { const q = (m.t * .8 + j / 3) % 1; c.globalAlpha = sin(q * PI) * .8; c.strokeStyle = '#f3d3a4'; c.lineWidth = 2.6; c.beginPath(); const Y = y - 46 - q * 34; c.moveTo(x - 7, Y + 6); c.lineTo(x, Y); c.lineTo(x + 7, Y + 6); c.stroke(); } c.globalAlpha = 1;
  });
}

// ------------------------------------------------------------------ The Nautilus: a shell older than fish, and the one soft place in it
const PEARL = ramp('#5e6c66', '#8f9a86', '#c0b898', '#e2d6b6', '#f7efd8'), RUST = '#8a4b38', FLESH = ['#e3a488', '#bd6f5e', '#7d3f40'];
const nautCut = mem(() => { const G = .062, W = .2, at = (a, k = 1) => P(a, (SHELL + 2) * (a < TAU ? Math.exp(-G * a) : Math.exp(-G * TAU - W * (a - TAU))) * k), arm = (a0, a1, k = 1, n = 60) => Array.from({ length: n + 1 }, (_, i) => at(lerp(a0, a1, i / n), k)), out = [...arm(-.12, TAU - .3, 1, 70)];
  const bands = Array.from({ length: 13 }, (_, i) => { const a = .42 + i * .42, w = .13, o = [], n = []; for (let j = 0; j <= 8; j++) { const k = j / 8, r = lerp(1, .4, k), z = k * .34; o.push(at(a + z - w * (1 - k * .75), r)); n.unshift(at(a + z + w * (1 - k * .75), r)); } return poly([...o, ...n]); });
  return { out: poly(out), inner: line(arm(TAU - .3, TAU * 2.1, 1, 90)), bands, sheen: soft([[-37, -20], [-20, -40], [8, -45], [20, -38], [-4, -34], [-24, -18], [-33, -2]]) }; });
function nautilus(c, b, m) {
  const K = nautCut(), T = m.still ? 0 : m.t, f = b.face ?? b.dir; c.save(); c.translate(b.x, b.y + m.hurt * 1.4 + (m.still ? 0 : sin(T * 1.3) * 1.4)); c.scale(abs(f) < .14 ? .14 * (f < 0 ? -1 : 1) : f, 1);
  const [mx, my, mr] = MOUTH, shut = b.shut;
  // the soft part, and what it feels its way with
  if (!shut) for (let i = 0; i < 7; i++) { const a = -.95 + i * .27, L = 17 + (i % 3) * 5, w = sin(T * 1.7 + i * 1.1) * 3.4, p = P(a, mr - 5), q = P(a, mr + L * .5), z = P(a + .12, mr + L); c.save(); c.translate(mx, my); root(c, strand([p, [q[0], q[1] + w * .5], [z[0], z[1] + w]], 4.4, 3, 1.3, 4), FLESH); c.restore(); }
  disc(c, mx, my, mr, shut ? '#4a3a36' : FLESH[2]); disc(c, mx - 1, my - 1.4, mr - 2, shut ? '#6d5347' : FLESH[1]); if (!shut) { c.save(); c.beginPath(); c.arc(mx, my, mr - 2, 0, TAU); c.clip(); disc(c, mx - 5, my - 8, mr - 4, FLESH[0]); c.restore(); const g = .5 + .5 * sin(T * 3); c.strokeStyle = fade('#ffe2cf', .35 + .35 * g); c.lineWidth = 2; c.beginPath(); c.arc(mx, my, mr - 1.4, -1.25, .95); c.stroke(); }
  else { c.save(); c.beginPath(); c.arc(mx, my, mr - 2, 0, TAU); c.clip(); for (let i = 0; i < 4; i++) { c.strokeStyle = i % 2 ? '#8a6b58' : '#58433c'; c.lineWidth = 4; c.beginPath(); c.arc(mx - 24, my + 12, 20 + i * 8, -1.5, .8); c.stroke(); } c.restore(); }
  if (!shut) { c.fillStyle = '#6d4a42'; c.beginPath(); c.arc(mx, my, mr + 1, PI * 1.02, PI * 1.72); c.quadraticCurveTo(mx + 2, my - 8, mx - mr, my + 2); c.fill(); c.strokeStyle = '#a77b69'; c.lineWidth = 1.6; c.beginPath(); c.arc(mx, my, mr, PI * 1.1, PI * 1.7); c.stroke(); }
  // the shell over it
  fill(c, K.out, PEARL[11]); c.save(); c.clip(K.out); disc(c, -7, -9, 48, PEARL[16]); disc(c, -13, -16, 34, PEARL[19]); c.restore(); c.save(); c.clip(K.out); for (const q of K.bands) fill(c, q, fade(RUST, .78)); c.fillStyle = 'rgba(30,48,52,.26)'; c.beginPath(); c.arc(0, 0, 60, 0, TAU); c.arc(-9, -11, 50, 0, TAU, true); c.fill(); fill(c, K.sheen, 'rgba(255,252,240,.3)'); c.restore(); draw(c, K.inner, fade('#4d5a5d', .7), 2); c.strokeStyle = '#f7efd8'; c.lineWidth = 1.4; c.stroke(K.out);
  disc(c, -6, 1, 18.5, '#8f9a86'); disc(c, -7, 0, 17.4, '#2b3f44'); if (m.bad) crack(c, line([[-40, 18], [-28, 14], [-24, 24], [-12, 20]], [[-10, -44], [-6, -32], [-14, -24]]), '#22343a', '#f7efd8', 2); c.restore();
}

// ------------------------------------------------------------------ The Arch: seven stones, and nothing but each other to hold them up
const GRAN = [ramp('#3d2c4a', '#6a4f70', '#a57a90', '#c795a8', '#e6c3cb'), ramp('#2f284a', '#4f4574', '#7c70a0', '#9d92bd', '#cbc3dd')];
const archCut = mem(() => Array.from({ length: 7 }, (_, i) => { const q = stoneOf(i), R = rng(i * 7 + 2), [mx, my] = stoneMid(i), E = q.map((p, j) => { const n = q[(j + 1) % q.length], a = atan2(n[1] - p[1], n[0] - p[0]) - PI / 2; let w = a; if (cos(w) * ((p[0] + n[0]) / 2 - mx) + sin(w) * ((p[1] + n[1]) / 2 - my) < 0) w += PI; return [poly([p, n, [lerp(n[0], mx, .24), lerp(n[1], my, .24)], [lerp(p[0], mx, .24), lerp(p[1], my, .24)]]), w]; }); return { out: poly(q), face: poly(q.map(([x, y]) => [lerp(x, mx, .2), lerp(y, my, .2)])), E, dots: Array.from({ length: 16 }, () => [mx + (R() - .5) * 44, my + (R() - .5) * 50, .7 + R() * 1.3, R() < .5]) }; }));
function arch(c, b, m) {
  const K = archCut(), y = b.y, up = i => b.bits[i]?.hp > 0; c.save(); c.translate(0, y + m.hurt);
  eachPiece(b, (q, i, k) => { const s = K[i], C = GRAN[i % 2 ? 1 : 0], held = up(i - 1) + up(i + 1), ends = i === 0 || i === 6; c.save();
    // one neighbour from falling: it trembles, and says so
    if (held === 1 && !ends && !m.still) c.translate(sin(m.t * 31 + i) * .7, 0);
    fill(c, s.out, C[6]); for (const [p, a] of s.E) fill(c, p, lit(C, a, -.05)); fill(c, s.face, C[13]); c.save(); c.clip(s.face); for (const [x, Y, r, l] of s.dots) disc(c, x, Y, r, l ? C[18] : C[7]); c.restore(); draw(c, s.out, fade('#1c1430', .55), 1.4); const [x, Y] = stoneMid(i); bitten(c, x, Y, 27, k, '#23142f', C[21], i + 11); c.restore(); });
  c.restore();
}

// ------------------------------------------------------------------ The Thunderegg: a dull stone, and what has been growing inside it
const RIND = ramp('#1d2a1c', '#38452a', '#5f6a3c', '#8c9452', '#c0c47c'), AGATE = ['#24443c', '#3f7362', '#8fb59a', '#d8dfc0', '#5e937f'], CRYS = ['#eefaf0', '#a9dcc9', '#4f9c8a', '#2b6259'];
const eggCut = mem(() => { const R = rng(21), J = Array.from({ length: 4 }, () => R()); return { plate: Array.from({ length: PLATES }, (_, i) => { const a0 = (i - .475) / PLATES * TAU, a1 = (i + .475) / PLATES * TAU, n = 4, V = Array.from({ length: n + 1 }, (_, j) => { const a = lerp(a0, a1, j / n); return { a, o: P(a, 74 + (R() - .5) * 4), m: P(a, 66 + (R() - .5) * 2), i: P(a, 53.5) }; }); return { V, bad: line([P(lerp(a0, a1, .35), 74), P(lerp(a0, a1, .42), 66), P(lerp(a0, a1, .33), 58)], [P(lerp(a0, a1, .7), 74), P(lerp(a0, a1, .62), 64)]) }; }) }; });
function egg(c, b, m) {
  const K = eggCut(), T = m.still ? 0 : m.t; c.save(); c.translate(b.x, b.y + m.hurt); disc(c, 0, 0, 57, AGATE[0]);
  for (const [r, f] of [[54, 1], [49, 2], [45.5, 3], [43, 4], [38, 0]]) { c.fillStyle = AGATE[f]; c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, q = r + sin(a * 3 + r) * 1.3 + sin(a * 7 + 1) * .8; c.lineTo(cos(a) * q, sin(a) * q); } c.fill(); }
  const g = .5 + .5 * sin(T * 2.2); disc(c, 0, 0, 44, radial(c, 'egG', 0, 0, 10, 44, [0, 'rgba(190,245,215,.5)'], [1, 'rgba(190,245,215,0)'])); for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) prism(c, (i + k * .5) / 9 * TAU + .2, 8, (k ? 27 : 33) + (i * 7 % 3) * 1.6, k ? 6.4 : 6, k ? CRYS[1] : CRYS[2], k ? CRYS[2] : CRYS[3], k ? CRYS[0] : CRYS[1]); disc(c, 0, 0, 18.5, '#1f4d46'); disc(c, -1, -1.4, 17, '#2b6259'); c.strokeStyle = fade('#eefaf0', .25 + .25 * g); c.lineWidth = 1.4; c.beginPath(); c.arc(0, 0, 18, 0, TAU); c.stroke();
  // the plates left of its shell. Their light stays where the light is, however far it turns
  b.plate.forEach((h, i) => { if (!(h > 0)) return; const q = K.plate[i], s = b.spin, k = h / b.wall; c.save(); c.rotate(s); c.lineWidth = .8; for (let j = 0; j < 4; j++) { const p = q.V[j], n = q.V[j + 1], a = (p.a + n.a) / 2 + s; for (const [A, B, C, D, f] of [[p.m, n.m, n.i, p.i, lit(RIND, a, -.45 + (j % 2) * .1)], [p.o, n.o, n.m, p.m, lit(RIND, a, (j % 2) * .16)]]) { c.fillStyle = c.strokeStyle = f; c.beginPath(); c.moveTo(...A); c.lineTo(...B); c.lineTo(...C); c.lineTo(...D); c.closePath(); c.fill(); c.stroke(); } } c.strokeStyle = AGATE[3]; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 53.5, q.V[0].a, q.V[4].a); c.stroke(); if (k < .7) crack(c, q.bad, '#141d12', '#c0c47c', 1.8); c.restore(); });
  if (m.plan) { const d = b.dir, a = -PI / 2 + (m.t * .5 % 1) * .7 * d; for (const o of [0, PI]) { const [x, y] = P(a + o, 85); c.save(); c.translate(x, y); c.rotate(a + o + PI / 2); c.globalAlpha = sin((m.t * .5 % 1) * PI); chevron(c, 0, 0, d, 6, '#e6edc4', 2.6); c.restore(); } } c.restore();
}

// ------------------------------------------------------------------ The Swell: one body of melt, under a skin that has begun to set
const HEATR = ramp('#3a1218', '#5e1f24', '#8a3630', '#bb5540', '#e08a5e');
const swellCut = mem(() => [0, 1, 2].map(v => { const R = rng(31 + v), n = [9, 7, 6][v], ring = Array.from({ length: n }, (_, i) => (i + (R() - .5) * .4) / n * TAU), S = []; for (let i = 0; i < n; i++) { const a = ring[i] + .05, z = (i + 1 < n ? ring[i + 1] : ring[0] + TAU) - .05, h = (a + z) / 2; S.push([poly([P(a, .97), P(h, 1), P(z, .97), P(z - .04, .62), P(h, .55 + R() * .06), P(a + .04, .62)]), h]); } return S; }));
function swell(c, b, m) {
  const K = swellCut(), T = m.still ? 0 : m.t; eachPiece(b, (q, i, k) => { const r = q.r, [x, y] = b.at?.[i] || [q.x, q.y], h = 1 - k; c.save(); c.translate(x, y + m.hurt); disc(c, 0, 0, r * 1.45, (() => { const g = c.createRadialGradient(0, 0, r * .7, 0, 0, r * 1.45); g.addColorStop(0, `rgba(240,130,70,${.4 + h * .25})`); g.addColorStop(1, 'rgba(240,120,60,0)'); return g; })());
    c.fillStyle = mix('#c65432', '#ffce86', h * .8); c.beginPath(); for (let j = 0; j <= 36; j++) { const a = j / 36 * TAU, w = r + sin(a * 3 + T * 1.6 + i) * r * .022 + sin(a * 5 - T * 1.1) * r * .014; c.lineTo(cos(a) * w, sin(a) * w); } c.fill();
    c.save(); c.scale(r * (.965 - h * .02), r * (.965 - h * .02)); for (const [p, a] of K[q.lv]) fill(c, p, lit(HEATR, a, -.25 + h * .15)); c.restore();
    disc(c, 0, 0, r * .52, '#5e1f24'); disc(c, -r * .03, -r * .04, r * .49, '#7a2c2b'); c.strokeStyle = fade('#ffbd84', .45 + .2 * sin(T * 2.4 + i)); c.lineWidth = 1.6 + h * 1.6; c.beginPath(); c.arc(0, 0, r * .52, 0, TAU); c.stroke(); c.strokeStyle = fade('#ffdcb0', .5); c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, r * .93, PI * 1.02, PI * 1.55); c.stroke(); c.restore();
    if (m.plan) { const p = (T * .8 + i * .2) % 1; c.globalAlpha = sin(p * PI) * .75; c.strokeStyle = '#ffd2a0'; c.lineWidth = 2.4; const Y = y - r - 6 - p * 14 * (1 + q.lv * .4); c.beginPath(); c.moveTo(x - 6, Y + 5); c.lineTo(x, Y); c.lineTo(x + 6, Y + 5); c.stroke(); c.globalAlpha = 1; } });
}

// ------------------------------------------------------------------ The Eddy: a whirl in liquid iron, and three lumps it never let go of
const MELT = ramp('#4a2410', '#8a4f1c', '#c98a34', '#eec065', '#fff0c4');
const lump = mem(() => [3, 6, 9].map(s => { const R = rng(s), q = Array.from({ length: 9 }, (_, i) => P(i / 9 * TAU, 15 * (.92 + R() * .16))); return { out: poly(q), F: q.map((p, i) => { const n = q[(i + 1) % 9]; return [poly([p, n, [n[0] * .52, n[1] * .52], [p[0] * .52, p[1] * .52]]), (i + .5) / 9 * TAU]; }), top: poly(q.map(([x, y]) => [x * .54, y * .54])) }; }));
function eddy(c, b, m) {
  const T = m.still ? 1.2 : m.t, d = b.turnway ?? b.dir, x = b.x, y = b.y; c.save(); c.translate(x, y);
  // the stream round it: which way it runs is which way it will carry you
  c.lineCap = 'round'; for (let j = 0; j < 5; j++) { const r = 62 + j * 25, n = 3 + j, v = T * d * (1.5 - j * .2); c.strokeStyle = fade('#ffe2a4', (.42 - j * .07) * min(1, abs(d) * 1.4)); c.lineWidth = 3.4 - j * .45; for (let i = 0; i < n; i++) { const a = v + i / n * TAU + j * .7, L = .55; c.beginPath(); c.arc(0, 0, r, a, a + L); c.stroke(); } }
  c.translate(0, m.hurt); disc(c, 0, 0, 58, radial(c, 'edG', 0, 0, 38, 58, [0, 'rgba(255,214,140,.5)'], [1, 'rgba(255,200,120,0)'])); disc(c, 0, 0, 43, MELT[5]); c.save(); c.beginPath(); c.arc(0, 0, 43, 0, TAU); c.clip(); disc(c, -3, -4, 40, MELT[8]);
  for (let i = 0; i < 6; i++) { const a = T * d * 1.7 + i / 6 * TAU; c.fillStyle = tone(MELT, cos(a - LA) * .5 + .12); c.beginPath(); for (let k = 0; k <= 12; k++) { const q = k / 12; c.lineTo(...P(a - d * q * 1.9, 43 * (1 - q * .72))); } for (let k = 12; k >= 0; k--) { const q = k / 12; c.lineTo(...P(a - d * q * 1.9 + .55 * (1 - q * .5), 43 * (1 - q * .72))); } c.fill(); } c.restore();
  c.strokeStyle = fade('#fff0c4', .75); c.lineWidth = 1.8; c.beginPath(); c.arc(0, 0, 42, PI * .98, PI * 1.6); c.stroke(); disc(c, 0, 0, 22, MELT[2]); disc(c, -1, -1.2, 20.5, '#3a1c0e'); if (m.bad) crack(c, line([P(.4, 42), P(.5, 34), P(.35, 27)], [P(2.6, 42), P(2.5, 33), P(2.7, 26)]), '#2c1609', '#fff0c4', 2);
  for (let i = 0; i < 3; i++) { const k = lump()[i], [u, v] = P(b.spin + i / 3 * TAU, MOONR); c.save(); c.translate(u, v - m.hurt); c.save(); c.translate(1, 2); fill(c, k.out, 'rgba(24,10,6,.45)'); c.restore(); fill(c, k.out, IRON[4]); for (const [p, a] of k.F) fill(c, p, lit(IRON, a, -.12)); fill(c, k.top, IRON[13]); disc(c, 2, 1, 2, IRON[7]); disc(c, -3, 3, 1.4, IRON[8]); draw(c, k.out, fade('#ffd98f', .4), 1.2); c.restore(); }
  c.restore();
}

// ------------------------------------------------------------------ The Binary: two small stars on one path, and a thread of gas between them. One that is out is a cinder, counting
const WHITE = ramp('#23365e', '#4a6ca6', '#8db0e0', '#cfe0f8', '#f6faff'), CINDER = ramp('#0d1428', '#1c2947', '#33466f', '#5a719f');
const starCut = mem(() => { const R = rng(17); return Array.from({ length: 16 }, () => { const a = R() * TAU, q = sqrt(R()) * 27; return [cos(a) * q, sin(a) * q, 3 + R() * 6, R() * 3]; }); });
function binary(c, b, m) {
  const T = m.still ? 1 : m.t, S = [0, 1].map(i => starAt(b, i)), up = i => b.bits[i].hp > 0; c.save(); c.translate(0, m.hurt);
  c.strokeStyle = fade('#cfe0ff', .2); c.lineWidth = 1.5; c.beginPath(); c.ellipse(b.x, b.y, 80, 40, 0, 0, TAU); c.stroke();
  if (up(0) && up(1)) for (const s of [1, -1]) { const [x0, y0] = S[s > 0 ? 0 : 1], [x1, y1] = S[s > 0 ? 1 : 0], mx = (x0 + x1) / 2 - (y1 - y0) * .22, my = (y0 + y1) / 2 + (x1 - x0) * .22; c.lineCap = 'round'; for (const [w, a] of [[13, .1], [5, .24]]) { c.strokeStyle = fade('#cfe0ff', a); c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x1, y1); c.stroke(); } const u = (T * .4) % 1, v = 1 - u; disc(c, v * v * x0 + 2 * v * u * mx + u * u * x1, v * v * y0 + 2 * v * u * my + u * u * y1, 2.4, fade('#f6faff', .8 * sin(u * PI))); }
  for (const i of S[0][1] < S[1][1] ? [0, 1] : [1, 0]) {
    const [x, y] = S[i], on = up(i), Q = on ? WHITE : CINDER, k = on ? b.bits[i].hp / b.bits[i].max : 0; c.save(); c.translate(x, y); if (on) { const g = c.createRadialGradient(0, 0, 30, 0, 0, 74); g.addColorStop(0, `rgba(190,214,255,${.3 + .25 * k})`); g.addColorStop(1, 'rgba(150,185,255,0)'); disc(c, 0, 0, 74, g); }
    disc(c, 0, 0, 36, Q[4]); c.save(); c.beginPath(); c.arc(0, 0, 36, 0, TAU); c.clip(); disc(c, -1.5, -2, 34.5, Q[on ? 13 : 8]); disc(c, -3.5, -4.5, 30, Q[on ? 17 : 11]); starCut().forEach(([u, v, r, p], j) => { c.fillStyle = fade(Q[j % 2 ? (on ? 20 : 14) : (on ? 13 : 6)], on ? .5 : .7); c.beginPath(); c.ellipse(u + (on ? sin(T * .7 + p) * 2 : 0), v, r, r * .7, p, 0, TAU); c.fill(); }); if (!on) crack(c, line([P(.4, 36), P(.6, 22), P(.2, 12)], [P(3.4, 36), P(3.1, 25), P(3.5, 14)], [P(5, 36), P(4.8, 26)]), '#060a16', '#6f8bc4', 1.8); c.restore();
    c.strokeStyle = fade(on ? '#ffffff' : '#7f9bd0', on ? .8 : .35); c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, 35, PI * 1.02, PI * 1.62); c.stroke(); if (on && k < .4) crack(c, line([P(.4, 35), P(.55, 27)], [P(2.6, 35), P(2.45, 26)], [P(4.4, 35), P(4.5, 28)]), '#23365e', '#ffffff', 1.8);
    if (!on) { c.lineCap = 'butt'; for (let j = 0; j < 3; j++) { const a = -PI / 2 + j * TAU / 3; c.strokeStyle = j < b.bits[i].out ? '#f0f4fb' : 'rgba(5,8,20,.55)'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 17, a + .16, a + TAU / 3 - .16); c.stroke(); } } c.restore();
  }
  // which way they are about to go
  if (m.plan) for (const i of [0, 1]) { const p = T * .5 % 1, a = b.spin + i * PI + b.dir * (1 + p * .4), x = b.x + cos(a) * 80, y = b.y + sin(a) * 40; c.save(); c.translate(x, y); c.rotate(atan2(cos(a) * 40, -sin(a) * 80)); c.globalAlpha = sin(p * PI); chevron(c, 0, 0, b.dir, 6, '#f6faff', 2.6); c.restore(); }
  c.restore();
}

// ------------------------------------------------------------------ The Red Giant: an old star, loose at the edges. As big as it is strong
const ROSE = ramp('#3c1026', '#742340', '#b5455a', '#e08a80', '#ffd2b4');
const giantCut = mem(() => { const R = rng(41); return Array.from({ length: 30 }, (_, i) => { const a = i * 2.399, q = sqrt((i + .5) / 30) * .93; return [cos(a) * q, sin(a) * q, .11 + R() * .1, R() * 3, R()]; }); });
function giant(c, b, m) {
  const T = m.still ? 1 : m.t, r = b.rad ?? giantR(b); c.save(); c.translate(b.x, b.y + m.hurt); const G = c.createRadialGradient(0, 0, r * .8, 0, 0, r + 46); G.addColorStop(0, 'rgba(240,120,110,.42)'); G.addColorStop(1, 'rgba(220,90,120,0)'); disc(c, 0, 0, r + 46, G);
  c.fillStyle = ROSE[9]; c.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU, q = r + sin(a * 5 + T * .9) * 1.6 + sin(a * 9 - T * .7) * 1.1; c.lineTo(cos(a) * q, sin(a) * q); } c.fill(); c.save(); c.beginPath(); c.arc(0, 0, r - 1, 0, TAU); c.clip(); const Q = c.createRadialGradient(r * LX * .4, r * LY * .4, r * .1, 0, 0, r); Q.addColorStop(0, ROSE[17]); Q.addColorStop(.55, ROSE[13]); Q.addColorStop(1, ROSE[7]); c.fillStyle = Q; c.fillRect(-r, -r, r * 2, r * 2);
  // cells as wide as planets' orbits, coming up and going under
  giantCut().forEach(([x, y, q, p, k]) => { const s = .5 + .5 * sin(T * .5 + p * 2), e = hypot(x, y); const z = sqrt(max(.12, 1 - e * e)); c.fillStyle = fade(k < .5 ? '#ffd2b4' : '#5a1834', (.07 + .15 * s) * z); c.beginPath(); c.ellipse(x * r, y * r, q * r * (1.1 + s * .5) * z, q * r * 1.3, atan2(y, x), 0, TAU); c.fill(); }); c.restore();
  disc(c, 0, 0, min(r * .62, 34), 'rgba(60,16,38,.55)'); c.strokeStyle = fade('#ffd2b4', .7); c.lineWidth = 1.8; c.beginPath(); c.arc(0, 0, r - 1.5, PI * 1, PI * 1.6); c.stroke(); if (m.bad) crack(c, line([P(.4, r), P(.5, r * .8)], [P(2.6, r), P(2.5, r * .78)], [P(4.3, r), P(4.45, r * .8)]), '#3c1026', '#ffd2b4', 2);
  // how big it will be when the turn is over, if you leave it alone
  if (m.plan && b.hp < b.max) { const n = giantR({ hp: min(b.max, b.hp + b.max * .045), max: b.max }), p = T * .7 % 1; c.strokeStyle = fade('#ffd2b4', sin(p * PI) * .8); c.lineWidth = 2; c.setLineDash([4, 7]); c.beginPath(); c.arc(0, 0, r + (n - r) * p + 2 + p * 5, 0, TAU); c.stroke(); c.setLineDash([]); } c.restore();
}

// ------------------------------------------------------------------ The Lens: nothing to see. The dust that drifts past goes round it, as your line does. A hit shows it until the turn is over
const specks = mem(() => { const R = rng(73); return Array.from({ length: 64 }, () => [R(), R(), .5 + R() * .7, R()]); });
function lens(c, b, m) {
  const T = m.still ? 2 : m.t, k = b.glim ?? (b.lit ? 1 : 0), E = 41; c.save(); c.translate(0, m.hurt);
  for (const [u, v, z, p] of specks()) { const x = X0 + u * (X1 - X0) + sin(T * .2 + p * 6) * 6, y = 432 - ((v + T * .016 * (1 + p)) % 1) * 432, dx = x - b.x, dy = y - b.y, d = hypot(dx, dy) || 1, q = (d + sqrt(d * d + 4 * E * E)) / 2, near = clamp(1.6 - q / 74), a = atan2(dy, dx), o = min(1, min(y, 432 - y) / 50); c.strokeStyle = fade('#dfeadb', (.24 + .4 * near + k * .2) * o); c.lineWidth = z * 1.7; c.lineCap = 'round'; const w = .02 + near * .24; c.beginPath(); c.arc(b.x, b.y, q, a - w, a + w); c.stroke(); }
  if (k > .01) { c.globalAlpha = k; c.save(); c.translate(b.x, b.y); disc(c, 0, 0, 62, radial(c, 'leG', 0, 0, 38, 62, [0, 'rgba(214,230,207,.42)'], [1, 'rgba(214,230,207,0)'])); disc(c, 0, 0, 40, '#04070a'); c.strokeStyle = '#eef6e6'; c.lineWidth = 2.6; c.beginPath(); c.arc(0, 0, 40, 0, TAU); c.stroke(); c.strokeStyle = fade('#d6e6cf', .4); c.lineWidth = 1.2; for (const [r, a] of [[46, .4], [51, 2.6], [56, 4.4]]) { c.beginPath(); c.arc(0, 0, r, a + T * .3, a + T * .3 + 1.7); c.stroke(); } if (m.bad) crack(c, line([P(.4, 40), P(.6, 31)], [P(3, 40), P(2.8, 30)]), '#eef6e6', '#eef6e6', 1.4); c.restore(); c.globalAlpha = 1; } c.restore();
}

// ------------------------------------------------------------------ calling it. b is where things appear to be, in the shaft's own coordinates
const CAST = { root: taproot, levi, fault, garnet, plume, dynamo, warren, nautilus, arch, egg, swell, eddy, binary, giant, lens };
// plan: show what it is about to do
export function guardian(c, b, o = {}) {
  const m = { t: o.t || 0, still: !!o.still, plan: !!o.plan, hurt: clamp(o.hurt || 0), heat: clamp(o.heat || 0), bad: (o.hp ?? 1) < .35 };
  c.save(); c.lineCap = c.lineJoin = 'round'; if (b.id === 'centre') { c.translate(b.x, b.y + m.hurt * 1.5); centre(c, { gap: 0, phase: 0, ...b }, m); } else (CAST[b.id] || taproot)(c, b, m); c.restore();
}
// a small likeness, for the field guide: 156 units square, about the middle
export function likeness(c, id) {
  const at = { root: [180, 300, .56], levi: [186, 326, .47], fault: [180, 210, .5], garnet: [180, 200, .78], plume: [180, 216, .68], dynamo: [180, 196, .5], centre: [180, 200, .98], warren: [180, 206, .5], nautilus: [190, 194, .98], arch: [180, 152, .47], egg: [180, 200, .92], swell: [180, 200, .98], eddy: [180, 200, .68], binary: [180, 200, .56], giant: [180, 200, .74], lens: [180, 200, 1.02] }[id], b = { id, x: 180, y: 200, turn: 0, a: -.7, gx: 180, dir: 1, live: -1, pips: 2, phase: 0, gap: id === 'centre' ? 1.6 : 0, roots: [3, 4, 2].map(n => ({ hp: Array(n).fill(1) })), cut: 1, seg: Array(8).fill(1), s: 590, shed: 0, fed: 0, spin: id === 'egg' ? -1.1 : .5, hp: 1, max: 1, lit: 1, wall: 1, plate: [1, 0, 1, 1, 1, 1], bits: id === 'swell' ? [{ hp: 1, max: 1, x: 158, y: 196, r: 38, lv: 1 }, { hp: 1, max: 1, x: 222, y: 178, r: 26, lv: 2 }, { hp: 1, max: 1, x: 220, y: 232, r: 26, lv: 2 }] : Array(7).fill({ hp: 1, max: 1 }) }; if (id === 'root') b.y = 372; if (id === 'levi') b.show = 640;
  c.save(); c.scale(at[2], at[2]); c.translate(-at[0], -at[1]); guardian(c, b, { still: true, t: 1, heat: id === 'plume' ? .45 : 0 }); c.restore();
}
const BITS = { root: ['#c9925e', '#8f5f45', '#5a3b34'], levi: ['#f1e7cb', '#d3c5a0', '#8f8a78'], fault: ['#b98ba3', '#8478a6', '#6a4f70', '#f0a077'], garnet: ['#bd444f', '#94293f', '#efb09c'], plume: ['#eda35c', '#c65a38', '#6b2f33'], dynamo: ['#e2ab5a', '#8f8178', '#5a4d4c'], centre: ['#e9d3a0', '#c9935a', '#8a4650', '#4a3a55'], warren: ['#a86b45', '#7a4833', '#d09a68'], nautilus: ['#e2d6b6', '#c0b898', '#bd6f5e'], arch: ['#c795a8', '#9d92bd', '#6a4f70'], egg: ['#8c9452', '#a9dcc9', '#5f6a3c'], swell: ['#e08a5e', '#bb5540', '#5e1f24'], eddy: ['#eec065', '#c98a34', '#5a4d4c'], binary: ['#cfe0f8', '#8db0e0', '#33466f'], giant: ['#e08a80', '#b5455a', '#ffd2b4'], lens: ['#eef6e6', '#a9b09c', '#22332f'] };
export const chunks = id => BITS[id] || BITS.root;
