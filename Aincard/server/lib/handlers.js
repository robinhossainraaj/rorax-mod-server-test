import fs from 'node:fs';
import {
  readStore, writeStore, payloadPath,
  listPayloads, savePayload, deletePayload,
  signToken, verifyToken
} from './store.js';

/**
 * Core API logic. Every handler takes a normalised request:
 *   { method, pathname, query, body, headers }
 * and returns:
 *   { status, json?:object, binary?:Buffer, headers?:object }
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
  const s = String(value || '').replace(' ', 'T');
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

function getBearer(req) {
  const h = req.headers?.authorization || req.headers?.Authorization || '';
  const m = String(h).match(/^Bearer\s+(.+)$/i);
  return m ? m[1] : (req.query?.token || null);
}

function requireAdmin(req) {
  const token = getBearer(req);
  const payload = verifyToken(token);
  if (!payload || payload.role !== 'admin') return null;
  return payload;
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
  const key = req.query.key ?? req.headers?.authorization?.replace(/^Bearer\s+/i, '');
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

/* ------------------------- Admin ------------------------- */

function adminLogin(req) {
  const body = req.body || {};
  const username = String(body.username || '');
  const password = String(body.password || '');
  const store = readStore();
  const admin = store.admin || {};
  if (username !== admin.username || password !== admin.password) {
    return err('Invalid credentials', 401);
  }
  const token = signToken({ role: 'admin', username, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 });
  return ok({ status: 'success', token, username });
}

function adminMe(req) {
  const p = requireAdmin(req);
  if (!p) return err('Unauthorized', 401);
  return ok({ status: 'success', username: p.username });
}

function adminOverview(req) {
  const p = requireAdmin(req);
  if (!p) return err('Unauthorized', 401);
  const store = readStore();
  const payloads = listPayloads();
  return ok({
    status: 'success',
    overview: {
      keys: (store.keys || []).length,
      activeKeys: (store.keys || []).filter(k => k.active !== false).length,
      games: (store.games || []).length,
      activeGames: (store.games || []).filter(g => g.active !== false).length,
      payloads: payloads.length,
      settings: store.settings || {},
      time: now().toISOString()
    }
  });
}

function adminGetStore(req) {
  const p = requireAdmin(req);
  if (!p) return err('Unauthorized', 401);
  const store = readStore();
  return ok({ status: 'success', store: { ...store, admin: { username: store.admin?.username || 'admin' } } });
}

// Keys
function adminKeys(req) {
  const p = requireAdmin(req);
  if (!p) return err('Unauthorized', 401);
  const store = readStore();
  if (req.method === 'GET') return ok({ status: 'success', keys: store.keys || [] });
  if (req.method === 'POST') {
    const b = req.body || {};
    const key = String(b.key || '').trim();
    if (!key) return err('Key is required');
    const record = {
      key,
      user: String(b.user || 'user'),
      expiry: String(b.expiry || '2099-12-31 23:59:59'),
      hwid: String(b.hwid || '*'),
      active: b.active !== false
    };
    store.keys = (store.keys || []).filter(k => k.key !== key);
    store.keys.push(record);
    writeStore(store);
    return ok({ status: 'success', key: record });
  }
  if (req.method === 'PUT') {
    const b = req.body || {};
    const key = String(b.key || '').trim();
    const idx = (store.keys || []).findIndex(k => k.key === key);
    if (idx < 0) return err('Key not found', 404);
    store.keys[idx] = { ...store.keys[idx], ...b, key };
    writeStore(store);
    return ok({ status: 'success', key: store.keys[idx] });
  }
  if (req.method === 'DELETE') {
    const key = String(req.query.key || req.body?.key || '');
    store.keys = (store.keys || []).filter(k => k.key !== key);
    writeStore(store);
    return ok({ status: 'success' });
  }
  return err('Method not allowed', 405);
}

