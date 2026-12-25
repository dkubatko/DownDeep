// The way in: dusk above, the Earth cut open below. Layers you have reached are lit; the rest is still dark. Its centre is the button.
import { W, ZONES, HOLE, CENTRE, depthAt, say } from './data.js';
import { type, mix, alpha, clamp, lerp, ease, h2, light, shade, TAU } from './pen.js';
import { rig } from './rigs.js';
import { hole } from './hole.js';
const SKY = [[0, '#1c2438'], [.42, '#4b4560'], [.74, '#a96f68'], [.94, '#e7ab7c'], [1, '#f0c391']], INK = '#fbf3e2', STILL = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
export class Home {
  constructor(view) { this.v = view; this.on = false; this.t = 0; this.go = 0; this.spin = 0; this.from = this.to = null; this.move = 1; }
  // The line hangs where your best run got to. It only moves when a run has just gone deeper, once, from the old mark to the new one:
  // not on opening the game, not on coming back from a menu. True if there was something new to show, so that it can be remembered.
  show(save) {
    this.on = true; this.go = 0; const seen = save.stats.runs + (save.run ? 1 : 0) > 0, look = [save.bestZone, seen].join(); if (this.save !== save || look !== this.look) this.key = ''; this.look = look; this.save = save; this.zone = Math.min(HOLE - 1, save.bestZone); const best = Math.min(CENTRE, save.best); if (best === this.to) return false;
    const deeper = save.best > save.seenBest; this.from = Math.min(CENTRE, deeper ? save.seenBest : save.best); this.to = best; this.move = deeper && this.from < best ? 0 : 1; save.seenBest = save.best; return deeper;
  }
  // how far down the picture a depth is
  hang(m) { let z = 0; while (z < 6 && ZONES[z].to < m) z++; let k = 0; while (k < 1 && depthAt(z, k) < m) k += .01; return m > 0 ? clamp(this.cy - lerp(this.R[z], z < 6 ? this.R[z + 1] : 40, k), this.top + 34, this.cy - 78) : this.top + 34; }
  lay() { const v = this.v, H = (v.vh - v.safeB) / v.s, T = v.safeT / v.s; this.cy = H - 76 / v.s; this.top = T + Math.max(206, Math.min(286, H * .37)); const R = this.cy - this.top, w = [.066, .105, .12, .15, .165, .165]; let r = R; this.R = [R]; for (const q of w) this.R.push(r -= q * (R - 50) / .771); this.T = T; this.far = [236, T + 106]; const st = document.documentElement.style, [x, y] = this.spot(); st.setProperty('--fx', x + 'px'); st.setProperty('--fy', y + 'px'); }
  // the way to the other side hangs in the sky, once you have been through it. Where it is, in the window
  spot() { const v = this.v; return [v.ox + this.far[0] * v.s, this.far[1] * v.s]; }
  // everything that holds still, painted once
  still() {
    const v = this.v, k = [v.vw, v.vh, this.zone, v.safeT].join(); if (k === this.key) return; this.key = k; const cv = this.pic ||= document.createElement('canvas'), px = Math.min(v.d, 2) * v.s, L = this.L = -v.ox / v.s - 2, Wd = this.Wd = v.vw / v.s + 4, H = this.H = v.vh / v.s + 2; cv.width = Math.ceil(Wd * px); cv.height = Math.ceil(H * px); const c = cv.getContext('2d'), cx = 180, cy = this.cy, top = this.top, R = this.R; c.setTransform(px, 0, 0, px, -L * px, 0);
    const g = c.createLinearGradient(0, 0, 0, top + 14); for (const [o, f] of SKY) g.addColorStop(o, f); c.fillStyle = g; c.fillRect(L, 0, Wd, H); const S = v.scene; for (let i = 0; i < 46; i++) { const y = h2(i, 2) ** 1.5 * top * .62; c.fillStyle = alpha('#fff4dc', (.5 - y / top * .7) * (.4 + h2(i, 5) * .6)); c.beginPath(); c.arc(L + h2(i, 1) * Wd, y, .5 + h2(i, 3) * .6, 0, TAU); c.fill(); }
    // a low sun, and ridges going back into the haze
    const sx = 262, sy = top - 66; S.halo(c, sx, sy, 150, '#ffd9a0', .5); c.fillStyle = '#ffe9c6'; c.beginPath(); c.arc(sx, sy, 19, 0, TAU); c.fill();
    for (const [i, h, f] of [[0, 66, '#a5716f'], [1, 46, '#7d5665'], [2, 28, '#54405a'], [3, 13, '#352d48']]) { c.fillStyle = f; c.beginPath(); c.moveTo(L, H); for (let x = L; x <= L + Wd + 6; x += 3) { const n = Math.sin(x * .013 * (1 + i * .35) + i * 2.1) * .5 + Math.sin(x * .034 * (1 + i * .2) + i * 4) * .26 + Math.abs(Math.sin(x * .061 + i * 3)) * .2; c.lineTo(x, top - h * (.62 + n * .62)); } c.lineTo(L + Wd + 6, H); c.fill(); }
    const seenAny = this.save.stats.runs + (this.save.run ? 1 : 0) > 0; for (let i = 0; i < 7; i++) {
      const Z = ZONES[i], seen = seenAny && i <= this.zone, r = R[i], a = Z.light ? '#f3dcae' : seen ? mix(Z.sky[0], Z.rock, .2) : '#1d2230', b = Z.light ? '#f0c987' : seen ? mix(Z.sky[0], Z.sky[1], .45) : '#151923'; c.save(); c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.shadowColor = 'rgba(6,6,14,.5)'; c.shadowBlur = 9 * px; c.fillStyle = b; c.fill(); c.shadowColor = 'transparent'; c.clip(); const q = c.createRadialGradient(cx, cy, R[i + 1] || 0, cx, cy, r); q.addColorStop(0, b); q.addColorStop(1, a); c.fillStyle = q; c.fillRect(L, 0, Wd, H);
      if (i < 6) for (const d of [0, 1]) { c.globalAlpha = seen ? .8 : .1; const t = S.tile(v, Z, d); c.drawImage(t, L, cy - r - 30 - i * 60 - d * 90, Wd, 760); } c.globalAlpha = 1; c.restore(); if (i < 6 || seen) { c.strokeStyle = seen ? alpha(light(Z.rock, .2), .75) : alpha('#fbf3e2', .1); c.lineWidth = 1.2; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.stroke(); } }
    S.halo(c, cx, cy, 170, '#ffc77a', .55); const e = c.createLinearGradient(0, H - 130, 0, H); e.addColorStop(0, 'rgba(12,12,20,0)'); e.addColorStop(1, 'rgba(12,12,20,.72)'); c.fillStyle = e; c.fillRect(L, H - 130, Wd, 130);
    // a few trees on the rim, and the headframe
    c.fillStyle = '#231f33'; const on = x => cy - Math.sqrt(Math.max(0, R[0] ** 2 - (x - cx) ** 2)); for (let i = 0; i < 17; i++) { const x = L + h2(i, 21) * Wd, h = 9 + h2(i, 22) * 11, y = on(x) + 1; if (Math.abs(x - cx) < 34) continue; c.beginPath(); c.moveTo(x - h * .24, y); c.lineTo(x, y - h); c.lineTo(x + h * .24, y); c.fill(); } c.strokeStyle = '#231f33'; c.lineCap = c.lineJoin = 'round'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(cx - 16, top + 1); c.lineTo(cx - 4, top - 40); c.lineTo(cx + 4, top - 40); c.lineTo(cx + 16, top + 1); c.moveTo(cx + 5, top - 38); c.lineTo(cx + 31, top + 2); c.stroke(); c.lineWidth = 1.4; c.beginPath(); c.moveTo(cx - 13, top - 10); c.lineTo(cx + 9, top - 24); c.moveTo(cx + 13, top - 10); c.lineTo(cx - 9, top - 24); c.moveTo(cx - 13, top - 10); c.lineTo(cx + 13, top - 10); c.moveTo(cx - 9, top - 24); c.lineTo(cx + 9, top - 24); c.stroke(); c.fillRect(cx - 52, on(cx - 42) - 11, 20, 13); c.beginPath(); c.moveTo(cx - 55, on(cx - 42) - 10); c.lineTo(cx - 42, on(cx - 42) - 18); c.lineTo(cx - 29, on(cx - 42) - 10); c.fill(); c.fillStyle = '#ffce86'; c.fillRect(cx - 45, on(cx - 42) - 7, 5, 5);
  }
  // what never stops: a few stars flicker, and warmth goes out from the core, one slow ring at a time
  alive(c, G) {
    if (STILL || G) return; const cx = 180, cy = this.cy, R = this.R, top = this.top; c.fillStyle = '#fff4dc';
    for (let i = 0; i < 46; i += 5) { const y = h2(i, 2) ** 1.5 * top * .62, k = Math.max(0, Math.sin(this.t * (.5 + h2(i, 7) * .5) + i * 1.7)) ** 6; if (k < .02) continue; c.globalAlpha = k * .8 * (1 - y / top); c.beginPath(); c.arc(this.L + h2(i, 1) * this.Wd, y, .8 + k * .7, 0, TAU); c.fill(); } c.globalAlpha = 1;
    const T = this.t % 7, q = T / 5.2, beat = T < .8 ? ease.io(T / .8) : 1 - ease.io(clamp((T - .8) / 3)); this.v.scene.halo(c, cx, cy, 150, '#ffc77a', beat * .5); if (q >= 1) return; const r = lerp(40, R[0], 1 - (1 - q) ** 1.6), w = 50, a = .17 * Math.sin(Math.PI * Math.min(1, q * 1.02)) ** .8; if (!(a > 0)) return;
    const g = c.createRadialGradient(cx, cy, Math.max(0, r - w), cx, cy, r + 20); g.addColorStop(0, 'rgba(255,214,150,0)'); g.addColorStop(.66, `rgba(255,214,150,${a})`); g.addColorStop(1, 'rgba(255,214,150,0)'); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, Math.min(R[0], r + 20), 0, TAU); c.fill();
  }
  render(dt) {
    const v = this.v, c = v.c, D = v.d, s = v.s; this.t += dt; this.move = Math.min(1, this.move + dt / 1.5); this.spin += dt * (this.move < 1 ? 4 : .25); this.lay(); this.still(); const cx = 180, cy = this.cy, R = this.R, top = this.top; if (this.go) this.go = Math.min(1, this.go + dt / .9); const G = ease.io(this.go), Q = 1 + G * G * 16; c.setTransform(D * s, 0, 0, D * s, v.ox * D, 0); c.save(); c.translate(cx, top); c.scale(Q, Q); c.translate(-cx, -top); c.drawImage(this.pic, this.L, 0, this.Wd, this.H);
    this.alive(c, G); if (this.save.bestZone >= HOLE) { const [x, y] = this.far; hole(c, x, y, 11, STILL ? 1 : this.t * .8, { glow: .7 }); if (this.save.best > CENTRE && top - this.T > 250) type(c, say(this.save.best), x, y + 38, 13.5, alpha(INK, .8 * (1 - clamp(this.go * 5))), 550, 'n', 'center'); }
    c.strokeStyle = '#231f33'; c.lineWidth = 1.6; c.beginPath(); c.arc(cx, top - 43, 6, 0, TAU); for (let i = 0; i < 3; i++) { const a = this.spin + i * TAU / 3; c.moveTo(cx, top - 43); c.lineTo(cx + Math.cos(a) * 6, top - 43 + Math.sin(a) * 6); } c.stroke();
    // the line, as far as you have been
    const y = lerp(this.hang(this.from), this.hang(this.to), ease.io(this.move)); c.strokeStyle = 'rgba(8,8,16,.45)'; c.lineWidth = 7; c.beginPath(); c.moveTo(cx, top + 1); c.lineTo(cx, Math.max(top + 1, y - 10)); c.stroke(); const lamp = STILL ? .5 : .5 - Math.cos(this.t * TAU / 4.6) * .5, sway = STILL ? 0 : Math.sin(this.t * TAU / 6.4) * (1 - G), gx = cx + sway * 1.5; c.strokeStyle = INK; c.lineWidth = 1.3; c.beginPath(); c.moveTo(cx, top - 37); c.lineTo(cx, top); c.quadraticCurveTo(cx, lerp(top, y, .6), gx, y - 18); c.stroke(); v.scene.halo(c, gx, y, 56 + lamp * 30, '#ffdca0', .16 + lamp * .56); c.save(); c.translate(gx, y); c.rotate(-sway * .045); rig(c, this.save.gun); c.restore(); c.restore();
    if (this.go > .5) { c.fillStyle = alpha(ZONES[0].sky[1], clamp((this.go - .5) * 2.2)); c.fillRect(this.L, 0, this.Wd, this.H); }
    const a = 1 - clamp(this.go * 5); if (a > 0) { c.globalAlpha = a; const y0 = this.T + 26 + 56; type(c, 'Down', 20, y0, 50, INK, 600, 'e'); type(c, 'Deep', 20, y0 + 47, 50, INK, 600, 'e'); const b = this.to; if (b > 0) { type(c, say(b), cx + 26, y + 1, 17, INK, 600); type(c, 'your deepest', cx + 26, y + 17, 13.5, alpha(INK, .8), 450); } c.globalAlpha = 1; }
    return this.go >= 1;
  }
}
