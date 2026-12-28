// Telling someone how a run went: one picture of it, and one sentence. The picture is ready before the button is pressed,
// because a phone only opens its share sheet straight from a tap.
//
// Inside Telegram   the picture goes to the server, which hands it to the bot, and Telegram asks which chat it is for.
//                   Without the bot, or in an old Telegram, it is the sentence and the link.
// In a browser      the phone's own share sheet, with the picture if it takes one. Without a share sheet the sentence is copied.
import { GUNS, CENTRE, metres, say } from './data.js';
import { font, type, mix, alpha, light } from './pen.js';
import { icon } from './icons.js';
import { tint } from './demos.js';
import { rig } from './rigs.js';
import { acct, ask } from './account.js';

const W = 1080, H = 1350, INK = '#fbf3e2', SITE = () => location.origin + '/';
// whoever gets this may not have been past the Centre: what is there, and how far it goes, stays a secret
export const words = (run, d) => run.out ? 'I went past the centre of the Earth in Down Deep, all the way to the end.' : d > CENTRE ? 'I went past the centre of the Earth in Down Deep.' : run.won && d <= CENTRE ? 'I reached the centre of the Earth in Down Deep.' : `I got ${say(d)} down in Down Deep.`;

const drawn = (svg, col) => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = 'data:image/svg+xml,' + encodeURIComponent(svg.replace('<svg', `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" style="color:${col}"`)); });

// Z: the layer it ended in. Q: the layers on that side. a: how far through them it got, 0..1
export async function card(run, { d, Z, Q, a }) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), far = d > CENTRE, on = Z.light ? '#2c2536' : INK;
  const kit = [...Object.keys(run.acts || {}), ...run.alloys, ...Object.keys(run.abil)].map(id => [icon(id), mix(tint(id), '#14131a', .72), light(tint(id), .2), !!run.acts?.[id]]);
  const [art] = await Promise.all([Promise.all(kit.map(k => drawn(k[0], k[2]))), document.fonts?.load(font(60, 700))]);
  // the layer's own air, with its lamp behind the gun
  const G = c.createLinearGradient(0, 0, 0, H); G.addColorStop(0, Z.sky[0]); G.addColorStop(1, Z.sky[1]); c.fillStyle = G; c.fillRect(0, 0, W, H);
  // the way, cut open: every layer, lit as far as the run got. Outwards it is climbed from below
  const x = 806, w = 170, top = 96, len = H - 192, n = Q.length, gap = 8, at = k => far ? top + len * (1 - k) : top + len * k, y = at(a);
  const L = c.createRadialGradient(x + w / 2, y, 10, x + w / 2, y, 620); L.addColorStop(0, alpha(Z.glow, Z.light ? .5 : .3)); L.addColorStop(1, alpha(Z.glow, 0)); c.fillStyle = L; c.fillRect(0, 0, W, H);
  const band = (i, col) => { const y0 = Math.min(at(i / n), at((i + 1) / n)); c.fillStyle = col; c.beginPath(); c.roundRect(x, y0 + gap / 2, w, len / n - gap, 14); c.fill(); };
  Q.forEach((q, i) => band(i, Z.light ? 'rgba(44,37,54,.2)' : 'rgba(8,6,12,.42)'));
  c.save(); c.beginPath(); if (far) c.rect(x, y, w, H); else c.rect(x, 0, w, y); c.clip(); Q.forEach((q, i) => band(i, q.light ? '#f6ecd6' : q.rock)); c.restore();
  // the gun, on its line, where the light ends
  c.save(); const g = Math.min(H - 130, Math.max(130, y)); c.strokeStyle = 'rgba(20,16,28,.75)'; c.lineWidth = 5; c.beginPath(); c.moveTo(x + w / 2, far ? H : 0); c.lineTo(x + w / 2, g); c.stroke(); c.translate(x + w / 2, g); if (far) c.scale(1, -1); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 40; c.scale(4.4, 4.4); rig(c, run.gun); c.restore();
  // the words, over what they are about
  const X = 84, fit = (s, size, wd, max) => { while (size > 20) { c.font = font(size, 700, wd); if (c.measureText(s).width <= max) break; size -= 2; } return size; }, put = (s, y, size, o = {}) => { c.globalAlpha = o.a ?? 1; type(c, s, X, y, size, on, o.w || 600, o.wd || 'n'); c.globalAlpha = 1; };
  put('Down Deep', 142, 46, { w: 700, wd: 'e' });
  const kick = far ? 'Past the centre of the Earth' : run.won ? 'To the centre of the Earth' : 'Down as far as', [v, u] = far ? ['???', run.out ? 'to the very end' : ''] : metres(d), big = fit(v, 230, 'e', 640), Y = 500;
  put(kick, Y - big * .8 - 34, 44, { a: .8 }); put(v, Y, big, { w: 750, wd: 'e' }); put(u, Y + 92, 74, { wd: 'e' }); if (Z.name && !far) put(Z.name, Y + 166, 44, { a: .8 });
  // what it was done with
  const T = 92, P = 14, per = 6, rows = Math.min(3, Math.ceil(kit.length / per)), y0 = H - 178 - rows * (T + P);
  put(GUNS[run.gun].name, y0 - 34, 52, { w: 700 });
  kit.slice(0, per * 3).forEach((k, i) => { const tx = X + i % per * (T + P), ty = y0 + Math.floor(i / per) * (T + P); c.fillStyle = k[1]; c.beginPath(); c.roundRect(tx, ty, T, T, k[3] ? T / 2 : 20); c.fill(); if (art[i]) c.drawImage(art[i], tx + 19, ty + 19, T - 38, T - 38); });
  put(location.host, H - 96, 38, { a: .8 });
  return cv;
}

