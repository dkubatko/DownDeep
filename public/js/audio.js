// All sound is made here: struck wood and stone over a slow, low room. Every hit in a turn climbs the scale the layer is in.
const N = m => 440 * 2 ** ((m - 69) / 12), P5 = [0, 2, 4, 7, 9], M5 = [0, 3, 5, 7, 10], LY = [0, 2, 4, 6, 9], PH = [0, 1, 5, 7, 8];
// root, scale, seconds per chord, and four chords as steps above the root
const PLACES = { home: [50, P5, 9, [[0, 7, 14, 16], [-5, 7, 11, 16], [-3, 4, 12, 16], [-7, 5, 12, 14]]], soil: [50, P5, 7, [[0, 7, 12, 16], [-5, 7, 11, 14], [-3, 4, 9, 12], [-7, 5, 9, 12]]], lime: [48, P5, 8, [[0, 7, 14, 16], [-3, 7, 12, 16], [5, 9, 12, 16], [-5, 7, 11, 14]]], granite: [45, M5, 7, [[0, 7, 12, 15], [-4, 8, 12, 15], [-2, 5, 10, 14], [-5, 7, 11, 14]]], upper: [47, LY, 8, [[0, 7, 14, 18], [2, 6, 14, 18], [-3, 9, 13, 16], [0, 6, 11, 16]]], lower: [43, M5, 6, [[0, 7, 10, 15], [-4, 8, 12, 15], [1, 8, 13, 17], [-5, 7, 11, 14]]], outer: [41, M5, 6, [[0, 7, 14, 15], [3, 10, 14, 19], [-2, 10, 14, 17], [-4, 8, 12, 15]]], inner: [38, P5, 9, [[0, 12, 19, 26], [-3, 12, 16, 21], [5, 12, 17, 21], [0, 14, 19, 24]]] };
export class Audio {
  constructor(set) { this.set = set; this.ctx = null; this.place = PLACES.home; this.boss = 0; this.last = {}; this.bar = 0; this.next = 0; this.hits = 0; }
  // Phones only allow sound from a tap, and may freeze it after a trip to the background, so check on every tap.
  wake() {
    if (!this.set.sound && !this.set.music) return; const c = this.ctx; if (c?.state === 'running') return;
    if (c && c.state !== 'closed') { c.resume().catch(() => {}); clearTimeout(this.re); this.re = setTimeout(() => { if (this.ctx === c && c.state !== 'running') { c.close().catch(() => {}); this.ctx = null; } }, 600); return; }
    try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch {}
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; const x = new AC({ latencyHint: 'interactive' }); this.build(x); this.next = x.currentTime + .1; clearInterval(this.tm); this.tm = setInterval(() => this.music(), 200); x.resume().catch(() => {});
  }
  build(x) {
    this.ctx = x; this.last = {}; const comp = x.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; const top = x.createDynamicsCompressor(); top.threshold.value = -7; top.knee.value = 0; top.ratio.value = 20; top.attack.value = .001; top.release.value = .08; const out = x.createGain(); out.gain.value = .75; comp.connect(top); top.connect(out); out.connect(x.destination);
    this.fx = x.createGain(); this.fx.connect(comp); this.lp = x.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 5200; this.mu = x.createGain(); this.mu.connect(this.lp); this.lp.connect(comp); const n = this.noise = x.createBuffer(1, x.sampleRate * .5, x.sampleRate), q = n.getChannelData(0); for (let i = 0; i < q.length; i++) q[i] = Math.random() * 2 - 1;
    const len = x.sampleRate * 2.6 | 0, ir = x.createBuffer(2, len, x.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lo = 0; for (let i = 0; i < len; i++) { lo += (Math.random() * 2 - 1 - lo) * (.42 - .36 * i / len); d[i] = lo * (1 - i / len) ** 2.6; } } const room = this.room = x.createConvolver(); room.buffer = ir; const wet = x.createGain(); wet.gain.value = .6; room.connect(wet); wet.connect(comp); this.levels();
  }
  levels() { if (!this.ctx) return; const t = this.ctx.currentTime; this.fx.gain.setTargetAtTime(this.set.sound ? 1 : 0, t, .03); this.mu.gain.setTargetAtTime(this.set.music ? .62 : 0, t, .1); }
  sleep() { this.ctx?.suspend().catch(() => {}); }
  slow(on) { if (!this.ctx || this.on === on) return; this.on = on; this.lp.frequency.setTargetAtTime(on ? 700 : 5200, this.ctx.currentTime, .12); }
  go(id, boss) { this.place = PLACES[id] || PLACES.home; this.boss = boss; }
  osc(f, t, len, vol, type = 'sine', to = 0, out = this.fx, att = .004) { const x = this.ctx, o = x.createOscillator(), g = x.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0004, t + Math.max(att * 1.5, len)); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .05); return g; }
  hiss(t, len, vol, f, type = 'bandpass', to = 0, out = this.fx, Q = 1) { const x = this.ctx, s = x.createBufferSource(), q = x.createBiquadFilter(), g = x.createGain(); s.buffer = this.noise; s.loop = len > .45; q.type = type; q.Q.value = Q; q.frequency.setValueAtTime(f, t); if (to) q.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0004, t + len); s.connect(q); q.connect(g); g.connect(out); s.start(t, Math.random() * .2); s.stop(t + len + .03); return g; }
  // struck wood: a sine with its fourth harmonic gone at once, and a knock
  wood(m, t, vol, len = .5, out = this.fx) { const f = N(m), g = this.osc(f, t, len, vol, 'sine', 0, out, .002); g.connect(this.room); this.osc(f * 3.98, t, len * .16, vol * .34, 'sine', 0, out, .001); this.hiss(t, .014, vol * .5, 1800 + f, 'bandpass', 0, out, 1.4); }
  // struck glass, for good news
  glass(m, t, vol, len = 1.6) { const f = N(m); for (const [h, v, l] of [[1, 1, 1], [2.76, .28, .5], [5.4, .1, .25]]) this.osc(f * h, t, len * l, vol * v, 'sine', 0, this.fx, .002).connect(this.room); }
  thud(t, vol, f = 90, len = .22) { this.osc(f, t, len, vol, 'sine', f * .4); }
  deg(i) { const [r, s] = this.place, n = s.length; return r + 12 + s[(i % n + n) % n] + 12 * Math.floor(i / n); }
  play(k, a = 0) {
    const x = this.ctx; if (!x || x.state !== 'running' || !this.set.sound) return; const t = x.currentTime, L = this.last, gap = k === 'hit' ? .034 : k === 'smash' ? .04 : .03; if (t - (L[k] ?? -9) < gap) return; L[k] = t; const n = i => this.deg(i);
    switch (k) {
      case 'fire': this.hits = 0; this.thud(t, .3, 150, .14); this.hiss(t, .09, .2, 900, 'bandpass', 300); break;
      case 'shot': this.hiss(t, .035, .1, 2200, 'bandpass', 900, this.fx, 2); this.osc(330, t, .04, .07, 'triangle', 160); break;
      case 'hit': { const i = Math.min(20, Math.floor(a / 2.2)) - (a > 44 ? a % 4 : 0); this.wood(n(i), t, .15, .34); break; }
      case 'wall': this.hiss(t, .012, .09, 3200, 'bandpass', 0, this.fx, 3); break;
      case 'smash': this.thud(t, .3 + Math.min(.16, a * .012), 120 - Math.min(40, a * 3), .2); this.hiss(t, .13, .22, 1500, 'lowpass', 300); this.wood(n(Math.min(16, 3 + a)), t + .015, .15, .6); break;
      case 'fall': this.thud(t, .34, 74, .3); this.hiss(t, .22, .16, 700, 'lowpass', 120); this.wood(n(Math.min(18, 4 + a)), t + .02, .13, .7); break;
      case 'crack': this.hiss(t, .05, .3, 2600, 'highpass'); this.osc(520, t, .06, .1, 'square', 200); break;
      case 'clang': this.osc(1870, t, .16, .07, 'triangle', 1850); this.osc(2790, t, .1, .04, 'sine'); this.hiss(t, .02, .14, 5000, 'bandpass', 0, this.fx, 3); break;
      case 'crit': this.glass(n(12 + a % 4), t, .09, .5); this.thud(t, .24, 190, .09); break;
      case 'burst': this.thud(t, .5, 86, .36); this.hiss(t, .3, .34, 900, 'lowpass', 90); break;
      case 'arc': this.hiss(t, .09, .13, 5200, 'bandpass', 2400, this.fx, 2); this.wood(n(13), t, .07, .2); break;
      case 'thump': this.thud(t, .62, 64, .34); this.hiss(t, .16, .26, 420, 'lowpass', 90); break;
      case 'lodge': this.wood(n(7), t, .1, .1); this.hiss(t, .02, .16, 3600, 'bandpass', 0, this.fx, 3); break;
      case 'recall': this.hiss(t, .2, .16, 900, 'bandpass', 3800, this.fx, 2); this.osc(260, t, .16, .08, 'triangle', 620); break;
      case 'veer': this.hiss(t, .16, .22, 700, 'bandpass', 2600, this.fx, 1.5); this.thud(t, .3, 130, .12); break;
      case 'light': this.osc(N(this.place[0] + 24), t, .5, .06, 'sine', 0, this.fx, .08); this.hiss(t, .3, .08, 2400, 'bandpass', 5200, this.fx, 2); break;
      case 'burn': if (a % 3) break; this.hiss(t, .05, .055, 4200, 'bandpass', 2600, this.fx, 2); this.wood(n(Math.min(18, a / 9 | 0)), t, .045, .22); break;
      case 'dark': this.osc(N(this.place[0] + 24), t, .22, .06, 'sine', N(this.place[0] + 12)); break;
      case 'back': this.wood(n(2), t, .1, .2); break;
      case 'home': this.osc(620, t, .035, .05, 'sine', 900); break;
      case 'ore': this.glass(n(10), t, .1, .9); this.glass(n(12), t + .06, .09, .9); break;
      case 'ball': [5, 7, 10].forEach((i, j) => this.wood(n(i), t + j * .055, .16, .5)); break;
      case 'geode': [6, 8, 10, 13, 15].forEach((i, j) => this.glass(n(i), t + j * .05, .1, 1.6)); break;
      case 'level': [0, 2, 4, 7].forEach((i, j) => this.wood(n(i + 3), t + j * .07, .2, .8)); this.glass(n(12), t + .28, .11, 1.8); break;
      case 'pick': this.wood(n(5), t, .2, .6); this.wood(n(8), t + .08, .2, .8); this.thud(t, .2, 120, .1); break;
      case 'fuse': this.thud(t, .45, 70, .5); [0, 2, 4, 5, 7, 9, 12].forEach((i, j) => this.glass(n(i + 2), t + .1 + j * .06, .11, 2.2)); break;
      case 'rise': this.hiss(t, .24, .12, 260, 'lowpass', 520); this.thud(t, .13, 58, .22); break;
      case 'quake': this.thud(t, .6, 46, .7); this.hiss(t, .5, .3, 180, 'lowpass', 60); break;
      case 'erupt': this.hiss(t, .5, .5, 500, 'bandpass', 2400); this.thud(t, .5, 60, .5); break;
      case 'ouch': this.osc(196, t, .4, .2, 'sawtooth', 62); this.thud(t, .6, 70, .5); this.hiss(t, .2, .3, 1200, 'lowpass', 200); break;
      case 'mend': this.glass(n(5), t, .1); this.glass(n(9), t + .12, .1); break;
      case 'boss': this.osc(N(this.place[0] - 12), t, 2.4, .4, 'triangle', 0, this.fx, .3); this.osc(N(this.place[0] - 11), t + .1, 2.2, .16, 'triangle', 0, this.fx, .4); this.thud(t, .5, 55, .8); break;
      case 'bosshit': this.thud(t, .22, 210, .09); this.wood(n(Math.min(18, a / 2 | 0)) - 12, t, .15, .3); break;
      case 'bossdown': this.thud(t, .8, 60, 1.2); this.hiss(t, .9, .5, 900, 'lowpass', 60); [0, 4, 7, 9, 12, 14].forEach((i, j) => this.glass(n(i), t + .3 + j * .1, .13, 2.6)); break;
      case 'dead': this.osc(N(this.place[0] + 12), t, .1, .3, 'triangle', 900); this.hiss(t, .06, .4, 3000, 'highpass'); [7, 5, 3, 0].forEach((i, j) => this.wood(n(i) - 12, t + .35 + j * .24, .22, 1.8)); break;
      case 'dive': this.hiss(t, .8, .2, 300, 'lowpass', 1600); this.osc(70, t, .8, .3, 'sine', 40, this.fx, .2); this.wood(n(0), t, .2, 1); this.wood(n(4), t + .12, .18, 1); break;
      case 'win': [0, 2, 4, 5, 7, 9, 10, 12, 15].forEach((i, j) => this.glass(n(i), t + j * .16, .15, 3.4)); this.osc(N(this.place[0] - 12), t, 4, .3, 'sine', 0, this.fx, .5); break;
      case 'aim': this.osc(740, t, .02, .035, 'sine', 700); break;
      case 'ui': this.wood(n(5), t, .09, .16); break;
      case 'buy': this.thud(t, .3, 130, .12); this.wood(n(4), t, .18, .5); this.glass(n(11), t + .07, .1, 1.2); break;
      case 'no': this.osc(140, t, .1, .16, 'triangle', 105); break;
    }
  }
  music() { const x = this.ctx; if (!x || x.state !== 'running' || !this.set.music) return; if (this.next < x.currentTime) this.next = x.currentTime + .05; while (this.next < x.currentTime + .6) this.phrase(this.next); }
  // one chord: a bed that swells and goes, and a few notes dropped into it. Also used to render the music when checking it.
  phrase(t) {
    const [root, , len0, ch] = this.place, len = this.boss ? len0 * .55 : len0, C = ch[this.bar % 4], out = this.mu; this.pad(N(root + C[0] - 12), t, len * 1.25, .17, 'triangle'); C.slice(1).forEach((s, i) => this.pad(N(root + s), t + i * .12, len * 1.2, .05, i % 2 ? 'triangle' : 'sawtooth'));
    const steps = this.boss ? 8 : 6, seed = this.bar * 7 + 3; for (let i = 0; i < steps; i++) { const q = (seed * (i + 3) * 2654435761 >>> 0) / 4294967296; if (q < (this.boss ? .9 : .62)) { const m = root + C[1 + (i + (this.bar >> 2)) % 3] + (q < .2 ? 24 : 12); this.wood(m, t + (i + (q - .3) * .05) * len / steps, .055 + q * .035, 1.5, out); } if (this.boss) { this.osc(62, t + i * len / steps, .2, .26, 'sine', 38, out); if (i % 2) this.hiss(t + i * len / steps, .04, .04, 5200, 'highpass', 0, out); } }
    this.bar++; this.next = t + len;
  }
  pad(f, t, len, vol, type) { const x = this.ctx, g = x.createGain(), q = x.createBiquadFilter(); q.type = 'lowpass'; q.frequency.setValueAtTime(f * 1.5, t); q.frequency.linearRampToValueAtTime(f * 3, t + len * .45); q.frequency.linearRampToValueAtTime(f * 1.4, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + len * .35); g.gain.linearRampToValueAtTime(0, t + len); q.connect(g); g.connect(this.mu); for (const d of [-6, 5]) { const o = x.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = d; o.connect(q); o.start(t); o.stop(t + len + .1); } }
}
