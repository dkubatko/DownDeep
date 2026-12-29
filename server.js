// Serves the game, and keeps a line for every run in LOGS/runs.jsonl (what was carried, how far, what it cost) for judging the balance.
// Signing in and players' saves are in accounts.js, with their own settings.
// env: PORT (8460), LOGS (./logs), DATA (LOGS, where accounts are kept), MOVED_TO=https://new.address  sends players there and carries their progress along
import http from 'node:http';
import { readFile, stat, readdir, mkdir, appendFile } from 'node:fs/promises';
import { join, extname, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { makeAccounts } from './accounts.js';
import { makeBot } from './telegram.js';

const HERE = fileURLToPath(new URL('.', import.meta.url)), ROOT = join(HERE, 'public'), PORT = +process.env.PORT || 8460;
const LOGS = process.env.LOGS || join(HERE, 'logs'), FILE = join(LOGS, 'runs.jsonl'), MOVED = /^https:\/\/[a-z0-9.-]+$/i.test(process.env.MOVED_TO || '') ? process.env.MOVED_TO : '';
const PUBLIC = /^https:\/\/[a-z0-9.-]+$/i.exec((process.env.PUBLIC_URL || '').replace(/\/+$/, ''))?.[0];
const bot = makeBot(), accounts = makeAccounts({ data: process.env.DATA || LOGS, share: bot.share, reach: bot.on && bot.reach });
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8' };

// One name for the whole set of files. The page asks for everything under /v/<name>/, so a phone can never mix old files with new
let seen = { at: 0, v: '' };
async function version() {
  if (Date.now() - seen.at < 1000) return seen.v; const h = createHash('sha1');
  for (const dir of ['', 'js', 'static']) for (const f of (await readdir(join(ROOT, dir))).sort()) { const s = await stat(join(ROOT, dir, f)); if (s.isFile()) h.update(`${dir}/${f}:${s.size}:${Math.floor(s.mtimeMs)};`); }
  return (seen = { at: Date.now(), v: h.digest('hex').slice(0, 10) }).v;
}
// the release: the newest numbered heading in CHANGELOG.md
const RELEASE = await readFile(join(HERE, 'CHANGELOG.md'), 'utf8').then(t => /^## (\d+\.\d+\.\d+)/m.exec(t)?.[1] || null, () => null);
const page = async v => (await readFile(join(ROOT, 'index.html'), 'utf8')).replace(/(href|src)="(style\.css|js\/|static\/archivo)/g, `$1="v/${v}/$2`).replace('</head>', PUBLIC ? `<meta property="og:image" content="${PUBLIC}/static/icon-512.png">\n</head>` : '$&').replace('<html lang="en">', MOVED ? `<html lang="en" data-moved="${MOVED}">` : '$&');

const note = (req, res) => {
  const parts = []; let n = 0; req.on('error', () => {});
  req.on('data', d => { n += d.length; if (n > 32768) { if (!res.headersSent) res.writeHead(413).end(); req.destroy(); } else parts.push(d); });
  req.on('end', async () => { try { const o = JSON.parse(Buffer.concat(parts)); if (!o || typeof o !== 'object' || Array.isArray(o)) throw 0; await mkdir(LOGS, { recursive: true }); if (await stat(FILE).then(s => s.size, () => 0) < 2e7) await appendFile(FILE, JSON.stringify(o) + '\n'); res.writeHead(204).end(); } catch (e) { if (e?.code) console.error('log:', e.message); if (!res.headersSent) res.writeHead(e?.code ? 500 : 400).end(); } });
};

const packed = new Map();                                      // gzipped once per file and version
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x'); let path = decodeURIComponent(url.pathname);
    if (await bot.hook(req, res) || bot.picture(req, res)) return;
    if (/^\/(api|auth)\//.test(path) && await accounts(req, res, url)) return;
    if (req.method === 'POST' && path === '/log') return note(req, res);
    if (req.method !== 'GET' && req.method !== 'HEAD') return void res.writeHead(405).end();
    const v = await version(), kept = path.match(/^\/v\/([^/]+)(\/.+)$/); if (kept) path = kept[2];
    if (path === '/api/health') return void res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify({ ok: true, version: RELEASE, files: v, commit: process.env.GIT_COMMIT || null }));
    if (path.endsWith('/')) path += 'index.html';
    const file = normalize(join(ROOT, path)); if (!file.startsWith(ROOT + sep)) return void res.writeHead(403).end();
    const s = await stat(file); if (!s.isFile()) throw 0;
    const html = path === '/index.html', ext = extname(file), tag = html ? `"${v}${MOVED ? 'm' : ''}"` : `"${s.size.toString(36)}-${Math.floor(s.mtimeMs).toString(36)}"`;
    const h = { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': kept && kept[1] === v ? 'public, max-age=31536000, immutable' : 'no-cache', ETag: tag, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };
    if (req.headers['if-none-match'] === tag) return void res.writeHead(304, h).end();
    let body = html ? Buffer.from(await page(v)) : await readFile(file);
    if (/js|css|html|svg/.test(ext) && /gzip/.test(req.headers['accept-encoding'] || '')) { const k = file + tag; if (!packed.has(k)) { if (packed.size > 99) packed.clear(); packed.set(k, gzipSync(body)); } body = packed.get(k); h['Content-Encoding'] = 'gzip'; h.Vary = 'Accept-Encoding'; }
    h['Content-Length'] = body.length; res.writeHead(200, h).end(req.method === 'HEAD' ? undefined : body);
  } catch { if (!res.headersSent) res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found'); }
});
server.listen(PORT, '0.0.0.0', () => { console.log('Down Deep on port ' + PORT); bot.register(); });
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { server.close(() => process.exit(0)); server.closeAllConnections?.(); });
