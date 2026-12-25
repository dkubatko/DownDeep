// Rock. Each piece is painted once, with its light, shade, hatching, bolts and cracks, then stamped every frame.
import { CELL } from './data.js';
import { TAU, alpha, light, shade, h2 } from './pen.js';
export const PAD = 11;
// Every rock is cut to the same measure: GAP short of its cells, and ROUND at the corners. A triangle is that same square cut corner to corner: its sides are as long as a
// square's. Its two sharp corners take a smaller radius, so that rounding costs a side as much there as at a right angle
const GAP = 1.5, ROUND = 5.5, SHARP = ROUND * Math.tan(Math.PI / 8);
// the outline of a rock: rounded cells, run together where they touch
export function outline(cells, tri, r = ROUND, g = GAP) {
  const p = new Path2D(), has = (c, y) => cells.some(q => q[0] === c && q[1] === y);
  if (tri) { const a = g, b = CELL - g, P = tri === 1 ? [[a, b], [a, a], [b, b]] : tri === 2 ? [[b, b], [a, b], [b, a]] : tri === 3 ? [[a, a], [b, a], [a, b]] : [[b, a], [b, b], [a, a]]; p.moveTo((P[0][0] + P[2][0]) / 2, (P[0][1] + P[2][1]) / 2); for (let i = 0; i < 3; i++) p.arcTo(P[i][0], P[i][1], P[(i + 1) % 3][0], P[(i + 1) % 3][1], i ? r * SHARP / ROUND : r); p.closePath(); return p; }      // the right angle first
  const n = cells.length; if (n === 1) { p.roundRect(g, g, CELL - 2 * g, CELL - 2 * g, r); return p; }
  const E = new Map(); for (const [c, y] of cells) { const x0 = c, x1 = c + 1, y0 = y, y1 = y + 1; if (!has(c, y - 1)) E.set(x0 + ',' + y0 + ',0', [x0, y0, x1, y0, 0]); if (!has(c + 1, y)) E.set(x1 + ',' + y0 + ',1', [x1, y0, x1, y1, 1]); if (!has(c, y + 1)) E.set(x1 + ',' + y1 + ',2', [x1, y1, x0, y1, 2]); if (!has(c - 1, y)) E.set(x0 + ',' + y1 + ',3', [x0, y1, x0, y0, 3]); }
  let e = E.values().next().value; const first = e, V = []; do { let nx = null; for (const t of [1, 0, 3]) { const d = (e[4] + t) % 4; if ((nx = E.get(e[2] + ',' + e[3] + ',' + d))) break; } if (nx[4] !== e[4]) V.push([e[2], e[3], e[4], nx[4]]); e = nx; } while (e !== first);
  const D = [[0, 1], [-1, 0], [0, -1], [1, 0]], P = V.map(([x, y, a, b]) => [x * CELL + (D[a][0] + D[b][0]) * g, y * CELL + (D[a][1] + D[b][1]) * g]), m = P.length; p.moveTo((P[m - 1][0] + P[0][0]) / 2, (P[m - 1][1] + P[0][1]) / 2); for (let i = 0; i < m; i++) p.arcTo(P[i][0], P[i][1], P[(i + 1) % m][0], P[(i + 1) % m][1], r); p.closePath(); return p;
}
// What holds a clump together: one body under all of it, a little wider than the rock on it (pad), so it shows as wide round the edge as it does in the gaps between.
// Its line runs round the whole clump: every side that two of its rocks share is left out. Rows count from top. A hole in it is a loop of its own
const LEG = { 0: 'nesw', 1: 'ws', 2: 'es', 3: 'wn', 4: 'en' }, SLOPE = { 1: [0, 0, 1, 1], 2: [0, 1, 1, 0], 3: [1, 0, 0, 1], 4: [1, 1, 0, 0] };
export function tissue(rocks, top, pad = GAP) {
  const own = new Map(), E = new Map(), p = new Path2D(); for (const q of rocks) for (const [c, y] of q.cells) own.set(c + ',' + y, q); const has = (c, y, s) => { const q = own.get(c + ',' + y); return q && LEG[q.tri || 0].includes(s); };
  const add = (x0, y0, x1, y1, off = 0) => { const k = x0 + ',' + y0; E.has(k) || E.set(k, []); E.get(k).push({ x0, y0, x1, y1, off, a: Math.atan2(y1 - y0, x1 - x0) }); }, spin = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));      // clockwise: rock is on the right of every line
  for (const q of rocks) for (const [c, y0] of q.cells) { const y = y0 - top, L = LEG[q.tri || 0]; if (L.includes('n') && !has(c, y0 - 1, 's')) add(c, y, c + 1, y); if (L.includes('e') && !has(c + 1, y0, 'w')) add(c + 1, y, c + 1, y + 1); if (L.includes('s') && !has(c, y0 + 1, 'n')) add(c + 1, y + 1, c, y + 1); if (L.includes('w') && !has(c - 1, y0, 'e')) add(c, y + 1, c, y); if (q.tri) { const [a, b, d, e] = SLOPE[q.tri]; add(c + a, y + b, c + d, y + e, GAP); } }
  // where two parts of it meet at a point, the line keeps to the same part: the sharpest turn towards the rock
  for (const first of E.values()) while (first.length) {
    const loop = []; let e = first.pop(); for (;;) { loop.push(e); const l = E.get(e.x1 + ',' + e.y1); if (!l || !l.length) break; let k = 0; for (let i = 1; i < l.length; i++) if (spin(e.a, l[i].a) > spin(e.a, l[k].a)) k = i; e = l.splice(k, 1)[0]; }
    const S = loop.filter((q, i) => Math.abs(spin(loop[(i + loop.length - 1) % loop.length].a, q.a)) > .01), n = S.length, line = q => { const u = Math.cos(q.a), v = Math.sin(q.a); const o = pad + q.off; return [q.x0 * CELL + v * o, q.y0 * CELL - u * o, u, v]; };      // a slope has no gap of its own: it is given one
    const P = S.map((q, i) => { const [ax, ay, au, av] = line(S[(i + n - 1) % n]), [bx, by, bu, bv] = line(q), t = ((bx - ax) * bv - (by - ay) * bu) / (au * bv - av * bu); return [ax + au * t, ay + av * t, (k => k <= 0 ? 3 : (k > 2 || S[(i + n - 1) % n].off && q.off ? SHARP : ROUND) + GAP + pad)(spin(S[(i + n - 1) % n].a, q.a))]; });       // round it as the rock on it is
    p.moveTo((P[n - 1][0] + P[0][0]) / 2, (P[n - 1][1] + P[0][1]) / 2); for (let i = 0; i < n; i++) p.arcTo(P[i][0], P[i][1], P[(i + 1) % n][0], P[(i + 1) % n][1], P[i][2]); p.closePath();
  }
  return p;
}
const shift = (p, x, y) => { const q = new Path2D(); q.addPath(p, new DOMMatrix([1, 0, 0, 1, x, y])); return q; }, round = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
// everything but a rim on one side: used for the lit and the shaded edge
const rim = (c, p, dx, dy, w, h) => { const q = new Path2D(); q.rect(-40, -40, w + 80, h + 80); q.addPath(shift(p, dx, dy)); c.fill(q, 'evenodd'); };

