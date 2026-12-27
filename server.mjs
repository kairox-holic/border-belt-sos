// Border-Belt SOS relay server. Zero dependencies (Node built-ins only).
// Serves the PWA and relays SOS alerts to the Rescue Command Dashboard.
// Usage:  node server.mjs            (localhost only)
//         HOST=0.0.0.0 node server.mjs  (also reachable from phones on the same Wi-Fi)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) > 0 ? Number(process.env.PORT) : 8080;
const HOST = process.env.HOST || '127.0.0.1';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

const alerts = new Map();
const clients = new Set();

function sendJson(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    'Content-Type': MIME['.json'],
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function broadcast(obj) {
  const line = 'data: ' + JSON.stringify(obj) + '\n\n';
  for (const client of clients) {
    try { client.write(line); } catch (e) { /* client is gone */ }
  }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (d) => {
      size += d.length;
      if (size > 4 * 1024 * 1024) { reject(new Error('too large')); req.destroy(); return; }
      chunks.push(d);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function serveStatic(req, res, pathname) {
  let rel;
  try { rel = decodeURIComponent(pathname); } catch (e) { res.writeHead(400); res.end('Bad request'); return; }
  if (rel === '/' || rel === '') rel = '/index.html';
  const file = path.normalize(path.join(ROOT, rel));
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) { res.writeHead(403); res.end('Forbidden'); return; }
  const base = path.basename(file);
  if (base.startsWith('.') || base.endsWith('.mjs') || rel.startsWith('/tools/') || rel.startsWith('/server')) {
    res.writeHead(404, { 'Content-Type': MIME['.txt'] }); res.end('Not found'); return;
  }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404, { 'Content-Type': MIME['.txt'] }); res.end('Not found'); return; }
    const ext = path.extname(file).toLowerCase();
    const noCache = ext === '.html' || base === 'sw.js' || ext === '.webmanifest';
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': st.size,
      'Cache-Control': noCache ? 'no-cache' : 'public, max-age=3600',
    });
    if (req.method === 'HEAD') { res.end(); return; }
    fs.createReadStream(file).pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
  const p = url.pathname;
  try {
    if (p === '/api/health') {
      return sendJson(res, 200, { ok: true, time: Date.now(), alerts: alerts.size });
    }

    if (p === '/api/sos' && req.method === 'POST') {
      const raw = await readBody(req);
      let a;
      try { a = JSON.parse(raw); } catch (e) { return sendJson(res, 400, { ok: false, error: 'bad json' }); }
      if (!a || typeof a.id !== 'string' || !a.id) return sendJson(res, 400, { ok: false, error: 'id required' });
      const prev = alerts.get(a.id) || {};
      const now = Date.now();
      const rec = Object.assign({}, prev, a, {
        receivedAt: prev.receivedAt || now,
        updatedAt: now,
      });
      if (rec.status === 'sending') rec.status = 'sent';
      if (rec.status === 'delivered' && !rec.ackTs) rec.ackTs = prev.ackTs || now;
      alerts.set(rec.id, rec);
      broadcast({ type: 'sos', alert: rec });
      return sendJson(res, 200, { ok: true, id: rec.id });
    }

    if (p === '/api/alerts' && req.method === 'GET') {
      return sendJson(res, 200, { alerts: Array.from(alerts.values()) });
    }

    if (p === '/api/ack' && req.method === 'POST') {
      const raw = await readBody(req);
      let b;
      try { b = JSON.parse(raw); } catch (e) { return sendJson(res, 400, { ok: false, error: 'bad json' }); }
      const rec = alerts.get(b && b.id);
      if (!rec) return sendJson(res, 404, { ok: false, error: 'not found' });
      if (rec.status !== 'delivered') {
        rec.status = 'delivered';
        rec.ackTs = Date.now();
        broadcast({ type: 'ack', id: rec.id, ackTs: rec.ackTs });
      }
      return sendJson(res, 200, { ok: true });
    }

    if (p === '/api/events' && req.method === 'GET') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-store',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no',
      });
      res.write('retry: 3000\n\n');
      res.write('data: ' + JSON.stringify({ type: 'hello', alerts: Array.from(alerts.values()) }) + '\n\n');
      clients.add(res);
      const ping = setInterval(() => { try { res.write(': ping\n\n'); } catch (e) {} }, 20000);
      req.on('close', () => { clearInterval(ping); clients.delete(res); });
      return undefined;
    }

    if (p.startsWith('/api/')) return sendJson(res, 404, { ok: false, error: 'unknown api' });

    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); res.end(); return undefined; }
    return serveStatic(req, res, p);
  } catch (err) {
    try { sendJson(res, 500, { ok: false, error: String((err && err.message) || err) }); } catch (e) {}
    return undefined;
  }
});

server.listen(PORT, HOST, () => {
  console.log('Border-Belt SOS relay is running.');
  console.log('  SOS app:   http://127.0.0.1:' + PORT + '/');
  console.log('  Dashboard: http://127.0.0.1:' + PORT + '/dashboard.html');
  if (HOST === '0.0.0.0' || HOST === '::') {
    const nets = os.networkInterfaces();
    for (const name of Object.keys(nets)) {
      for (const n of nets[name] || []) {
        if (n.family === 'IPv4' && !n.internal) {
          console.log('  On a phone (same Wi-Fi): http://' + n.address + ':' + PORT + '/');
        }
      }
    }
  } else {
    console.log('  Phone demo on same Wi-Fi: run  HOST=0.0.0.0 node server.mjs  and open the printed Wi-Fi address.');
  }
});