// Games
function adminGames(req) {
  const p = requireAdmin(req);
  if (!p) return err('Unauthorized', 401);
  const store = readStore();
  if (req.method === 'GET') return ok({ status: 'success', games: store.games || [] });
  if (req.method === 'POST' || req.method === 'PUT') {
    const b = req.body || {};
    const packageName = String(b.packageName || '').trim();
    if (!packageName) return err('packageName is required');
    const record = {
      name: String(b.name || packageName),
      version: String(b.version || '1.0'),
      packageName,
      arch: String(b.arch || 'arm64-v8a'),
      versionCode: String(b.versionCode || '1'),
      type: String(b.type || 'unity'),
      image: String(b.image || ''),
      active: b.active !== false,
      emulator: !!b.emulator
    };
    const idx = (store.games || []).findIndex(g => g.packageName === packageName);
    if (idx >= 0) store.games[idx] = { ...store.games[idx], ...record };
    else { store.games = store.games || []; store.games.push(record); }
    writeStore(store);
    return ok({ status: 'success', game: record });
  }
  if (req.method === 'DELETE') {
    const packageName = String(req.query.packageName || req.body?.packageName || '');
    store.games = (store.games || []).filter(g => g.packageName !== packageName);
    writeStore(store);
    return ok({ status: 'success' });
  }
  return err('Method not allowed', 405);
}

// Settings
function adminSettings(req) {
  const p = requireAdmin(req);
  if (!p) return err('Unauthorized', 401);
  const store = readStore();
  if (req.method === 'GET') return ok({ status: 'success', settings: store.settings || {} });
  if (req.method === 'POST' || req.method === 'PUT') {
    const b = req.body || {};
    store.settings = {
      ...store.settings,
      ...b,
      secure_mode: !!b.secure_mode,
      emulator_mode: !!b.emulator_mode,
      stream_mode: !!b.stream_mode,
      connection_mode: String(b.connection_mode || store.settings?.connection_mode || 'secure')
    };
    writeStore(store);
    return ok({ status: 'success', settings: store.settings });
  }
  return err('Method not allowed', 405);
}

// Payloads
function adminPayloads(req) {
  const p = requireAdmin(req);
  if (!p) return err('Unauthorized', 401);
  if (req.method === 'GET') return ok({ status: 'success', payloads: listPayloads() });
  if (req.method === 'POST') {
    const b = req.body || {};
    const packageName = String(b.packageName || '').trim();
    const arch = String(b.arch || 'arm64-v8a').trim();
    const dataBase64 = String(b.dataBase64 || '');
    if (!packageName) return err('packageName is required');
    if (!dataBase64) return err('dataBase64 is required');
    const buf = Buffer.from(dataBase64, 'base64');
    if (!buf.length) return err('Invalid payload data');
    const saved = savePayload(packageName, arch, buf);
    return ok({ status: 'success', file: saved, size: buf.length });
  }
  if (req.method === 'DELETE') {
    const name = String(req.query.name || req.body?.name || '');
    if (!name) return err('name is required');
    deletePayload(name);
    return ok({ status: 'success' });
  }
  return err('Method not allowed', 405);
}

function adminChangePassword(req) {
  const p = requireAdmin(req);
  if (!p) return err('Unauthorized', 401);
  if (req.method !== 'POST') return err('Method not allowed', 405);
  const b = req.body || {};
  const store = readStore();
  const current = String(b.currentPassword || '');
  const next = String(b.newPassword || '');
  if (current !== store.admin?.password) return err('Current password incorrect', 403);
  if (next.length < 4) return err('New password too short');
  store.admin.password = next;
  if (b.username) store.admin.username = String(b.username);
  writeStore(store);
  return ok({ status: 'success' });
}

export function admin(req) {
  const action = String(req.query.action || '').replace(/^\/+/, '');
  const map = {
    'login': adminLogin,
    'me': adminMe,
    'overview': adminOverview,
    'store': adminGetStore,
    'keys': adminKeys,
    'games': adminGames,
    'settings': adminSettings,
    'payloads': adminPayloads,
    'password': adminChangePassword
  };
  const fn = map[action];
  if (!fn) return err('Unknown admin action', 404);
  return fn(req);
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
  '/api/getLoader': loader,
  '/admin': admin,
  '/api/admin': admin
};

export function route(req) {
  try {
    const fn = ROUTES[req.pathname];
    if (fn) {
      if (req.method === 'OPTIONS') return { status: 204, json: null };
      return fn(req);
    }
    // Support /api/admin/<action> style
    if (req.pathname.startsWith('/api/admin/')) {
      if (req.method === 'OPTIONS') return { status: 204, json: null };
      const action = req.pathname.replace('/api/admin/', '');
      return admin({ ...req, query: { ...req.query, action } });
    }
    return err('Not found', 404);
  } catch (e) {
    return err(e.message || 'Internal server error', e.status || 500);
  }
}