export function bolt(c, x, y, r = 2.4, col = '#8d97a8') { c.fillStyle = shade(col, .75); round(c, x, y + .7, r + .7); c.fillStyle = light(col, .35); round(c, x, y, r); }
export function crystal(c, x, y, h, w, a, col) { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; c.beginPath(); c.moveTo(-w, 0); c.lineTo(-w, -h * .68); c.lineTo(0, -h); c.lineTo(w, -h * .68); c.lineTo(w, 0); c.fill(); c.fillStyle = shade(col, .32); c.beginPath(); c.moveTo(w, 0); c.lineTo(w, -h * .68); c.lineTo(0, -h); c.lineTo(w * .15, 0); c.fill(); c.restore(); }

// what each layer's rock is like inside. All of it a shade or two from the stone itself.
function grain(c, z, w, h, col, R) {
  const D = shade(col, .2), L = light(col, .2), n = Math.ceil(h / 30); c.lineCap = 'round';
  if (z === 'soil' || z === 'lime' || z === 'lower') { c.fillStyle = alpha(D, .34); for (let j = 0; j < n; j++) { const y = j * 31 + 9 + R(j) * 13, t = 5 + R(j + 9) * 8, q = R(j + 5) * 6; c.beginPath(); c.moveTo(-4, y); for (let x = -4; x <= w + 4; x += 8) c.lineTo(x, y + Math.sin(x * .035 + q) * 3.4); for (let x = w + 4; x >= -4; x -= 8) c.lineTo(x, y + t + Math.sin(x * .03 + q + .8) * 3); c.fill(); } }
  const N = Math.round(w * h / 620);
  if (z === 'soil') for (let i = 0; i < N * .7; i++) { c.fillStyle = alpha(i % 2 ? D : L, .55); c.beginPath(); c.ellipse(R(i + 20) * w, R(i + 60) * h, 1.6 + R(i) * 1.4, 1 + R(i + 4), R(i) * 3, 0, TAU); c.fill(); }
  if (z === 'lime' && w * h > 4000 && R(77) < .45) { const x = 12 + R(5) * (w - 24), y = 12 + R(6) * (h - 24); if (Math.hypot(x - w / 2, y - h / 2) > 26) { c.strokeStyle = alpha(shade(col, .4), .42); c.lineWidth = 1.2; c.beginPath(); for (let a = 0; a < 15; a += .3) c.lineTo(x + Math.cos(a) * a * .55, y + Math.sin(a) * a * .55); c.stroke(); } }
  if (z === 'granite') for (let i = 0; i < N * 2.4; i++) { const r = .8 + R(i + 90) * 1.5; c.fillStyle = alpha([D, L, shade(col, .45)][i % 3], .5); c.beginPath(); c.arc(R(i + 20) * w, R(i + 60) * h, r, 0, TAU); c.fill(); }
  if (z === 'upper' || z === 'inner') { const st = z === 'upper' ? 34 : 24; for (let x = -h + R(1) * st, i = 0; x < w; x += st * (.6 + R(i + 2) * .8), i++) { c.fillStyle = alpha(i % 2 ? D : L, .3); c.beginPath(); c.moveTo(x, h); c.lineTo(x + h * .55, 0); c.lineTo(x + h * .55 + 5 + R(i) * 10, 0); c.lineTo(x + 5 + R(i) * 10, h); c.fill(); } }
  if (z === 'lower') { c.strokeStyle = alpha(light(col, .55), .55); c.lineWidth = 1.1; c.beginPath(); for (let i = 0; i < Math.max(1, N * .35); i++) { let x = R(i + 20) * w, y = R(i + 60) * h; c.moveTo(x, y); for (let j = 0; j < 3; j++) { x += (R(i * 7 + j) - .5) * 18; y += 6 + R(i * 5 + j + 40) * 7; c.lineTo(x, y); } } c.stroke(); }
  if (z === 'outer') { c.strokeStyle = alpha(L, .5); c.lineWidth = 1.4; c.beginPath(); for (let j = 0; j < n * 2; j++) { const y = j * 15 + 8 + R(j) * 7, x = R(j + 7) * w * .5; c.moveTo(x, y); c.quadraticCurveTo(x + w * .2, y - 3, x + w * (.2 + R(j) * .3), y + 1); } c.stroke(); }
  // ice and rock, struck often: long flat faces, and a pit here and there
  if (z === 'disc') { for (let i = 0; i < N * .5 + 1; i++) { const x = R(i + 20) * w, y = R(i + 60) * h, r = 9 + R(i + 5) * 15, t = R(i + 8) * 3; c.fillStyle = alpha(i % 2 ? D : L, .28); c.beginPath(); c.moveTo(x + Math.cos(t) * r, y + Math.sin(t) * r); c.lineTo(x + Math.cos(t + 1.9) * r, y + Math.sin(t + 1.9) * r); c.lineTo(x + Math.cos(t + 3.6) * r * 1.2, y + Math.sin(t + 3.6) * r * 1.2); c.fill(); } }
  // dust that has been stirred
  if (z === 'arms') { c.lineCap = 'round'; for (let j = 0; j < n * 3; j++) { const y = j * 11 + R(j) * 9, q = R(j + 5) * 6; c.strokeStyle = alpha(j % 2 ? D : L, .3); c.lineWidth = 2 + R(j + 9) * 5; c.beginPath(); for (let x = -4; x <= w + 4; x += 6) c.lineTo(x, y + Math.sin(x * .06 + q) * 5 + Math.sin(x * .13 + q * 2) * 2); c.stroke(); } }
  // old and cold: fine cracks that never closed
  if (z === 'halo') { for (let i = 0; i < N * 1.2; i++) { c.fillStyle = alpha(i % 2 ? D : L, .4); c.beginPath(); c.arc(R(i + 20) * w, R(i + 60) * h, .7 + R(i + 90) * 1.1, 0, TAU); c.fill(); } c.strokeStyle = alpha(shade(col, .4), .38); c.lineWidth = 1; c.beginPath(); for (let i = 0; i < N * .4 + 1; i++) { let x = R(i + 11) * w, y = R(i + 31) * h, t = R(i + 41) * 6; c.moveTo(x, y); for (let j = 0; j < 3; j++) { t += (R(i * 5 + j) - .5) * 1.6; x += Math.cos(t) * 9; y += Math.sin(t) * 9; c.lineTo(x, y); } } c.stroke(); }
}
const cache = new Map(); let scale = 0; export const fresh = () => cache.clear();
export const hueOf = (r, Z) => Z.hues[Math.floor(h2(r.id, 3) * 3)];
export const worn = r => { const k = r.hp / r.max; return k > .72 ? 0 : k > .4 ? 1 : 2; };
// shut: rock on every side of it
export function sprite(r, Z, px, shut = false) {
  if (px !== scale) { cache.clear(); scale = px; } const c0 = Math.min(...r.cells.map(c => c[0])), r0 = Math.min(...r.cells.map(c => c[1])), cells = r.cells.map(([c, y]) => [c - c0, y - r0]), K = r.kind, seed = r.id % 6, wear = worn(r), col = r.col = K === 'geode' || K === 'vent' || K === 'gas' || K === 'star' ? shade(Z.deep, .3) : K === 'pole' ? '#8b94a6' : K === 'puff' ? '#cf7a74' : K === 'chamber' ? '#8d7f63' : r.spike ? r.deep ? '#5c4192' : '#a88bd8' : K === 'pulsar' ? shade(Z.deep, .25) : K === 'stream' ? light(hueOf(r, Z), .3) : r.deep && K !== 'grow' ? Z.deep : hueOf(r, Z), k = cells.join(';') + Z.id + K + (r.deep ? 1 : 0) + r.tri + col + seed + wear + shut + (r.spike || ''); let s = cache.get(k); if (s) return s;
  const R = i => h2(seed * 31 + i, i * 7 + 3), w = (Math.max(...cells.map(c => c[0])) + 1) * CELL, h = (Math.max(...cells.map(c => c[1])) + 1) * CELL, cv = document.createElement('canvas'); cv.width = Math.ceil((w + PAD * 2) * px); cv.height = Math.ceil((h + PAD * 2) * px); const c = cv.getContext('2d'); c.scale(px, px); c.translate(PAD, PAD);
  const path = outline(cells, r.tri, K === 'float' || K === 'stream' ? 15 : K === 'gas' || K === 'puff' ? 22 : K === 'chamber' ? 12 : ROUND);
  // where the figure goes: dead centre if there is rock there, else the cell nearest the middle
  const mx = cells.reduce((a, q) => a + q[0] + .5, 0) / cells.length, my = cells.reduce((a, q) => a + q[1] + .5, 0) / cells.length, solid = cells.length === w * h / CELL / CELL; let tx = mx * CELL, ty = my * CELL; if (!solid) { const o = cells.map(q => [Math.hypot(q[0] + .5 - mx, q[1] + .5 - my), q]).sort((a, b) => a[0] - b[0])[0][1]; tx = (o[0] + .5) * CELL; ty = (o[1] + .5) * CELL; } if (r.tri) { tx = CELL * (r.tri % 2 ? .34 : .66); ty = CELL * (r.tri < 3 ? .67 : .33); }
  // the shadow is a picture of its own (soft, so a small one does): the view lays all of them down before any rock, or they fall on the neighbours
  const sh = document.createElement('canvas'); sh.width = w + PAD * 4; sh.height = h + PAD * 4; { const q = sh.getContext('2d'), far = 2000; q.shadowColor = Z.light ? 'rgba(90,60,30,.28)' : 'rgba(8,3,10,.42)'; q.shadowBlur = 8; q.shadowOffsetX = far; q.shadowOffsetY = 4; q.translate(PAD * 2 - far, PAD * 2); q.fill(path); }
  c.fillStyle = col; c.fill(path);
  c.save(); c.clip(path); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, light(col, .1)); g.addColorStop(1, shade(col, .14)); c.fillStyle = g; c.fillRect(-2, -2, w + 4, h + 4); if (K !== 'gas' && K !== 'puff' && K !== 'chamber' && !r.spike) grain(c, Z.id, w, h, col, R);
  // a geode is hollow, and lined with crystals all round: longest in the corners, and short of the figure in the middle
  if (K === 'geode') {
    const N = 14 + cells.length * 2, P = []; for (let i = 0; i < N; i++) { const a = i / N * TAU + .12 + R(i + 60) * .12, u = Math.cos(a), v = Math.sin(a), f = q => Math.sign(q) * Math.sqrt(Math.abs(q)); P.push([w / 2 + f(u) * (w / 2 - 4), h / 2 + f(v) * (h / 2 - 4)]); } c.fillStyle = shade(Z.deep, .85); c.beginPath(); P.forEach(q => c.lineTo(...q)); c.fill();
    P.forEach(([x, y], i) => { const b = Math.atan2(h / 2 - y, w / 2 - x); let l = 7 + R(i) * 6; while (l > 3 && Math.abs(x + Math.cos(b) * l - tx) < 16.5 && Math.abs(y + Math.sin(b) * l - ty) < 9.5) l -= .5; crystal(c, x, y, l, 2 + R(i + 20), b + TAU / 4, ['#a394cf', '#c3b7e4', '#8b7bbd'][i % 3]); });
  }
  // olivine is known by its crystals (view, tufts). With no side for them to stand on, they show inside
  if (K === 'grow' && shut) for (const [x, y, a, l] of [[7, h, .12, 13], [13, h, .5, 9], [w - 7, 0, Math.PI + .12, 13], [w - 13, 0, Math.PI + .5, 9]]) crystal(c, x, y, l, 2.8, a, light(col, .42));
  if (K === 'gas') { const q = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, 19); q.addColorStop(0, '#f6c98a'); q.addColorStop(.6, '#dd8a4c'); q.addColorStop(1, '#9c4a30'); c.fillStyle = q; round(c, w / 2, h / 2, 17.5); }
  // gas off the Red Giant; a chamber the Nautilus has outgrown; crystal from the wall, its edges the way it grows; the still middle of a pulsar
  if (K === 'puff') { const q = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, 22); q.addColorStop(0, '#f6c3ae'); q.addColorStop(.6, '#d9807a'); q.addColorStop(1, '#a34a5a'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,226,208,.45)'; c.lineWidth = 2.4; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(w / 2, h / 2, 15.5, R(i) + i * 2.1, R(i) + i * 2.1 + 1.3); c.stroke(); } }
  if (K === 'chamber') { c.fillStyle = shade(col, .5); c.beginPath(); c.ellipse(w / 2, h / 2, 17.5, 14, 0, 0, TAU); c.fill(); c.strokeStyle = alpha(light(col, .5), .6); c.lineWidth = 1.6; for (const [x, q] of [[-13, 17], [w + 13, 17]]) { c.beginPath(); c.arc(x, h / 2, q + 4, 0, TAU); c.stroke(); } }
  if (r.spike) { const P = [[0, 0], [w * .55, -1], [w, 0], [w + 1, h * .45], [w, h], [w * .42, h + 1], [0, h], [-1, h * .55]], X = u => r.spike < 0 ? u : w - u, o = [X(w * .68), h * .5]; P.forEach((p, i) => { const q = P[(i + 1) % 8]; c.fillStyle = [light(col, .42), light(col, .12), shade(col, .08), shade(col, .3), shade(col, .42), shade(col, .2), light(col, .06), light(col, .28)][i]; c.beginPath(); c.moveTo(X(p[0]), p[1]); c.lineTo(X(q[0]), q[1]); c.lineTo(...o); c.fill(); }); c.fillStyle = shade(col, r.deep ? .3 : .1); c.beginPath(); for (const [a, b] of [[7, 13], [w * .5, 9], [w - 8, 14], [w - 6, h / 2], [w - 9, h - 13], [w * .45, h - 9], [7, h - 14]]) c.lineTo(X(a), b); c.fill(); }
  if (K === 'pulsar') { c.fillStyle = shade(col, .45); round(c, w / 2, h / 2, 17); c.strokeStyle = alpha('#cfe2ff', .55); c.lineWidth = 1.4; c.beginPath(); c.arc(w / 2, h / 2, 17, 0, TAU); c.stroke(); }
  if (K === 'pole') { c.fillStyle = shade(col, .5); c.fillRect(0, 0, 7, h); c.fillRect(w - 7, 0, 7, h); }
  // a moon: the pits it was given, round the edge, clear of the figure
  if (K === 'moon') for (const [x, y, r] of [[10, 10, 4.2], [w - 9, h - 11, 5], [w - 12, 8, 2.6], [8, h - 9, 3]]) { c.fillStyle = alpha(shade(col, .42), .75); round(c, x, y, r); c.fillStyle = alpha(shade(col, .2), .9); round(c, x + .5, y + 1, r * .74); c.strokeStyle = alpha(light(col, .6), .8); c.lineWidth = 1; c.beginPath(); c.arc(x, y, r, .3, 1.9); c.stroke(); }
  c.fillStyle = shade(col, .3); rim(c, path, 0, -2.2, w, h); c.fillStyle = alpha(light(col, .6), r.deep ? .4 : .75); rim(c, path, .25, 1.1, w, h);
  if (K === 'slab') for (const [x, y] of cells) if (!cells.some(q => q[0] === x && q[1] === y - 1)) { const X = x * CELL, Y = y * CELL; c.fillStyle = '#4e5768'; c.fillRect(X, Y, CELL + .7, 9.5); c.fillStyle = '#a3adbd'; c.fillRect(X, Y, CELL + .7, 8); c.fillStyle = '#d5dbe4'; c.fillRect(X, Y, CELL + .7, 2.6); }
  if (wear) { const n = wear * (1 + cells.length * .7); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = r.deep || Z.light ? 'rgba(12,5,12,.55)' : alpha(Z.ink, .5); c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i < n; i++) { const q = cells[i % cells.length], side = R(i + 40) * 4 | 0; let x = q[0] * CELL + (side === 0 ? 2 : side === 1 ? CELL - 2 : 8 + R(i + 41) * 32), y = q[1] * CELL + (side === 2 ? 2 : side === 3 ? CELL - 2 : 8 + R(i + 42) * 32), a = Math.atan2((q[1] + .5) * CELL - y, (q[0] + .5) * CELL - x); c.moveTo(x, y); for (let j = 0; j < 2 + wear; j++) { a += (R(i * 9 + j + 50) - .5) * 1.5; x += Math.cos(a) * 6; y += Math.sin(a) * 6; c.lineTo(x, y); if (j === 1) { c.lineTo(x + Math.cos(a + .9) * 5, y + Math.sin(a + .9) * 5); c.moveTo(x, y); } } } c.stroke(); }
  c.restore();
  if (r.deep && !r.tri && K !== 'slab' && K !== 'star') { const has = (x, y) => cells.some(q => q[0] === x && q[1] === y); for (const [x, y] of cells) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) if (!has(x + a, y) && !has(x, y + b)) bolt(c, (x + .5) * CELL + a * 16.5, (y + .5) * CELL + b * 16.5, 1.9, Z.deep); }
  s = { cv, sh, w, h, W: w + PAD * 2, H: h + PAD * 2, path, tx, ty, base: col, bits: [col, light(col, .25), shade(col, .3)], ink: K === 'gas' ? '#3d150b' : K === 'puff' ? '#46121c' : r.spike && !r.deep ? '#22133f' : K === 'chamber' || K === 'pulsar' ? '#f7ecd8' : K === 'pole' ? '#1f2530' : K === 'geode' || K === 'vent' || K === 'star' || r.deep && K !== 'grow' || Z.light ? '#f7ecd8' : Z.ink }; cache.set(k, s); if (cache.size > 300) cache.delete(cache.keys().next().value); return s;
}
