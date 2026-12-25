// What is behind the rock. Each layer is a haze with one light in it and two ranks of scenery that slide past at their own speeds.
import { CELL, X0, X1, UNDER, zoneAt } from './data.js';
import { TAU, clamp, mix, alpha, light, shade, h2 } from './pen.js';
import { crystal } from './rock.js';
const H = 760, round = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const stalk = (c, x, y, w, h) => { c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x - w * .25, y + h * .35, x, y + h); c.quadraticCurveTo(x + w * .3, y + h * .35, x + w, y); c.fill(); };
// stars: small, still, and not many. A sky is mostly what is between them
const stars = (c, W, R, n, top) => { for (let i = 0; i < n; i++) { const k = R(i + 610) ** 3; c.fillStyle = alpha('#eef2ff', Math.min(1, (.3 + k * .7) * top)); round(c, R(i + 500) * W, 4 + R(i + 560) * (H - 8), .55 + k * 1.2); } };
// scenery, drawn so that top and bottom meet. d: 0 far, 1 near
const PAINT = {
  soil(c, W, a, b, R, d) {
    c.fillStyle = a; for (let i = 0; i < (d ? 9 : 16); i++) { const x = R(i) * W, y = R(i + 50) * H, r = (6 + R(i + 90) * 17) * (d ? .7 : 1.4); for (const o of [0, -H, H]) { c.beginPath(); c.ellipse(x, y + o, r * 1.3, r, R(i) * 3, 0, TAU); c.fill(); } }
    c.strokeStyle = b; c.lineCap = 'round'; for (let i = 0; i < (d ? 5 : 7); i++) { let x = R(i + 7) * W, y = R(i + 17) * H, an = 1.2 + R(i) * .8; const n = 13; for (let j = 0; j < n; j++) { const q = [x, y]; an += (R(i * 13 + j) - .5) * .9; an = clamp(an, .5, 2.6); x += Math.cos(an) * 24; y += Math.sin(an) * 24; c.lineWidth = (n - j) * (d ? .95 : 1.2); for (const o of [0, -H]) { c.beginPath(); c.moveTo(q[0], q[1] + o); c.lineTo(x, y + o); c.stroke(); if (j % 4 === 2) { c.beginPath(); c.moveTo(x, y + o); c.quadraticCurveTo(x + (j % 8 - 4) * 9, y + o + 14, x + (j % 8 - 4) * 13, y + o + 34); c.save(); c.lineWidth *= .45; c.stroke(); c.restore(); } } } }
  },
  lime(c, W, a, b, R, d) {
    c.fillStyle = a; for (let k = 0; k < 3; k++) { const y = k * H / 3 + (d ? 90 : 0); for (const o of [0, -H]) { for (let i = 0; i < 15; i++) { const x = (i + R(i + k * 20) * .8) / 14 * W, w = 11 + R(i + 40 + k) * 18, h = 50 + R(i + 80 + k) * (d ? 95 : 130); stalk(c, x, y + o - 2, w, h); } for (let i = 0; i < 8; i++) { const x = (i + R(i + 7 * k)) / 8 * W, h = 30 + R(i + 60) * 60; c.save(); c.translate(x, y + o + H / 3 - 22); c.scale(1, -1); stalk(c, 0, 0, 14 + R(i) * 12, h); c.restore(); } } }
    c.fillStyle = c.strokeStyle = b; c.lineCap = 'round'; for (let i = 0; i < (d ? 2 : 1); i++) { const x = R(i + 300) * W, y = (i + .4) / 2 * H, q = 15 + R(i) * 16; c.lineWidth = q * .24; c.beginPath(); for (let t = 0; t < 15; t += .25) c.lineTo(x + Math.cos(t) * t * q * .075, y + Math.sin(t) * t * q * .075); c.stroke(); }
  },
  granite(c, W, a, b, R, d) {
    const n = d ? 13 : 9; for (let i = 0; i < n * 2; i++) { const x = R(i) * W, y = R(i + 50) * H, r = (d ? 34 : 66) * (.6 + R(i + 90)), k = 5 + (i % 3), P = Array.from({ length: k }, (_, j) => { const t = (j + R(i * 5 + j) * .5) / k * TAU; return [Math.cos(t) * r, Math.sin(t) * r * .85]; }); for (const o of [0, -H, H]) { c.save(); c.translate(x, y + o); c.fillStyle = a; c.beginPath(); P.forEach(p => c.lineTo(...p)); c.fill(); c.fillStyle = b; c.beginPath(); c.moveTo(0, -r * .1); c.lineTo(...P[0]); c.lineTo(...P[1]); c.lineTo(...P[2]); c.fill(); c.restore(); } }
    c.strokeStyle = b; c.lineWidth = d ? 5 : 3; c.lineJoin = 'round'; for (let i = 0; i < 3; i++) { for (const o of [0, -H]) { c.beginPath(); let x = R(i + 400) * W, y = i * H / 3 + o; for (let j = 0; j < 9; j++) { c.lineTo(x, y); x += (R(i * 9 + j) - .5) * 80; y += 34; } c.stroke(); } }
  },
  upper(c, W, a, b, R, d) { for (let i = 0; i < (d ? 9 : 8); i++) { const left = i % 2, x = left ? -8 : W + 8, y = (i + R(i) * .6) / 8 * H; for (const o of [0, -H, H]) for (let j = 0; j < 5; j++) crystal(c, x + (left ? 1 : -1) * j * 7, y + o + j * 11 - 20, (d ? 78 : 130) * (.55 + R(i * 5 + j) * .6), (d ? 11 : 19) * (.7 + R(j + i) * .5), (left ? 1 : -1) * (.75 + j * .2 + R(i + j) * .25), j % 2 ? a : b); } },
  lower(c, W, a, b, R, d) { for (let i = 0; i < (d ? 4 : 5); i++) { const x = (i + .2 + R(i) * .6) / (d ? 4 : 5) * W; for (let j = 0; j < 9; j++) { const y = j / 9 * H, r = (d ? 17 : 34) * (.6 + .5 * Math.sin(j * 1.4 + i * 2) + .3 * R(i * 9 + j)); c.fillStyle = j % 3 ? a : b; for (const o of [0, -H, H]) { c.beginPath(); c.ellipse(x + Math.sin(j / 9 * TAU + i) * 26, y + o, Math.abs(r) + 4, Math.abs(r) * 1.5 + 14, 0, 0, TAU); c.fill(); } } } },
  outer(c, W, a, b, R, d) { c.lineCap = 'round'; for (let i = 0; i < (d ? 9 : 12); i++) { const y = (i + R(i) * .5) / (d ? 9 : 12) * H, w = (d ? 13 : 28) * (.5 + R(i + 9)); c.strokeStyle = i % 2 ? a : b; c.lineWidth = w; for (const o of [0, -H, H]) { c.beginPath(); for (let x = -40; x <= W + 40; x += 14) c.lineTo(x, y + o + Math.sin(x * .017 + i * 1.7) * 38 + Math.sin(x * .041 + i) * 11); c.stroke(); } } for (let i = 0; i < 9; i++) { c.fillStyle = b; round(c, R(i + 70) * W, 40 + R(i + 80) * (H - 80), 4 + R(i) * 9); } },
  inner(c, W, a, b, R, d) { for (let i = 0; i < (d ? 7 : 6); i++) { const x = (i + R(i) * .7) / (d ? 7 : 6) * W, w = (d ? 11 : 26) * (.6 + R(i + 5) * .7); for (const [k, q] of [[-1, a], [1, b]]) { c.fillStyle = q; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + k * w, 0); c.lineTo(x + k * w, H); c.lineTo(x, H); c.fill(); } } if (d) for (let i = 0; i < 6; i++) { const x = R(i + 20) * W, y = 60 + (i / 6) * (H - 110); for (let j = 0; j < 4; j++) crystal(c, x + j * 9 - 14, y + 30, 44 + R(i * 4 + j) * 40, 8, (j - 1.5) * .34, j % 2 ? a : b); } },
  // dust drawn out into long rings, and the rubble that goes round in it
  disc(c, W, a, b, R, d) {
    stars(c, W, R, d ? 14 : 110, 1); c.lineCap = 'round';
    for (let i = 0; i < (d ? 6 : 11); i++) { const y = (i + R(i) * .6) / (d ? 6 : 11) * H, w = (d ? 2.5 : 12) * (.4 + R(i + 9)), dip = 46 + R(i + 30) * 26; c.strokeStyle = i % 3 ? a : b; c.lineWidth = w; for (const o of [0, -H, H]) { c.beginPath(); c.moveTo(-30, y + o + dip); c.quadraticCurveTo(W * (.35 + R(i + 3) * .3), y + o - dip, W + 30, y + o + dip * (.4 + R(i + 5))); c.stroke(); } }
    if (d) for (let i = 0; i < 26; i++) { const x = R(i + 70) * W, y = R(i + 90) * H, r = 2 + R(i + 40) ** 2 * 15, n = 5 + i % 3; for (const o of [0, -H, H]) { const P = Array.from({ length: n }, (_, j) => { const t = (j + R(i * 7 + j) * .6) / n * TAU; return [x + Math.cos(t) * r, y + o + Math.sin(t) * r * .8]; }); c.fillStyle = a; c.beginPath(); P.forEach(p => c.lineTo(...p)); c.fill(); if (r > 5) { c.fillStyle = b; c.beginPath(); c.moveTo(x - r * .1, y + o); c.lineTo(...P[2]); c.lineTo(...P[3]); c.lineTo(...P[4]); c.fill(); } } }
  },
  // clouds of gas, lit at the edge that faces the young stars
  arms(c, W, a, b, R, d) {
    if (!d) stars(c, W, R, 90, 1);
    for (let i = 0; i < (d ? 4 : 5); i++) { const x = R(i + 5) * W, y = (i + R(i) * .5) / (d ? 4 : 5) * H, n = d ? 9 : 12, q = d ? 20 : 40; for (const [f, up] of [[b, 3.5], [a, 0]]) { c.fillStyle = f; for (let j = 0; j < n; j++) { const t = j / n, u = x + (t - .5) * (d ? 190 : 330) + (R(i * 11 + j) - .5) * 30, v = y + Math.sin(t * 5 + i * 2) * 26 + (R(i * 5 + j + 40) - .5) * 34, r = q * (.55 + R(i * 3 + j + 80) * .8) * (1 - Math.abs(t - .5)); for (const o of [0, -H, H]) round(c, u - up, v + o - up, r); } } }
    if (d) stars(c, W, i => R(i + 77), 22, 1.1);
  },
  // nearly nothing: far galaxies, a finger wide, and threads you would miss
  halo(c, W, a, b, R, d) {
    stars(c, W, R, d ? 16 : 80, .8); c.lineCap = 'round';
    if (!d) for (let i = 0; i < 5; i++) { let x = R(i + 7) * W, y = i / 5 * H, an = .9 + R(i) * 1.2; c.strokeStyle = alpha(b, .5); for (let j = 0; j < 12; j++) { const q = [x, y]; an += (R(i * 13 + j) - .5) * .7; x += Math.cos(an) * 26; y += Math.sin(an) * 26; c.lineWidth = 3 - j * .2; for (const o of [0, -H]) { c.beginPath(); c.moveTo(q[0], q[1] + o); c.lineTo(x, y + o); c.stroke(); } } }
    for (let i = 0; i < (d ? 4 : 7); i++) { const x = R(i + 21) * W, y = 40 + (i + R(i + 33) * .7) / (d ? 4 : 7) * (H - 90), r = (d ? 17 : 9) * (.6 + R(i + 44) * .7), t = R(i + 55) * 3, k = .25 + R(i + 66) * .4; c.save(); c.translate(x, y); c.rotate(t); c.scale(1, k); for (const [q, f] of [[1, a], [.6, b], [.24, light(b, .35)]]) { c.fillStyle = f; round(c, 0, 0, r * q); } c.strokeStyle = b; c.lineWidth = r * .13; for (const s of [0, Math.PI]) { c.beginPath(); for (let j = 0; j < 12; j++) { const w = s + j * .24, q = r * (.35 + j * .075); c.lineTo(Math.cos(w) * q, Math.sin(w) * q); } c.stroke(); } c.restore(); }
  },
};
export class Scene {
  constructor() { this.tiles = new Map(); this.back = new Map(); this.glows = new Map(); this.key = ''; }
  // one offscreen picture per layer and rank, made when first needed
  tile(v, Z, d) { const k = Z.id + d; let t = this.tiles.get(k); if (t) return t; const W = Math.ceil(v.vw / v.s) + 4, px = Math.min(2, v.s * v.d) * (d ? 1 : .75); t = document.createElement('canvas'); t.width = Math.ceil(W * px); t.height = Math.ceil(H * px); const c = t.getContext('2d'); c.scale(px, px); const m = mix(Z.sky[0], Z.sky[1], .45), a = Z.open ? mix(m, Z.glow, d ? .15 : .09) : Z.light ? mix(m, '#c9a468', d ? .42 : .16) : d ? mix(m, Z.sky[1], .52) : mix(m, Z.glow, .07), b = Z.open ? mix(m, Z.glow, d ? .27 : .17) : Z.light ? mix(a, '#fff8e8', .3) : d ? mix(m, Z.sky[1], .72) : mix(m, Z.glow, .12); let seed = Z.id.length * 97 + Z.id.charCodeAt(1) + d * 31; PAINT[Z.id](c, W, a, b, i => h2(seed + i, i * 3 + 11), d); t.W = W; this.tiles.set(k, t); return t; }
  haze(v, Z) { let b = this.back.get(Z.id); if (b) return b; b = document.createElement('canvas'); const w = b.width = 120, h = b.height = 240, c = b.getContext('2d'), g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, Z.sky[0]); g.addColorStop(1, Z.sky[1]); c.fillStyle = g; c.fillRect(0, 0, w, h); const low = Z.id === 'lower' || Z.id === 'outer', q = c.createRadialGradient(w / 2, low ? h : h * .2, 4, w / 2, low ? h : h * .2, h * .62); q.addColorStop(0, alpha(Z.glow, Z.light ? .9 : Z.open ? .2 : low ? .5 : .38)); q.addColorStop(.5, alpha(Z.glow, Z.light ? .4 : Z.open ? .06 : .12)); q.addColorStop(1, alpha(Z.glow, 0)); c.fillStyle = q; c.fillRect(0, 0, w, h); this.back.set(Z.id, b); return b; }
  glow(col) { let g = this.glows.get(col); if (g) return g; g = document.createElement('canvas'); g.width = g.height = 128; const c = g.getContext('2d'), q = c.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, alpha(col, 1)); q.addColorStop(.25, alpha(col, .5)); q.addColorStop(.6, alpha(col, .13)); q.addColorStop(1, alpha(col, 0)); c.fillStyle = q; c.fillRect(0, 0, 128, 128); this.glows.set(col, g); return g; }
  halo(c, x, y, r, col, a) { if (a <= .01) return; const o = c.globalAlpha, m = c.globalCompositeOperation; c.globalAlpha = a; c.globalCompositeOperation = 'lighter'; c.drawImage(this.glow(col), x - r, y - r, r * 2, r * 2); c.globalAlpha = o; c.globalCompositeOperation = m; }
  // the ground only moves between turns, so while it holds still the whole picture is kept and stamped
  render(c, v, w, t) {
    const k = [w.top, w.rise, v.vw, v.vh, v.s, v.d, v.near, v.epoch, w.starts.length, w.state === 'hole'].join(); if (w.rise || w.state === 'rise') { this.held = null; this.paint(c, v, w); return; }
    if (this.held !== k) { const q = this.pic ||= document.createElement('canvas'), W = Math.round((v.vw + 24) * v.d), H = Math.round((v.vh + 24) * v.d); if (q.width !== W || q.height !== H) { q.width = W; q.height = H; } const x = q.getContext('2d', { alpha: false }); x.setTransform(v.d * v.s, 0, 0, v.d * v.s, (v.ox + 12) * v.d, (12 - v.near * v.s) * v.d); this.paint(x, v, w); this.held = k; }
    c.drawImage(this.pic, -(v.ox + 12) / v.s, v.near - 12 / v.s, (v.vw + 24) / v.s, (v.vh + 24) / v.s);
  }
  paint(c, v, w) {
    const k = [v.vw, v.vh, v.s, v.d].join(); if (k !== this.key) { this.key = k; this.tiles.clear(); this.back.clear(); } const L = -v.ox / v.s - 2, Wd = v.vw / v.s + 4, top = v.near - 12, bot = v.far + 12, st = w.lands(), off = w.top * CELL - w.rise;
    for (let i = 0; i < st.length; i++) {
      const Z = zoneAt(st[i].zone), y0 = i ? w.y(st[i].row - UNDER) : -1e5, y1 = i + 1 < st.length ? w.y(st[i + 1].row - UNDER) : 1e5; if (y1 < top || y0 > bot + 30) continue; c.save(); c.beginPath(); if (y0 > top - 30) { c.moveTo(L, bot + 9); c.lineTo(L, y0); for (let x = L; x <= L + Wd + 12; x += 12) c.lineTo(x, y0 + Math.sin(x * .045 + st[i].zone) * 7 + Math.sin(x * .13) * 3); c.lineTo(L + Wd + 12, bot + 9); } else c.rect(L, top, Wd, bot - top); c.clip(); c.drawImage(this.haze(v, Z), L, top, Wd, bot - top); for (const d of [0, 1]) { const T = this.tile(v, Z, d), q = ((-off * (d ? .55 : .28)) % H + H) % H; for (let y = q - H + Math.floor((top + H) / H) * 0; y < bot; y += H) if (y + H > top) c.drawImage(T, L, y, Wd, H); if (q > 0 && q - H > top) c.drawImage(T, L, q - 2 * H, Wd, H); if (!d) { c.globalAlpha = Z.light ? .3 : .2; c.drawImage(this.haze(v, Z), L, top, Wd, bot - top); c.globalAlpha = 1; } } c.restore();
      // the seam between two layers: one lit edge
      if (y0 > top - 30 && y0 < bot) { c.lineCap = 'round'; c.strokeStyle = light(Z.rock, .3); c.lineWidth = 1.6; c.beginPath(); for (let x = L; x <= L + Wd + 12; x += 12) c.lineTo(x, y0 + Math.sin(x * .045 + st[i].zone) * 7 + Math.sin(x * .13) * 3); c.stroke(); }
    }
    this.walls(c, v, w, L, Wd, top, bot);
  }
  // the sides of the shaft: rough, near, and lit along the edge
  walls(c, v, w, L, Wd, top, bot) {
    const r0 = Math.floor((top - w.rise) / 24) - 1, off = w.top * 2; for (const side of [0, 1]) { const e = side ? X1 + 2.5 : X0 - 2.5, s = side ? 1 : -1, pts = []; for (let r = r0; r <= (bot - w.rise) / 24 + 1; r++) { const n = r + off; pts.push([e + s * (h2(n, side + 5) * 5.5), r * 24 + w.rise + (h2(n, side + 9) - .5) * 9, n]); }
      for (let i = 0; i < pts.length - 1; i++) { const [x, y, n] = pts[i], [x2, y2] = pts[i + 1], Z = zoneAt(w.zoneOf(Math.floor(n / 2) + UNDER)), D = Z.light ? '#c6a062' : mix(Z.sky[1], '#08050a', .35); c.fillStyle = D; c.beginPath(); c.moveTo(x, y - .4); c.lineTo(x2, y2 + .4); c.lineTo(side ? L + Wd : L, y2 + .4); c.lineTo(side ? L + Wd : L, y - .4); c.fill(); c.strokeStyle = Z.light ? '#f4e3bd' : mix(D, Z.rock, side ? .16 : .3); c.lineWidth = 1.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + s, y); c.lineTo(x2 + s, y2); c.stroke(); } }
  }
}
