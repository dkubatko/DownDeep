// Sign in with Telegram, and one save per player.
//
// Two ways in, one account (the Telegram user id):
//   in a browser    OpenID Connect at oauth.telegram.org: /auth/telegram -> Telegram -> /auth/callback, then a session cookie
//   as a Mini App   Telegram hands the page signed launch data; POST /api/tg checks it and returns a session token
//
// Files, all under DATA:  players/<telegram id>.json   sessions.json
//
// env: PUBLIC_URL      https address players use, no slash at the end
//      TG_CLIENT_ID, TG_CLIENT_SECRET   from @BotFather, the bot's Login Widget
//      BOT_TOKEN       for the Mini App
// Without them the game runs as before and never mentions signing in.
import { createHash, createHmac, createPublicKey, randomBytes, timingSafeEqual, verify } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const DAY = 86400e3;
const SESSION_LIFE = 180 * DAY;
const LAUNCH_LIFE = DAY;             // how old a Mini App's launch data may be
const LOGIN_LIFE = 10 * 60e3;        // how long someone may take on Telegram's page
const MAX_SAVE = 400 * 1024;
const TOP = 100;                     // how many the leaderboard shows
const EDGE = 1e6 * 9.4607e15;        // nothing is deeper than the edge of the galaxy, in metres

const sha = s => createHash('sha256').update(s).digest('hex');
const token = () => randomBytes(32).toString('base64url');
const same = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const cookies = req => Object.fromEntries((req.headers.cookie || '').split(/;\s*/).filter(Boolean).map(c => [c.slice(0, c.indexOf('=')), c.slice(c.indexOf('=') + 1)]));

