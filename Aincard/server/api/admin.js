import { handle } from './_handler.js';
export default async function handler(req, res) {
  // support /api/admin?action=... and /api/admin/...
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const action = url.searchParams.get('action') || url.pathname.replace(/^\/api\/admin\/?/, '').replace(/^\//, '');
  req.query = { ...(req.query || {}), action };
  return handle(req, res, '/api/admin');
}
