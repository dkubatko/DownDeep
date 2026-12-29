// Who is playing, and keeping their progress the same on every device.
//
// Everything is saved on the device first (save.js); this carries it to the player's account when there is one.
// Nothing here can stop the game: with no connection, or no account, it simply plays from the device.
// A save is only ever swapped while no run is on screen.
import { save, device, slot, account, setAccount, guest, dropGuest, sync, setSync, replace, played, onStore } from './save.js';

const inTelegram = /(^#|&)tgWebAppData=/.test(location.hash);
export const acct = { signin: false, live: false, tg: null, news: null };      // news: is the bot to tell them about new layers. Null: it cannot
let token = null, app = null, waiting = false, choosing = false, busy = false, stale = false, timer = 0, changes = 0, last = 0;

export const ask = (path, { method = 'GET', body, ...o } = {}) => fetch(path, {
  method, credentials: 'same-origin', cache: 'no-store',
  headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: 'Bearer ' + token } : {}) },
  body: body && JSON.stringify(body), ...o,
});

export async function start(a) {
  app = a;
  onStore(() => { changes++; later(1200); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) push(true); else if (Date.now() - last > 15e3) check(); });
  addEventListener('online', () => check());
  const back = /^#signin=(\w+)/.exec(location.hash)?.[1];
  if (back) history.replaceState(null, '', location.pathname + location.search);
  if (back === 'no') app.ui.toast('Telegram sign-in did not go through. Please try again.');
  if (inTelegram) await miniApp(); else await check();
  if (back === 'yes' && account()) app.ui.toast('Signed in as ' + account().name);
}

// ---------------------------------------------------------- what the account holds, against what is here
// One request at a time: an answer that overtakes another would look like somebody else's save.
//   waiting  look at the account again as soon as there is a moment for it
//   stale    the account has moved on, so sending is pointless until it has been looked at
export async function check() {
  if (inTelegram && !token) return;
  if (busy || choosing || app.busy()) { waiting = true; return; }
  waiting = false; busy = true; let o = null;
  try { const r = await ask('api/me'); if (r.ok) o = await r.json(); } catch {}
  busy = false; if (o) await arrive(o); else { waiting = stale; push(); }
}
export const atHome = () => { if (waiting || (acct.live && Date.now() - last > 30e3)) check(); };

async function arrive(o) {
  last = Date.now();
  if (o.signin !== undefined) acct.signin = o.signin;
  if (!o.user) { acct.live = false; app.changed(); return; }
  if (choosing || app.busy()) { waiting = true; return; }
  setAccount(o.user); acct.live = true; stale = false; acct.news = o.news ?? null;
  let mine = sync();

  if (o.rev < mine.rev) mine = setSync({ rev: o.rev, dirty: true });                       // the server lost something: give it back
  if (o.rev > mine.rev) {
    // sent from here, but the game was closed before the answer came: what is here is the same or newer
    const own = mine.dirty && o.by === device;
    const keepLocal = own || mine.dirty && played(slot()) && played(o.save) && await choose('This device', slot(), 'Your account', o.save) === 0;
    if (keepLocal) mine = setSync({ rev: o.rev, dirty: true }); else { replace(o.save); mine = setSync({ rev: o.rev, dirty: false }); }
  }
  // what was played here before signing in. It stays put until it is dealt with, so closing the game on the question only means being asked again
  const visitor = guest();
  if (played(visitor)) {
    if (!played(slot()) || await choose('This device', visitor, 'Your account', slot()) === 0) { replace(visitor); setSync({ rev: mine.rev, dirty: true }); }
    dropGuest();
  }
  app.changed(); if (waiting) check(); else push();
}
const choose = async (an, a, bn, b) => { choosing = true; try { return await new Promise(done => app.ui.which([[an, a], [bn, b]], done)); } finally { choosing = false; } };