export function makeAccounts({ data, share, reach, env = process.env, now = Date.now, get = fetch }) {
  const { TG_CLIENT_ID: CLIENT = '', TG_CLIENT_SECRET: SECRET = '', BOT_TOKEN = '' } = env;
  const PUBLIC = (env.PUBLIC_URL || '').replace(/\/+$/, '');
  const ISSUER = env.TG_ISSUER || 'https://oauth.telegram.org';
  const secure = PUBLIC.startsWith('https:') ? '; Secure' : '';
  const web = !!(PUBLIC && CLIENT && SECRET), mini = !!BOT_TOKEN;

  // ---------------------------------------------------------- files
  const PLAYERS = join(data, 'players'), SESSIONS = join(data, 'sessions.json');
  if (web || mini) mkdirSync(PLAYERS, { recursive: true, mode: 0o700 });
  const write = (file, value) => { writeFileSync(file + '.new', JSON.stringify(value), { mode: 0o600 }); renameSync(file + '.new', file); };
  const read = file => existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
  const playerFile = id => { if (!/^\d{1,20}$/.test(id)) throw new Error('bad player id'); return join(PLAYERS, id + '.json'); };
  const player = id => read(playerFile(id)) || { id, name: '', rev: 0, save: null };

  // ---------------------------------------------------------- the leaderboard: everyone who has signed in and been down, deepest first
  // Read from the files once, then kept up to date as they are written. bestAt: since when that has been their deepest, so of two who are level the one there first is above
  const depth = save => { const d = Number(save?.best); return d > 0 ? Math.min(d, EDGE) : 0; };
  let board = null;
  const entry = p => ({ id: p.id, name: p.name || 'Player', best: depth(p.save), at: p.bestAt || p.at || '' });
  function standings() {
    if (!board) { board = new Map(); for (const f of readdirSync(PLAYERS)) if (/^\d+\.json$/.test(f)) try { const p = read(join(PLAYERS, f)); board.set(p.id, entry(p)); } catch (e) { console.error('leaderboard:', f, e.message); } }
    return [...board.values()].filter(q => q.best > 0).sort((a, b) => b.best - a.best || (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
  }
  const keep = p => { write(playerFile(p.id), p); board?.set(p.id, entry(p)); };
  // nobody's Telegram id leaves the server: only the name, the depth, and which one is you
  function top(id) {
    const l = standings(); let n = 0; const rows = l.map((q, i) => ({ n: n = i && l[i - 1].best === q.best ? n : i + 1, name: q.name, best: q.best, ...(q.id === id ? { you: true } : {}) }));
    return { rows: rows.slice(0, TOP), you: rows.find(q => q.you) || null };
  }

  // ---------------------------------------------------------- sessions: only a hash of each token is kept
  const sessions = new Map(Object.entries((web || mini) && read(SESSIONS) || {}));
  const keepSessions = () => { for (const [k, s] of sessions) if (now() - s.at > SESSION_LIFE) sessions.delete(k); write(SESSIONS, Object.fromEntries(sessions)); };
  function open(user) {
    const p = player(user.id);
    if (p.name !== user.name || !p.rev) keep({ ...p, name: user.name });
    const t = token();
    sessions.set(sha(t), { id: user.id, at: now() });
    keepSessions();
    return t;
  }
  function who(req) {
    const t = /^Bearer (.+)$/.exec(req.headers.authorization || '')?.[1] || cookies(req).dd_session;
    const s = t && sessions.get(sha(t));
    return s && now() - s.at < SESSION_LIFE ? { id: s.id, key: sha(t) } : null;
  }

  // ---------------------------------------------------------- in a browser
  const pending = new Map();         // state -> what we need when Telegram sends them back
  function begin(res) {
    for (const [k, p] of pending) if (now() - p.at > LOGIN_LIFE) pending.delete(k);
    if (pending.size > 5000) return res.writeHead(503).end();
    const state = token(), verifier = token(), nonce = token();
    pending.set(state, { verifier, nonce, at: now() });
    const q = new URLSearchParams({ client_id: CLIENT, redirect_uri: PUBLIC + '/auth/callback', response_type: 'code', scope: 'openid profile', state, nonce, code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256' });
    res.writeHead(302, { Location: `${ISSUER}/auth?${q}`, 'Set-Cookie': `dd_state=${state}; Path=/auth; Max-Age=600; HttpOnly; SameSite=Lax${secure}`, 'Cache-Control': 'no-store' }).end();
  }

  let keys = { at: 0, list: [] };
  async function keyFor(kid) {
    const find = () => keys.list.find(k => k.kid === kid);
    if (!find() || now() - keys.at > DAY) {
      const r = await get(`${ISSUER}/.well-known/jwks.json`, { signal: AbortSignal.timeout(8000) });
      if (!r.ok) throw new Error('keys: ' + r.status);
      keys = { at: now(), list: (await r.json()).keys || [] };
    }
    if (!find()) throw new Error('unknown key');
    return createPublicKey({ key: find(), format: 'jwk' });
  }
  async function readIdToken(jwt, nonce) {
    const [h, b, s] = jwt.split('.'), part = x => JSON.parse(Buffer.from(x, 'base64url'));
    const head = part(h), claims = part(b);
    if (head.alg !== 'RS256') throw new Error('algorithm ' + head.alg);
    if (!verify('RSA-SHA256', Buffer.from(`${h}.${b}`), await keyFor(head.kid), Buffer.from(s, 'base64url'))) throw new Error('signature');
    if (claims.iss !== ISSUER) throw new Error('issuer');
    if (![].concat(claims.aud).map(String).includes(String(CLIENT))) throw new Error('audience');
    if (!(claims.exp * 1000 > now())) throw new Error('expired');
    if (claims.nonce !== undefined && claims.nonce !== nonce) throw new Error('nonce');
    if (!/^\d+$/.test(String(claims.id ?? ''))) throw new Error('no user id');
    return { id: String(claims.id), name: String(claims.name || claims.preferred_username || 'Player').slice(0, 64) };
  }
  async function finish(req, res, url) {
    const back = (hash, extra = []) => res.writeHead(302, { Location: '/' + hash, 'Set-Cookie': [`dd_state=; Path=/auth; Max-Age=0; HttpOnly; SameSite=Lax${secure}`, ...extra], 'Cache-Control': 'no-store' }).end();
    const state = url.searchParams.get('state') || '', code = url.searchParams.get('code'), p = pending.get(state);
    pending.delete(state);
    // the state has to be ours, fresh, and started in this same browser
    if (!code || !p || now() - p.at > LOGIN_LIFE || !same(cookies(req).dd_state || '', state)) return back('#signin=no');
    try {
      const r = await get(`${ISSUER}/token`, {
        method: 'POST', signal: AbortSignal.timeout(8000),
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', Authorization: 'Basic ' + Buffer.from(`${CLIENT}:${SECRET}`).toString('base64') },
        body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: PUBLIC + '/auth/callback', client_id: CLIENT, code_verifier: p.verifier }),
      });
      if (!r.ok) throw new Error('token: ' + r.status);
      const user = await readIdToken((await r.json()).id_token, p.nonce);
      back('#signin=yes', [`dd_session=${open(user)}; Path=/; Max-Age=${SESSION_LIFE / 1000}; HttpOnly; SameSite=Lax${secure}`]);
    } catch (e) { console.error('sign-in:', e.message); back('#signin=no'); }
  }

  // ---------------------------------------------------------- as a Mini App
  function readLaunch(initData) {
    const q = new URLSearchParams(initData), hash = q.get('hash') || '';
    q.delete('hash');
    const text = [...q].map(([k, v]) => `${k}=${v}`).sort().join('\n');
    const secret = createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest();
    if (!same(createHmac('sha256', secret).update(text).digest('hex'), hash)) return null;
    if (!(now() - q.get('auth_date') * 1000 < LAUNCH_LIFE)) return null;
    const u = JSON.parse(q.get('user') || 'null');
    return u?.id ? { id: String(u.id), name: [u.first_name, u.last_name].filter(Boolean).join(' ').slice(0, 64) || 'Player' } : null;
  }

  // ---------------------------------------------------------- requests
  const body = req => new Promise((ok, no) => {
    const parts = []; let n = 0;
    req.on('error', no);
    req.on('data', d => { n += d.length; if (n > MAX_SAVE) { no(Object.assign(new Error('too big'), { status: 413 })); req.resume(); } else parts.push(d); });
    req.on('end', () => { try { ok(JSON.parse(Buffer.concat(parts))); } catch { no(Object.assign(new Error('not JSON'), { status: 400 })); } });
  });
  const json = (res, status, o, headers = {}) => res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers }).end(JSON.stringify(o));
  // news: whether they asked the bot to tell them about new layers, and since when. Not part of the save: it is the server's to know, and erasing progress leaves it be. Left out where there is no bot to tell them
  const seen = p => ({ user: { id: p.id, name: p.name }, rev: p.rev, by: p.by || null, save: p.save, ...(reach ? { news: !!p.news } : {}) });

  // true when the request was one of ours
  return async function accounts(req, res, url) {
    const at = `${req.method} ${url.pathname}`;
    if (at === 'GET /api/me') { const s = who(req); json(res, 200, { signin: web, ...(s ? seen(player(s.id)) : { user: null }) }); return true; }
    if (web && at === 'GET /auth/telegram') { begin(res); return true; }
    if (web && at === 'GET /auth/callback') { await finish(req, res, url); return true; }
    if (at === 'GET /api/top') { const s = who(req); if (s) json(res, 200, top(s.id)); else json(res, 401, { error: 'signed out' }); return true; }
    if (!['POST /api/tg', 'PUT /api/save', 'POST /api/signout', 'POST /api/share', 'POST /api/news'].includes(at)) return false;
    try {
      if (at === 'POST /api/tg') {
        let user = null;
        if (mini) try { user = readLaunch(String((await body(req)).initData || '')); } catch (e) { if (e.status) throw e; }
        if (!user) { json(res, 401, { error: 'launch data' }); return true; }
        const t = open(user);
        json(res, 200, { token: t, ...seen(player(user.id)) });
        return true;
      }
      const s = who(req);
      if (!s) { json(res, 401, { error: 'signed out' }); return true; }
      if (at === 'POST /api/signout') { sessions.delete(s.key); keepSessions(); json(res, 200, {}, { 'Set-Cookie': `dd_session=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${secure}` }); return true; }
      if (at === 'POST /api/share') { const m = await share?.(s.id, await body(req)); json(res, m ? 200 : 503, m || { error: 'no bot' }); return true; }
      if (at === 'POST /api/news') { if (!reach) { json(res, 503, { error: 'no bot' }); return true; } const on = (await body(req))?.on === true, { news, ...p } = player(s.id); keep(on ? { ...p, news: news || new Date(now()).toISOString() } : p); json(res, 200, { news: on, link: on ? await reach(s.id) : null }); return true; }
      // a save replaces the one it was built on. If another device got there first, the caller gets that one back and decides
      const o = await body(req), p = player(s.id);
      if (o?.save?.v !== 2 || !Number.isInteger(o.base)) { json(res, 400, { error: 'not a save' }); return true; }
      if (o.base !== p.rev || (o.id !== undefined && o.id !== s.id)) { json(res, 409, seen(p)); return true; }
      const time = new Date(now()).toISOString();
      keep({ ...p, rev: p.rev + 1, at: time, bestAt: depth(o.save) === depth(p.save) ? p.bestAt || p.at || time : time, by: typeof o.by === 'string' && /^[\w-]{16,40}$/.test(o.by) ? o.by : null, save: o.save });
      json(res, 200, { rev: p.rev + 1 });
    } catch (e) { if (!e.status) console.error('accounts:', e.message); if (!res.headersSent) json(res, e.status || 500, { error: e.status ? e.message : 'server' }); }
    return true;
  };
}
