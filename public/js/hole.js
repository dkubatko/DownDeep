// The black hole, the galaxy seen from outside, and the way from one side to the other.
import { TAU, clamp, lerp, ease, alpha, mix, h2 } from './pen.js';
const STILL = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Black, with a ring of light bent round it and a flat disc of glowing dust. r: how far the black goes. t: seconds, for the dust
export function hole(c, x, y, r, t, { a = 1, glow = 1, warm = '#ffcf8a' } = {}) {
  if (r < .4 || a <= 0) return; const hot = mix(warm, '#ffffff', .72), dim = mix(warm, '#b0402e', .62); c.save(); c.globalAlpha *= a; c.translate(x, y);
  if (glow) { const g = c.createRadialGradient(0, 0, r * .9, 0, 0, r * 3.6); g.addColorStop(0, alpha(warm, .4 * glow)); g.addColorStop(.35, alpha(warm, .13 * glow)); g.addColorStop(1, alpha(warm, 0)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 3.6, 0, TAU); c.fill(); }
  c.rotate(-.2); const G = c.createLinearGradient(-r * 2.7, 0, r * 2.7, 0); for (const [o, f, q] of [[0, dim, 0], [.14, dim, .7], [.32, warm, 1], [.5, hot, 1], [.68, warm, .95], [.86, dim, .55], [1, dim, 0]]) G.addColorStop(o, alpha(f, q));
  const half = up => {
    c.save(); c.beginPath(); c.rect(-r * 3, up ? -r : 0, r * 6, r); c.clip(); c.fillStyle = G; const p = new Path2D(); p.ellipse(0, 0, r * 2.7, r * .46, 0, 0, TAU); p.ellipse(0, 0, r * 1.22, r * .16, 0, 0, TAU); c.fill(p, 'evenodd');
    c.lineCap = 'round'; for (let i = 0; i < 9; i++) { const q = 1.35 + i * .145, v = t * 2.1 / q + i * 2.4; c.strokeStyle = i % 3 ? alpha('#5a1c1c', .3) : alpha('#fffaf0', .55); c.lineWidth = r * .028; c.beginPath(); c.ellipse(0, 0, r * q, r * q * .17, 0, v, v + 1.3); c.stroke(); } c.restore();
  };
  half(true); c.strokeStyle = G; c.lineWidth = r * .3; c.beginPath(); c.arc(0, 0, r * 1.17, Math.PI * .97, TAU + .09); c.stroke(); c.lineWidth = r * .12; c.beginPath(); c.arc(0, 0, r * 1.08, .1, Math.PI * .97); c.stroke();
  c.fillStyle = '#04040a'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.strokeStyle = alpha(hot, .95); c.lineWidth = Math.max(.7, r * .035); c.beginPath(); c.arc(0, 0, r * 1.02, 0, TAU); c.stroke(); half(false); c.restore();
}

// a spiral galaxy, a little from the side. It is drawn once, lying flat, and the picture is what turns
let flat = null; const FLAT = 620;
function spiral() {
  const q = document.createElement('canvas'); q.width = q.height = FLAT; const c = q.getContext('2d'), R = FLAT / 2; c.translate(R, R);
  for (const [k, f, a] of [[1, '#6d5fa8', .3], [.55, '#c98aa8', .34], [.24, '#ffe2b8', .9]]) { const g = c.createRadialGradient(0, 0, 0, 0, 0, R * k); g.addColorStop(0, alpha(f, a)); g.addColorStop(1, alpha(f, 0)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R * k, 0, TAU); c.fill(); }
  for (let i = 0; i < 900; i++) { const k = h2(i, 1) ** .7, wide = (h2(i, 2) + h2(i, 3) - 1) * (.5 + .3 * (1 - k)), an = i % 2 * Math.PI + 4.1 * k ** .8 + wide, d = R * (.07 + .91 * k), s = h2(i, 5) ** 4; c.fillStyle = alpha(['#dfe6ff', '#ffd9c0', '#e6a6c4'][i % 3], (.3 + .7 * s) * (1.05 - k * .75)); c.beginPath(); c.arc(Math.cos(an) * d, Math.sin(an) * d, 1.7 + s * 3.4, 0, TAU); c.fill(); }
  return q;
}
export function galaxy(c, x, y, r, t) { flat ||= spiral(); c.save(); c.translate(x, y); c.rotate(-.32); c.scale(1, .44); c.rotate(t * .05); c.drawImage(flat, -r, -r, r * 2, r * 2); c.fillStyle = '#fff6e2'; c.beginPath(); c.arc(0, 0, r * .055, 0, TAU); c.fill(); c.restore(); }