// ---------------------------------------------------------- sending
const later = ms => { clearTimeout(timer); timer = setTimeout(push, ms); };
async function push(leaving = false) {
  if (!acct.live || busy || stale || choosing || !sync().dirty) return;
  busy = true; const n = changes, who = account().id, base = sync().rev; let newer = null;
  try {
    const text = { id: who, by: device, base, save }, small = leaving === true && JSON.stringify(text).length < 6e4;
    const r = await ask('api/save', { method: 'PUT', body: text, keepalive: small });
    if (account()?.id !== who) return;
    if (r.ok) { setSync({ rev: (await r.json()).rev, dirty: changes !== n }); if (changes !== n) later(1200); }
    else if (r.status === 409) { stale = true; newer = await r.json(); }                    // played elsewhere meanwhile
    else if (r.status === 401) { acct.live = false; app.changed(); }
    else later(30e3);
  } catch { later(30e3); } finally { busy = false; }
  if (newer) await arrive(newer); else if (waiting && !app.busy()) check();
}

// the leaderboard, with what was just played already in it. out: only those who are signed in see it. Null: no connection
export async function top() {
  try { await push(); const r = await ask('api/top', { signal: AbortSignal.timeout(8000) }); return r.ok ? await r.json() : r.status === 401 ? { out: true } : null; } catch { return null; }
}

// the bot tells them when there are new layers, or no longer. In Telegram it asks first whether the bot may write.
// Returns what came of it: true, or 'no' if they said no to Telegram, or a link if they have to open the chat with the bot themselves, or null without a connection
export async function news(on) {
  const tg = acct.tg; if (on && tg?.initData && tg.isVersionAtLeast('6.9') && !tg.initDataUnsafe?.user?.allows_write_to_pm && !await new Promise(ok => tg.requestWriteAccess(ok))) return 'no';
  try { const r = await ask('api/news', { method: 'POST', body: { on }, signal: AbortSignal.timeout(12e3) }); if (!r.ok) return null; const o = await r.json(); acct.news = o.news; return o.link || true; } catch { return null; }
}

// ---------------------------------------------------------- in and out
export function signIn() { location.href = '/auth/telegram'; }
export async function signOut() {
  await push();
  try { await ask('api/signout', { method: 'POST' }); } catch { app.ui.toast('No connection. You are still signed in.'); return; }
  setAccount(null); location.reload();
}

// ---------------------------------------------------------- opened inside Telegram: it says who you are, and how much of the screen is yours
async function miniApp() {
  await new Promise(done => { const s = document.createElement('script'); s.src = 'https://telegram.org/js/telegram-web-app.js'; s.onload = s.onerror = done; document.head.append(s); });
  const tg = acct.tg = window.Telegram?.WebApp; if (!tg?.initData) return;
  const has = v => tg.isVersionAtLeast(v), root = document.documentElement.style;
  const fit = () => {
    const a = tg.safeAreaInset || {}, b = tg.contentSafeAreaInset || {};
    root.setProperty('--sat', (a.top || 0) + (b.top || 0) + 'px'); root.setProperty('--sab', (a.bottom || 0) + (b.bottom || 0) + 'px'); dispatchEvent(new Event('resize'));
  };
  tg.ready(); tg.expand();
  if (has('6.9')) tg.setHeaderColor('#1c2438');
  if (has('6.1')) tg.setBackgroundColor('#12161f');
  if (has('7.7')) tg.disableVerticalSwipes();                                             // aiming down must not close the game
  if (has('7.10')) tg.setBottomBarColor('#12161f');
  if (has('8.0')) { for (const e of ['safeAreaChanged', 'contentSafeAreaChanged', 'fullscreenChanged']) tg.onEvent(e, fit); if (/ios|android/.test(tg.platform)) tg.requestFullscreen(); }
  fit();
  try { const r = await ask('api/tg', { method: 'POST', body: { initData: tg.initData } }); if (r.ok) { const o = await r.json(); token = o.token; await arrive(o); } } catch {}
}
export const haptic = p => {
  const h = acct.tg?.HapticFeedback; if (!h || !acct.tg.isVersionAtLeast('6.1')) return false;
  h.impactOccurred(Array.isArray(p) ? 'heavy' : p > 12 ? 'medium' : 'light'); return true;
};
