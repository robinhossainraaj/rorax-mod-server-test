// Local development server. Run: node server.js  (or pnpm dev)
import http from 'node:http';
import { route } from './lib/handlers.js';

const PORT = Number(process.env.PORT || 3000);

function readBody(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (c) => { raw += c; });
    req.on('end', () => {
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); }
      catch { resolve({}); }
    });
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const body = ['POST', 'PUT', 'PATCH'].includes(req.method) ? await readBody(req) : {};

  const result = route({
    method: req.method,
    pathname: url.pathname,
    query: Object.fromEntries(url.searchParams),
    body,
    headers: req.headers
  });

  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    ...(result.headers || {})
  };

  if (result.binary) {
    res.writeHead(result.status, headers);
    return res.end(result.binary);
  }

  headers['Content-Type'] = 'application/json; charset=utf-8';
  res.writeHead(result.status, headers);
  res.end(JSON.stringify(result.json ?? {}));
});

server.listen(PORT, () => {
  console.log(`aincrad-server listening on http://localhost:${PORT}`);
});