// the picture as a file. For Telegram it is made small, however much this phone's own encoder likes to spend
const jpeg = (cv, q) => new Promise(ok => cv.toBlob(ok, 'image/jpeg', q));
async function file(cv) { if (!acct.tg) return jpeg(cv, .9); const s = document.createElement('canvas'), c = s.getContext('2d'); s.width = 864; s.height = 1080; c.imageSmoothingQuality = 'high'; c.drawImage(cv, 0, 0, 864, 1080); let b; for (const q of [.86, .78, .7, .6, .5, .4]) { b = await jpeg(s, q); if (b && b.size < 64e3) break; } return b; }

// what the button does, once the picture is there
export function sharing(run, o) {
  const text = words(run, o.d); let blob = null; const ready = card(run, o).then(file).then(b => blob = b).catch(() => null);
  const plain = link => acct.tg.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`);
  return async say => {
    if (acct.tg) {
      let link = SITE();
      try {
        await ready; if (!blob || !acct.tg.isVersionAtLeast('8.0')) throw 0;
        const image = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(blob); });
        const r = await ask('api/share', { method: 'POST', body: { image, text }, signal: AbortSignal.timeout(12e3) }); if (!r.ok) throw 0; const m = await r.json(); link = m.link || link; if (!m.id) throw 0;
        const bad = e => { acct.tg.offEvent('shareMessageFailed', bad); if (e?.error !== 'USER_DECLINED') plain(link); }; acct.tg.onEvent('shareMessageFailed', bad); acct.tg.shareMessage(m.id, () => acct.tg.offEvent('shareMessageFailed', bad));
      } catch { plain(link); }
      return;
    }
    const pic = blob && new File([blob], 'down-deep.jpg', { type: 'image/jpeg' }), all = `${text} ${SITE()}`;
    try { if (pic && navigator.canShare?.({ files: [pic] })) return void await navigator.share({ files: [pic], text: all }); if (navigator.share) return void await navigator.share({ text, url: SITE() }); } catch (e) { if (e?.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(all); say('Copied. Paste it to a friend.'); } catch { say('Your browser cannot share this.'); }
  };
}
