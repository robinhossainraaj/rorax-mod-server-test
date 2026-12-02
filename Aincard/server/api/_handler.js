// Shared adapter for Vercel serverless functions.
import { route } from '../lib/handlers.js';

export async function handle(req, res, pathname) {
  let body = req.body ?? {};
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }

  const result = route({
    method: req.method,
    pathname,
    query: req.query || {},
    body,
    headers: req.headers || {}
  });

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');

  if (req.method === 'OPTIONS') return res.status(204).end();

  if (result.binary) {
    for (const [k, v] of Object.entries(result.headers || {})) res.setHeader(k, v);
    return res.status(result.status).send(result.binary);
  }

  return res.status(result.status).json(result.json ?? {});
}
