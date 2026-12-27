// All sound is made here: stone, iron and earth over a slow, low room. Hits in a turn climb the layer's scale, but stay under 700 Hz.
// Weight on a phone speaker is not bass, it is 150 to 600 Hz with a dull edge, so everything heavy has a body there. Nothing rings above 2 kHz.
const N = m => 440 * 2 ** ((m - 69) / 12), P5 = [0, 2, 4, 7, 9], M5 = [0, 3, 5, 7, 10], LY = [0, 2, 4, 6, 9], PH = [0, 1, 5, 7, 8];
// root, scale, seconds per chord, and four chords as steps above the root
const PLACES = { home: [50, P5, 9, [[0, 7, 14, 16], [-5, 7, 11, 16], [-3, 4, 12, 16], [-7, 5, 12, 14]]], soil: [50, P5, 7, [[0, 7, 12, 16], [-5, 7, 11, 14], [-3, 4, 9, 12], [-7, 5, 9, 12]]], lime: [48, P5, 8, [[0, 7, 14, 16], [-3, 7, 12, 16], [5, 9, 12, 16], [-5, 7, 11, 14]]], granite: [45, M5, 7, [[0, 7, 12, 15], [-4, 8, 12, 15], [-2, 5, 10, 14], [-5, 7, 11, 14]]], upper: [47, LY, 8, [[0, 7, 14, 18], [2, 6, 14, 18], [-3, 9, 13, 16], [0, 6, 11, 16]]], lower: [43, M5, 6, [[0, 7, 10, 15], [-4, 8, 12, 15], [1, 8, 13, 17], [-5, 7, 11, 14]]], outer: [41, M5, 6, [[0, 7, 14, 15], [3, 10, 14, 19], [-2, 10, 14, 17], [-4, 8, 12, 15]]], inner: [38, P5, 9, [[0, 12, 19, 26], [-3, 12, 16, 21], [5, 12, 17, 21], [0, 14, 19, 24]]],
  // outside: wider and slower, with more air between the notes
  disc: [40, LY, 9, [[0, 14, 18, 23], [2, 14, 18, 21], [-3, 12, 16, 23], [0, 11, 18, 26]]], arms: [45, P5, 10, [[0, 11, 16, 19], [-4, 12, 15, 19], [3, 10, 15, 22], [-2, 10, 14, 19]]], halo: [36, M5, 11, [[0, 7, 19, 26], [-2, 10, 17, 24], [1, 13, 17, 20], [0, 12, 15, 22]]] };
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
  // struck wood: a sine with its fourth harmonic gone at once, and a knock. For the music
  wood(m, t, vol, len = .5, out = this.fx) { const f = N(m), g = this.osc(f, t, len, vol, 'sine', 0, out, .002); g.connect(this.room); this.osc(f * 3.98, t, len * .12, vol * .2, 'sine', 0, out, .001); this.hiss(t, .014, vol * .4, 700 + f, 'bandpass', 0, out, 1.4); }
  // steel on stone: a dull knock with a short, dark note inside it
  stone(m, t, vol, len = .16) { const f = N(m); this.osc(f, t, len, vol * .8, 'triangle', f * .94, this.fx, .002).connect(this.room); this.osc(f * .5, t, len * .7, vol * .45, 'sine', f * .4, this.fx, .002); this.osc(f * 2.42, t, .05, vol * .3, 'sine', 0, this.fx, .001); this.hiss(t, .04, vol * 2.6, 620 + f * .6, 'bandpass', 300, this.fx, .8); }
  // a bar of iron: partials that do not belong together
  iron(f, t, vol, len = .3) { for (const [h, v, l] of [[1, 1, 1], [2.32, .5, .6], [3.87, .22, .35]]) this.osc(f * h, t, len * l, vol * v, 'triangle', f * h * .99, this.fx, .001).connect(this.room); this.hiss(t, .02, vol * 1.6, 1500, 'bandpass', 700, this.fx, 1.2); }
  // the pit bell, for good news
  bell(m, t, vol, len = 1.6) { const f = N(m); for (const [h, v, l] of [[.5, .55, 1], [1, 1, .8], [1.2, .3, .5], [2, .26, .4], [2.74, .1, .2]]) this.osc(f * h, t, len * l, vol * v, 'sine', 0, this.fx, .003).connect(this.room); this.hiss(t, .025, vol * .8, 900, 'bandpass', 500, this.fx, 1); }
  // bits coming down after a break
  rubble(t, len, vol, n = 4) { for (let i = 0; i < n; i++) this.hiss(t + len * (i + Math.random() * .7) / n, .035 + Math.random() * .04, vol * (1 - i / n * .7), 260 + Math.random() * 520, 'bandpass', 180, this.fx, 1.6); }
  thud(t, vol, f = 90, len = .22) { this.osc(f, t, len, vol, 'sine', f * .4); this.osc(f * 3.1, t, len * .55, vol * .42, 'triangle', f * 1.3, this.fx, .002); this.hiss(t, Math.min(.12, len * .4), vol * .5, 640, 'bandpass', 240, this.fx, .7); }
  deg(i) { const [r, s] = this.place, n = s.length; return r + s[(i % n + n) % n] + 12 * Math.floor(i / n); }
  play(k, a = 0) {
    const x = this.ctx; if (!x || x.state !== 'running' || !this.set.sound) return; const t = x.currentTime, L = this.last, gap = k === 'hit' ? .034 : k === 'smash' ? .04 : .03; if (t - (L[k] ?? -9) < gap) return; L[k] = t; const n = i => this.deg(i);
    switch (k) {
      case 'fire': this.hits = 0; this.thud(t, .42, 118, .16); this.hiss(t, .1, .26, 520, 'lowpass', 160); break;
      case 'shot': this.hiss(t, .035, .15, 760, 'bandpass', 300, this.fx, 1.2); this.osc(240, t, .05, .13, 'triangle', 130); break;
      case 'hit': this.stone(n(3 + Math.min(8, Math.floor(a / 5))), t, .28, .15); break;
      case 'wall': this.hiss(t, .02, .13, 640, 'bandpass', 320, this.fx, 1.6); break;
      case 'smash': this.thud(t, .42 + Math.min(.14, a * .012), 104 - Math.min(30, a * 2), .24); this.hiss(t, .12, .46, 1000, 'lowpass', 240); this.rubble(t + .05, .24, .24); this.stone(n(2 + Math.min(8, a >> 1)), t + .01, .25, .22); break;
      case 'fall': this.thud(t, .5, 70, .34); this.hiss(t, .3, .4, 760, 'lowpass', 110); this.rubble(t + .07, .34, .28, 5); break;
      case 'crack': this.hiss(t, .045, .42, 1300, 'bandpass', 420, this.fx, .8); this.thud(t, .28, 170, .07); this.rubble(t + .04, .12, .12, 2); break;
      case 'clang': this.iron(292, t, .075, .2); this.thud(t, .16, 130, .06); break;
      case 'crit': this.iron(220, t, .13, .32); this.thud(t, .42, 130, .15); break;
      case 'burst': this.thud(t, .62, 78, .42); this.hiss(t, .36, .46, 700, 'lowpass', 70); this.rubble(t + .1, .3, .14); break;
      case 'boom': this.thud(t, .95, 58, .7); this.hiss(t, .5, .7, 1100, 'lowpass', 60); this.rubble(t + .1, .6, .26, 7); break;
      case 'fizz': this.hiss(t, .46, .2, 1500, 'bandpass', 2300, this.fx, 1.3); this.hiss(t, .03, .2, 900, 'bandpass', 0, this.fx, 1.4); break;
      case 'bore': this.osc(70, t, .55, .26, 'sawtooth', 128, this.fx, .05); this.hiss(t, .55, .42, 420, 'bandpass', 900, this.fx, 1); this.thud(t, .5, 80, .2); this.rubble(t + .1, .45, .2, 6); break;
      case 'bolt': this.hiss(t, .05, .6, 2600, 'bandpass', 900, this.fx, .7); this.hiss(t + .02, .3, .4, 900, 'lowpass', 90); this.thud(t, .7, 72, .4); this.osc(150, t, .16, .14, 'sawtooth', 60); break;
      case 'arc': this.hiss(t, .11, .22, 1900, 'bandpass', 500, this.fx, 1.2); this.osc(180, t, .1, .1, 'sawtooth', 90); break;
      case 'thump': this.thud(t, .72, 62, .38); this.hiss(t, .18, .34, 420, 'lowpass', 80); this.rubble(t + .06, .16, .12, 3); break;
      case 'lodge': this.hiss(t, .03, .3, 1100, 'bandpass', 420, this.fx, 1.4); this.osc(176, t, .07, .2, 'triangle', 118); break;
      case 'recall': this.hiss(t, .18, .2, 380, 'bandpass', 1300, this.fx, 1.4); this.osc(170, t, .16, .16, 'triangle', 320); break;
      case 'veer': this.hiss(t, .18, .32, 380, 'bandpass', 1200, this.fx, 1.2); this.thud(t, .36, 110, .14); break;
      case 'light': this.osc(N(this.place[0] + 12), t, .6, .08, 'triangle', 0, this.fx, .1); this.osc(N(this.place[0]) * 1.006, t, .6, .06, 'sawtooth', 0, this.fx, .12); this.hiss(t, .35, .12, 700, 'bandpass', 1500, this.fx, 1.4); break;
      case 'burn': if (a % 3) break; this.hiss(t, .07, .13, 1500, 'bandpass', 600, this.fx, 1.1); this.osc(N(n(3 + Math.min(7, a / 18 | 0))), t, .08, .06, 'triangle'); break;
      case 'dark': this.osc(N(this.place[0] + 12), t, .28, .1, 'triangle', N(this.place[0])); this.hiss(t, .2, .1, 700, 'lowpass', 160); break;
      case 'back': this.iron(220, t, .13, .18); break;
      case 'home': this.osc(230, t, .05, .1, 'triangle', 170); this.hiss(t, .02, .12, 600, 'bandpass', 0, this.fx, 1.5); break;
      case 'ore': this.iron(N(n(7)), t, .07, .35); this.bell(n(7), t + .05, .1, .7); break;
      case 'gun': this.iron(196, t, .13, .4); this.iron(262, t + .12, .1, .5); break;
      case 'geode': this.hiss(t, .06, .4, 1300, 'bandpass', 500, this.fx, .8); [4, 6, 8].forEach((i, j) => this.bell(n(i), t + .04 + j * .09, .12, 1.4)); break;
      case 'level': this.thud(t, .4, 92, .26); [3, 5, 7].forEach((i, j) => this.bell(n(i), t + j * .1, .15, 1.3)); break;
      case 'pick': this.thud(t, .42, 104, .18); this.iron(147, t + .02, .12, .3); this.stone(n(5), t + .09, .2, .3); break;
      case 'fuse': this.thud(t, .6, 62, .6); this.iron(110, t, .2, .8); [0, 2, 4, 7].forEach((i, j) => this.bell(n(i), t + .14 + j * .1, .14, 2)); break;
      case 'rise': this.hiss(t, .3, .2, 170, 'lowpass', 340); this.thud(t, .2, 54, .26); this.rubble(t + .05, .2, .05, 3); break;
      case 'quake': this.thud(t, .7, 44, .8); this.hiss(t, .6, .42, 260, 'lowpass', 60); this.rubble(t + .1, .5, .14, 6); break;
      case 'erupt': this.hiss(t, .55, .55, 260, 'bandpass', 1100, this.fx, .8); this.thud(t, .6, 58, .6); break;
      case 'geyser': this.hiss(t, .7, .5, 420, 'bandpass', 1500, this.fx, .7); this.hiss(t, .5, .3, 220, 'lowpass', 600); this.thud(t, .5, 66, .5); break;
      case 'frost': this.hiss(t, .05, .34, 1900, 'bandpass', 900, this.fx, 1.6); [9, 11].forEach((i, j) => this.osc(N(n(i)), t + j * .03, .12, .06, 'triangle', 0, this.fx, .001)); this.rubble(t + .03, .1, .14, 3); break;
      case 'warp': this.osc(190, t, .1, .1, 'triangle', 380); this.hiss(t, .07, .1, 500, 'bandpass', 1100, this.fx, 1.6); break;
      case 'pulse': this.thud(t, .5, 84, .26); this.osc(330, t, .26, .12, 'sawtooth', 82); this.hiss(t, .16, .24, 1200, 'bandpass', 300, this.fx, 1); break;
      case 'undo': this.hiss(t, .16, .34, 240, 'bandpass', 1500, this.fx, 1.2); this.thud(t + .1, .5, 58, .3); break;
      case 'pit': this.osc(240, t, .7, .16, 'triangle', 46); this.hiss(t, .6, .4, 1100, 'lowpass', 70); this.thud(t + .5, .7, 48, .5); break;
      case 'still': this.osc(196, t, .8, .14, 'sine', 92); this.iron(131, t + .04, .08, .6); break;
      case 'gold': this.bell(n(9), t, .1, .5); this.thud(t + .02, .3, 140, .1); break;
      case 'sizzle': this.hiss(t, .32, .26, 1500, 'bandpass', 600, this.fx, .9); this.thud(t, .22, 90, .16); break;
      case 'ouch': this.osc(110, t, .42, .22, 'sawtooth', 44); this.thud(t, .7, 66, .5); this.hiss(t, .22, .4, 800, 'lowpass', 140); this.iron(123, t, .1, .4); break;
      case 'wind': this.osc(52, t + .1, .5, .3, 'sawtooth', 210, this.fx, .4); this.thud(t + .5, 1, 46, 1.3); this.hiss(t + .5, .9, .6, 1500, 'lowpass', 90); this.rubble(t + .56, .7, .26, 8); this.iron(165, t + 1.15, .14, .6); this.bell(n(4), t + 1.2, .16, 1.6); break;
      case 'mend': this.iron(165, t, .1, .3); this.bell(n(4), t + .1, .15, 1.1); break;
      case 'boss': this.osc(N(this.place[0] - 12), t, 2.4, .4, 'triangle', 0, this.fx, .3); this.osc(N(this.place[0] - 11), t + .1, 2.2, .16, 'sawtooth', 0, this.fx, .4); this.thud(t, .7, 50, .9); this.hiss(t, 1.4, .24, 160, 'lowpass', 60); break;
      case 'bosshit': this.thud(t, .34, 150, .11); this.stone(n(1 + Math.min(7, a / 5 | 0)), t, .2, .18); break;
      case 'bossdown': this.thud(t, .9, 54, 1.3); this.hiss(t, 1.1, .6, 700, 'lowpass', 50); this.rubble(t + .15, 1.1, .3, 9); [0, 4, 7].forEach((i, j) => this.bell(n(i), t + .55 + j * .22, .18, 2.6)); break;
      case 'dead': this.iron(98, t, .2, .7); this.thud(t, .7, 60, .6); this.hiss(t, .5, .34, 500, 'lowpass', 70); [4, 2, 0].forEach((i, j) => this.bell(n(i), t + .4 + j * .3, .14, 1.8)); break;
      case 'dive': this.hiss(t, .9, .28, 160, 'lowpass', 700); this.osc(70, t, .9, .34, 'triangle', 38, this.fx, .2); this.iron(110, t, .13, .6); break;
      // down it: everything falls in pitch, holds its breath, and opens
      case 'hole': this.osc(N(62), t, 1.5, .2, 'triangle', N(20), this.fx, .2); this.osc(N(62.3), t, 1.5, .14, 'sawtooth', N(19), this.fx, .3); this.hiss(t, 1.5, .4, 1800, 'lowpass', 60, this.fx, .8); this.thud(t + 1.4, .9, 34, 1); [0, 7, 14, 19].forEach((i, j) => this.bell(52 + i, t + 2.15 + j * .11, .1, 3)); break;
      case 'win': this.thud(t, .7, 55, 1); [0, 2, 4, 5, 7, 9].forEach((i, j) => this.bell(n(i), t + j * .22, .17, 3.4)); this.osc(N(this.place[0] - 12), t, 4, .3, 'triangle', 0, this.fx, .5); break;
      case 'aim': this.hiss(t, .014, .3, 700, 'bandpass', 0, this.fx, 2); break;
      case 'ui': this.osc(250, t, .055, .2, 'triangle', 165); this.hiss(t, .02, .22, 560, 'bandpass', 0, this.fx, 1.3); break;
      case 'buy': this.thud(t, .42, 112, .16); this.iron(196, t + .01, .13, .34); this.bell(n(5), t + .1, .12, 1); break;
      case 'no': this.osc(104, t, .13, .22, 'triangle', 78); this.hiss(t, .03, .12, 320, 'lowpass', 0); break;
    }
  }
  music() { const x = this.ctx; if (!x || x.state !== 'running' || !this.set.music) return; if (this.next < x.currentTime) this.next = x.currentTime + .05; while (this.next < x.currentTime + .6) this.phrase(this.next); }
  // one chord: a bed that swells and goes, and a few notes dropped into it. Also used to render the music when checking it.
  phrase(t) {
    const [root, , len0, ch] = this.place, len = this.boss ? len0 * .55 : len0, C = ch[this.bar % 4], out = this.mu; this.pad(N(root + C[0] - 12), t, len * 1.25, .17, 'triangle'); C.slice(1).forEach((s, i) => this.pad(N(root + s), t + i * .12, len * 1.2, .05, i % 2 ? 'triangle' : 'sawtooth'));
    const steps = this.boss ? 8 : 6, seed = this.bar * 7 + 3; for (let i = 0; i < steps; i++) { const q = (seed * (i + 3) * 2654435761 >>> 0) / 4294967296; if (q < (this.boss ? .9 : .62)) { const m = root + C[1 + (i + (this.bar >> 2)) % 3] + (q < .2 ? 12 : 0); this.wood(m, t + (i + (q - .3) * .05) * len / steps, .07 + q * .04, 1.7, out); } if (this.boss) { this.osc(62, t + i * len / steps, .2, .26, 'sine', 38, out); if (i % 2) this.hiss(t + i * len / steps, .06, .09, 420, 'bandpass', 0, out); } }
    this.bar++; this.next = t + len;
  }
  pad(f, t, len, vol, type) { const x = this.ctx, g = x.createGain(), q = x.createBiquadFilter(); q.type = 'lowpass'; q.frequency.setValueAtTime(f * 1.5, t); q.frequency.linearRampToValueAtTime(f * 3, t + len * .45); q.frequency.linearRampToValueAtTime(f * 1.4, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + len * .35); g.gain.linearRampToValueAtTime(0, t + len); q.connect(g); g.connect(this.mu); for (const d of [-6, 5]) { const o = x.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = d; o.connect(q); o.start(t); o.stop(t + len + .1); } }
}
