// The bot. /start is answered with a button that opens the game, and a player's picture of a run becomes a message they can send to any chat.
//
// Telegram posts messages to PUBLIC_URL/api/telegram, and the answer goes back in the reply to that same request. The address is registered
// once, when the server starts. A secret made from the bot token comes with every post, so nobody else can speak for Telegram.
//
// env: BOT_TOKEN and an https PUBLIC_URL. Without both, none of this exists.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const PICTURE = 300 * 1024, KEEP = 60 * 60e3, MANY = 60;     // a shared picture: how large, how long, and how many at once
const MAX = 64 * 1024, TEXT = '⛏️ Play Down Deep';

export function makeBot({ env = process.env, get = fetch, log = console } = {}) {
  const TOKEN = env.BOT_TOKEN || '', PUBLIC = (env.PUBLIC_URL || '').replace(/\/+$/, ''), API = env.TG_API || 'https://api.telegram.org';
  const on = !!TOKEN && PUBLIC.startsWith('https://'), ADDRESS = PUBLIC + '/api/telegram', secret = createHmac('sha256', TOKEN || 'none').update('down-deep webhook').digest('hex');
  const call = async (method, body = {}) => { const r = await get(`${API}/bot${TOKEN}/${method}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(10e3) }), o = await r.json(); if (!o.ok) throw new Error(`${method}: ${o.description}`); return o.result; };

  // A picture can only be handed to Telegram inside a message. So it goes to the player's own chat with the bot, without a sound, and is taken back at once:
  // what is left is its name at Telegram. Fails if the player never opened that chat
  const upload = async (user, jpeg) => {
    const f = new FormData(); f.set('chat_id', user); f.set('disable_notification', 'true'); f.set('photo', new Blob([jpeg], { type: 'image/jpeg' }), 'down-deep.jpg');
    const o = await (await get(`${API}/bot${TOKEN}/sendPhoto`, { method: 'POST', body: f, signal: AbortSignal.timeout(6e3) })).json(); if (!o.ok) throw new Error('sendPhoto: ' + o.description);
    const gone = () => call('deleteMessage', { chat_id: user, message_id: o.result.message_id }); gone().catch(gone).catch(e => log.error('share:', String(e?.message || e).replaceAll(TOKEN, '…')));
    return o.result.photo.at(-1).file_id;
  };

  // what to say to an update, or null. An in-chat play button only exists in private chats
  function answer(u) {
    const m = u?.message; if (m?.chat?.type !== 'private' || !/^\/start(@\w+)?(\s|$)/.test(m.text || '')) return null;
    return { method: 'sendMessage', chat_id: m.chat.id, text: TEXT, reply_markup: { inline_keyboard: [[{ text: 'Play', web_app: { url: PUBLIC + '/' } }]] } };
  }
  // true if the request was for the bot
  async function hook(req, res) {
    if (!on || req.method !== 'POST' || req.url.split('?')[0] !== '/api/telegram') return false;
    const s = Buffer.from(String(req.headers['x-telegram-bot-api-secret-token'] || '')); if (s.length !== secret.length || !timingSafeEqual(s, Buffer.from(secret))) { res.writeHead(403).end(); return true; }
    let u = null; try { const l = []; let n = 0; for await (const d of req) { if ((n += d.length) > MAX) throw 0; l.push(d); } u = JSON.parse(Buffer.concat(l)); } catch {}
    const a = answer(u); res.writeHead(200, a ? { 'Content-Type': 'application/json' } : {}).end(a ? JSON.stringify(a) : undefined); return true;
  }
  // A picture of a run, as a message the player picks a chat for (Telegram.WebApp.shareMessage). If it can't be uploaded, Telegram fetches it from here: it is
  // kept for an hour, in memory, under a name nobody can guess. One a player: the next takes its place. A fetch has been seen to stop after 89 KB, so it is small
  const shots = new Map(); let me = null;
  async function share(user, { image, text } = {}) {
    if (!on) return null; const jpeg = Buffer.from(String(image || ''), 'base64'), said = String(text || '').replace(/\s+/g, ' ').slice(0, 200);
    if (jpeg.length > PICTURE || jpeg.length < 4 || jpeg.readUIntBE(0, 3) !== 0xffd8ff || !said) throw Object.assign(new Error('not a picture'), { status: 400 });
    let link = PUBLIC + '/';
    try {
      me ||= await call('getMe'); link = `https://t.me/${me.username}${me.has_main_web_app ? '?startapp' : ''}`;
      const name = randomBytes(18).toString('base64url'), file = await upload(user, jpeg).catch(e => { log.error('share:', String(e?.message || e).replaceAll(TOKEN, '…')); return null; }); let photo = { photo_file_id: file };
      if (!file) { const url = `${PUBLIC}/shared/${name}.jpg`; for (const [k, q] of shots) if (q.user === user || Date.now() > q.until || shots.size >= MANY) shots.delete(k); shots.set(name, { user, jpeg, until: Date.now() + KEEP }); photo = { photo_url: url, thumbnail_url: url, photo_width: 864, photo_height: 1080 }; }
      const m = await call('savePreparedInlineMessage', { user_id: +user, result: { type: 'photo', id: name.slice(0, 16), ...photo, caption: said, reply_markup: { inline_keyboard: [[{ text: 'Play', url: link }]] } }, allow_user_chats: true, allow_group_chats: true, allow_channel_chats: true });
      return { id: m.id, link };
    } catch (e) { log.error('share:', String(e?.message || e).replaceAll(TOKEN, '…')); return { id: null, link }; }
  }
  // Can the bot write to this player? Asking shows "typing" for a moment and leaves nothing behind. Null: yes, or no telling just now. Else the link that opens the chat, where they have to press Start
  async function reach(user) {
    if (!on) return null; try { await call('sendChatAction', { chat_id: user, action: 'typing' }); return null; } catch (e) { if (!/forbidden|chat not found/i.test(e?.message)) { log.error('news:', String(e?.message || e).replaceAll(TOKEN, '…')); return null; } }
    try { me ||= await call('getMe'); return `https://t.me/${me.username}?start=news`; } catch { return null; }
  }
  // true if the request was for a shared picture
  function picture(req, res) {
    const name = /^\/shared\/([\w-]+)\.jpg$/.exec(req.url.split('?')[0])?.[1], q = name && shots.get(name); if (!q || Date.now() > q.until || !['GET', 'HEAD'].includes(req.method)) return false;
    res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Content-Length': q.jpeg.length, 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff' }).end(req.method === 'HEAD' ? undefined : q.jpeg); return true;
  }
  // tell Telegram where to post, if it doesn't know yet. What was sent before the bot could answer is let go
  async function register(tries = 5, wait = 5e3) {
    if (!on) return false;
    for (let i = 0; i < tries; i++) {
      try { if ((await call('getWebhookInfo')).url === ADDRESS) return true; await call('setWebhook', { url: ADDRESS, secret_token: secret, allowed_updates: ['message'], drop_pending_updates: true }); log.log('telegram: the bot answers /start'); return true; }
      catch (e) { log.error('telegram:', String(e?.message || e).replaceAll(TOKEN, '…')); if (i < tries - 1) await new Promise(f => setTimeout(f, wait * (i + 1)).unref?.()); }
    }
    return false;
  }
  return { on, hook, register, share, picture, reach };
}
