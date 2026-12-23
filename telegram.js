// The bot's one line of conversation: /start is answered with a button that opens the game.
//
// Telegram posts messages to PUBLIC_URL/api/telegram, and the answer goes back in the reply to that same request. The address is registered
// once, when the server starts. A secret made from the bot token comes with every post, so nobody else can speak for Telegram.
//
// env: BOT_TOKEN and an https PUBLIC_URL. Without both, none of this exists.
import { createHmac, timingSafeEqual } from 'node:crypto';

const MAX = 64 * 1024, TEXT = 'How close can you get to the centre of the Earth?\n\nDown Deep plays right here in Telegram, and your progress stays with your account.';

export function makeBot({ env = process.env, get = fetch, log = console } = {}) {
  const TOKEN = env.BOT_TOKEN || '', PUBLIC = (env.PUBLIC_URL || '').replace(/\/+$/, ''), API = env.TG_API || 'https://api.telegram.org';
  const on = !!TOKEN && PUBLIC.startsWith('https://'), ADDRESS = PUBLIC + '/api/telegram', secret = createHmac('sha256', TOKEN || 'none').update('down-deep webhook').digest('hex');
  const call = async (method, body = {}) => { const r = await get(`${API}/bot${TOKEN}/${method}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(10e3) }), o = await r.json(); if (!o.ok) throw new Error(`${method}: ${o.description}`); return o.result; };

  // what to say to an update, or null. An in-chat play button only exists in private chats
  function answer(u) {
    const m = u?.message; if (m?.chat?.type !== 'private' || !/^\/start(@\w+)?(\s|$)/.test(m.text || '')) return null;
    return { method: 'sendMessage', chat_id: m.chat.id, text: TEXT, reply_markup: { inline_keyboard: [[{ text: 'Play Down Deep', web_app: { url: PUBLIC + '/' } }]] } };
  }
  // true if the request was for the bot
  async function hook(req, res) {
    if (!on || req.method !== 'POST' || req.url.split('?')[0] !== '/api/telegram') return false;
    const s = Buffer.from(String(req.headers['x-telegram-bot-api-secret-token'] || '')); if (s.length !== secret.length || !timingSafeEqual(s, Buffer.from(secret))) { res.writeHead(403).end(); return true; }
    let u = null; try { const l = []; let n = 0; for await (const d of req) { if ((n += d.length) > MAX) throw 0; l.push(d); } u = JSON.parse(Buffer.concat(l)); } catch {}
    const a = answer(u); res.writeHead(200, a ? { 'Content-Type': 'application/json' } : {}).end(a ? JSON.stringify(a) : undefined); return true;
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
  return { on, hook, register };
}
