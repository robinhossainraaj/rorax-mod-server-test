import fs from 'node:fs';
import { readStore, payloadPath } from './store.js';

/**
 * Core API logic. Every handler takes a normalised request:
 *   { method, pathname, query, body, headers }
 * and returns:
 *   { status, json?:object, binary?:Buffer, headers?:object }
 *
 * Both the local Node server and the Vercel functions call these.
 */

function ok(json, extra = {}) {
  return { status: 200, json, ...extra };
}
function err(message, status = 400) {
  return { status, json: { status: 'error', message } };
}

function now() {
  return new Date();
}

function parseExpiry(value) {
  // Accept "YYYY-MM-DD HH:mm:ss" (what the app displays) or ISO.
  const s = String(value || '').replace(' ', 'T');
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function health() {
  return ok({ status: 'ok', service: 'aincrad-server', time: now().toISOString() });
}

export function login(req) {
  const body = req.body || {};
  const key = body.key ?? body.apiKey ?? body.authKey ?? body.auth_key;
  const hwid = body.hwid ?? body.deviceId ?? body.device_id ?? '';

  if (!key) return err('Key is required');

  const store = readStore();
  const record = (store.keys || []).find((k) => k.key === key);

  if (!record) return err('Invalid key');
  if (record.active === false) return err('Key is disabled');

  const expiry = parseExpiry(record.expiry);
  if (expiry && expiry.getTime() < Date.now()) return err('Key expired');

  if (record.hwid && record.hwid !== '*' && String(record.hwid) !== String(hwid)) {
    return err('HWID mismatch');
  }

  // This mirrors the decrypted LoginResult.Success(user, expiry, message).
  return ok({
    status: 'success',
    user: record.user || 'unknown',
    expiry: record.expiry || 'N/A',
    message: 'Login successful',
    settings: store.settings || {}
  });
}

export function games(req) {
  const store = readStore();
  const list = (store.games || []).filter((g) => g.active !== false);
  // The app's GameService parses a JSON array of objects with exactly these keys.
  return ok({
    status: 'success',
    games: list.map((g) => ({
      name: g.name,
      version: g.version,
      packageName: g.packageName,
      arch: g.arch,
      versionCode: g.versionCode,
      type: g.type,
      image: g.image,
      active: g.active !== false,
      emulator: !!g.emulator
    }))
  });
}

export function config() {
  return ok(readStore().settings || {});
}

export function loader(req) {
  const key = req.query.key ?? req.headers.authorization?.replace(/^Bearer\s+/i, '');
  const pkg = req.query.game ?? req.query.packageName ?? req.query.pkg;
  const arch = req.query.arch ?? '';

  if (!key) return err('Key is required');
  if (!pkg) return err('Game is required');

  const store = readStore();
  const record = (store.keys || []).find((k) => k.key === key);
  if (!record || record.active === false) return err('Invalid key', 403);

  const game = (store.games || []).find((g) => g.packageName === pkg);
  if (!game) return err('Game not found', 404);
  if (game.active === false) return err('Game disabled', 403);

  // Pick arch-specific payload if present, else the generic one.
  const candidates = [
    payloadPath(pkg, arch || game.arch || ''),
    payloadPath(pkg, game.arch || ''),
    payloadPath(pkg, '')
  ];
  const file = candidates.find((p) => {
    try { return fs.statSync(p).isFile(); } catch { return false; }
  });

  if (!file) return err('Payload not found', 404);

  return {
    status: 200,
    binary: fs.readFileSync(file),
    headers: {
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${pkg}.jar"`
    }
  };
}

const ROUTES = {
  '/health': health,
  '/api/health': health,
  '/login': login,
  '/api/login': login,
  '/auth': login,
  '/api/auth': login,
  '/games': games,
  '/api/games': games,
  '/config': config,
  '/api/config': config,
  '/loader': loader,
  '/api/loader': loader,
  '/getLoader': loader,
  '/api/getLoader': loader
};

export function route(req) {
  const fn = ROUTES[req.pathname];
  if (!fn) return err('Not found', 404);
  if (req.method === 'OPTIONS') return { status: 204, json: null };
  return fn(req);
}
