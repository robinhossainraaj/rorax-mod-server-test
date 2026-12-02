// Local development server. Run: node server.js
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { route } from './lib/handlers.js';

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.join(process.cwd(), 'public');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.jar': 'application/octet-stream'
};

function readBody(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (c) => { raw += c; if (raw.length > 20 * 1024 * 1024) req.destroy(); });
    req.on('end', () => {
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); }
      catch { resolve({ _raw: raw }); }
    });
  });
}

function serveStatic(pathname, res) {
  let filePath = pathname === '/' || pathname === '/admin' ? '/index.html' : pathname;
  // prevent traversal
  const safe = path.normalize(filePath).replace(/^(\.\.[\/\\])+/, '');
  const full = path.join(PUBLIC_DIR, safe);
  if (!full.startsWith(PUBLIC_DIR)) return false;
  try {
    if (!fs.existsSync(full) || fs.statSync(full).isDirectory()) {
      // SPA fallback for admin routes
      if (pathname.startsWith('/admin')) {
        const index = path.join(PUBLIC_DIR, 'index.html');
        if (fs.existsSync(index)) {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(fs.readFileSync(index));
          return true;
        }
      }
      return false;
    }
    const ext = path.extname(full).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(fs.readFileSync(full));
    return true;
  } catch {
    return false;
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  // Try API routes first
  const isApi = pathname.startsWith('/api/') || ['/health','/login','/auth','/games','/config','/loader','/getLoader'].includes(pathname);
  if (isApi) {
    const body = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) ? await readBody(req) : {};
    const result = route({
      method: req.method,
      pathname,
      query: Object.fromEntries(url.searchParams),
      body,
      headers: req.headers
    });

    const headers = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type,Authorization',
      ...(result.headers || {})
    };

    if (result.binary) {
      res.writeHead(result.status, headers);
      return res.end(result.binary);
    }

    headers['Content-Type'] = 'application/json; charset=utf-8';
    res.writeHead(result.status, headers);
    return res.end(JSON.stringify(result.json ?? {}));
  }

  // Static files / SPA
  if (serveStatic(pathname, res)) return;

  res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify({ status: 'error', message: 'Not found' }));
});

server.listen(PORT, () => {
  console.log(`RORAX MODS server listening on http://localhost:${PORT}`);
  console.log(`Admin panel: http://localhost:${PORT}/`);
});
