// Static file server + multiplayer rooms over WebSocket.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { randomInt, randomUUID } from 'node:crypto';
import { WebSocketServer } from 'ws';
import { Room } from '../shared/room.js';
import { cleanCode } from '../shared/catalog.js';
import { MODES, cleanMode } from '../shared/modes.js';
import { LOBBY_CAP, TICK } from '../shared/config.js';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..', 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.bin': 'application/octet-stream', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const zipped = new Map();

export function createServer() {
  const server = http.createServer(async (req, res) => {
    try {
      let path = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (path.endsWith('/')) path += 'index.html';
      if (path === '/healthz') { res.end('ok'); return; }
      const file = normalize(join(ROOT, path)); if (!file.startsWith(ROOT + sep)) throw 0;
      const s = await stat(file); if (!s.isFile()) throw 0;
      const key = file + s.mtimeMs, etag = `"${s.size}-${s.mtimeMs}"`;
      const head = { 'content-type': MIME[extname(file)] || 'application/octet-stream', etag, 'cache-control': 'no-cache', 'permissions-policy': 'xr-spatial-tracking=(self), microphone=(self)' };
      if (req.headers['if-none-match'] === etag) { res.writeHead(304, head); res.end(); return; }
      let body = await readFile(file);
      if (/gzip/.test(req.headers['accept-encoding'] || '') && !/\.(woff2|mp3)$/.test(file)) { if (!zipped.has(key)) zipped.set(key, gzipSync(body)); body = zipped.get(key); head['content-encoding'] = 'gzip'; }
      res.writeHead(200, head); res.end(body);
    } catch { res.writeHead(404, { 'content-type': 'text/plain' }); res.end('Not found'); }
  });

  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 64 * 1024 });
  const rooms = new Map(), socks = new Map();
  const send = (id, m) => { const s = socks.get(id); if (s?.readyState === 1 && s.bufferedAmount < 1e6) s.send(JSON.stringify(m)); };
  const TAG = Object.fromEntries(MODES.map((m) => [m.id, m.tag])), OPEN = new RegExp(`^(${MODES.map((m) => m.tag).join('|')})\\d{3}$`);   // public rooms of each game mode
  const publicRoom = (mode) => { for (const r of rooms.values()) if (r.open && r.mode === mode && r.size < LOBBY_CAP) return r.code; let c; do c = TAG[mode] + randomInt(100, 1000); while (rooms.has(c)); return c; };
  const leave = (ws) => { if (!ws.room) return; ws.room.remove(ws.id); if (!ws.room.size) rooms.delete(ws.room.code); ws.room = null; };

  wss.on('connection', (ws) => {
    ws.id = randomUUID().slice(0, 8); ws.live = true; ws.budget = 200; socks.set(ws.id, ws);
    ws.on('pong', () => { ws.live = true; });
    ws.on('message', (raw) => {
      if (--ws.budget < 0) return;   // simple flood guard, refilled every second
      let m; try { m = JSON.parse(raw); } catch { return; }
      if (!m || typeof m !== 'object') return;
      if (m.t === 'enter') {
        const mode = cleanMode(m.mode), typed = cleanCode(m.code), code = typed || publicRoom(mode); const cur = rooms.get(code);
        if (cur && cur !== ws.room && cur.size >= LOBBY_CAP) { send(ws.id, { t: 'full', code }); return; }
        if (cur && cur === ws.room) return;
        leave(ws); if (!rooms.has(code)) { const r = new Room(code, send, mode); r.open = !typed || OPEN.test(code); rooms.set(code, r); } ws.room = rooms.get(code); ws.room.add(ws.id, m);
      } else ws.room?.message(ws.id, m);
    });
    ws.on('close', () => { leave(ws); socks.delete(ws.id); });
    ws.on('error', () => {});
  });
  let last = performance.now();
  const t1 = setInterval(() => { const n = performance.now(), dt = Math.min(0.25, (n - last) / 1000); last = n; for (const r of rooms.values()) { try { r.tick(dt); } catch (e) { console.error('room', r.code, e); } } }, TICK * 1000);
  const t2 = setInterval(() => { for (const s of socks.values()) s.budget = 200; }, 1000);
  const t3 = setInterval(() => { for (const s of socks.values()) { if (!s.live) { s.terminate(); continue; } s.live = false; s.ping(); } }, 20000);
  server.on('close', () => [t1, t2, t3].forEach(clearInterval));
  server.rooms = rooms; server.wss = wss;
  return server;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = process.env.PORT || 8080;
  createServer().listen(port, () => console.log(`Ritual Hide n' Seek running at http://localhost:${port}`));
}