// Through it. What the screen showed goes round and down the middle; then you do; then the other side opens out of the dark.
// make: puts the other side on the screen, called once, in the dark. x, y: where on the screen the hole is
const IN = 1.35, THROUGH = .75, OUT = 1.05;
export class Passage {
  constructor(v, x, y, make) { this.v = v; this.x = x; this.y = y; this.make = make; this.t = 0; this.was = this.still(); this.now = null; this.calm = STILL(); }
  still() { const q = document.createElement('canvas'); q.width = this.v.cv.width; q.height = this.v.cv.height; q.getContext('2d', { alpha: false }).drawImage(this.v.cv, 0, 0); return q; }
  // the whole picture, turned and drawn together about a point, in a round window
  whirl(c, pic, x, y, turn, size, open, a = 1) { const D = this.v.d; if (size < .004) return; c.save(); c.globalAlpha = a; c.setTransform(D, 0, 0, D, x * D, y * D); c.rotate(turn); c.scale(size, size); if (open !== null) { c.beginPath(); c.arc(0, 0, open, 0, TAU); c.clip(); } c.drawImage(pic, -this.x0, -this.y0, this.v.vw, this.v.vh); c.restore(); }
  // draws a frame. True when it is over
  step(dt) {
    const v = this.v, c = v.c, D = v.d, W = v.vw, H = v.vh, cx = W / 2, cy = H * .5, far = Math.hypot(W, H); this.t += dt; const t = this.t;
    if (this.calm) { if (t > .3 && !this.now) { this.make(); this.now = this.still(); } const p = this.now || this.was, a = this.now ? clamp((t - .3) / .35) : 1 - clamp(t / .3); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#04040a'; c.fillRect(0, 0, W * D, H * D); c.globalAlpha = a; c.drawImage(p, 0, 0); c.globalAlpha = 1; return t > .65; }
    if (t >= IN + THROUGH * .6 && !this.now) { this.make(); this.now = this.still(); }
    c.setTransform(D, 0, 0, D, 0, 0); c.fillStyle = '#04040a'; c.fillRect(0, 0, W, H); const k = clamp(t / IN), q = clamp((t - IN) / THROUGH), o = clamp((t - IN - THROUGH) / OUT);
    if (!o) {
      const e = ease.io(k), x = lerp(this.x, cx, e), y = lerp(this.y, cy, e), r = lerp(10, W * .15, ease.out(k)) * (1 + 14 * ease.in(q));
      for (let i = 0; i < 90; i++) { const a = h2(i, 1) * TAU + t * .12 * (1 + h2(i, 4)), m = (.12 + h2(i, 2)) * far * .62 * (1 + q * q * 1.2), z = .5 + h2(i, 3); c.fillStyle = alpha('#eef2ff', (.25 + .5 * h2(i, 5)) * clamp(k * 3)); c.beginPath(); c.arc(x + Math.cos(a) * m, y + Math.sin(a) * m, z, 0, TAU); c.fill(); }
      hole(c, x, y, r, this.t * 1.6, { a: clamp(k * 2.2) }); this.x0 = this.x; this.y0 = this.y; this.whirl(c, this.was, x, y, Math.PI * 1.15 * ease.in(k) + k * .25, (1 - ease.in(k)) ** 1.25, k < .12 ? null : lerp(far, H * .3, clamp((k - .12) * 1.6)), 1 - clamp((k - .82) / .18));
      if (q > .55) { c.fillStyle = alpha('#04040a', clamp((q - .55) / .4)); c.fillRect(0, 0, W, H); }
    } else { this.x0 = cx; this.y0 = cy; const e = ease.out(o); this.whirl(c, this.now, cx, cy, -1.1 * (1 - e), lerp(.55, 1, e), lerp(0, far * .62, ease.io(o)), clamp(o * 2.5)); c.strokeStyle = alpha('#ffe9c6', .8 * (1 - o)); c.lineWidth = 2.5 * (1 - o) + .3; c.beginPath(); c.arc(cx, cy, lerp(0, far * .62, ease.io(o)) * lerp(.55, 1, e), 0, TAU); c.stroke(); }
    return t >= IN + THROUGH + OUT;
  }
}
