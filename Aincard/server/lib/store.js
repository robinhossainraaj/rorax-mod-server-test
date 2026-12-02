import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const DATA_DIR = path.join(process.cwd(), 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');
const PAYLOAD_DIR = path.join(process.cwd(), 'storage', 'payloads');

const DEFAULT = {
  admin: {
    username: 'admin',
    password: 'admin123'
  },
  keys: [
    {
      key: 'DEMO-KEY-123',
      user: 'demo',
      expiry: '2027-12-31 23:59:59',
      hwid: '*',
      active: true
    }
  ],
  games: [
    {
      name: 'Example Game',
      version: '1.0.0',
      packageName: 'com.example.game',
      arch: 'arm64-v8a',
      versionCode: '1',
      type: 'unity',
      image: 'https://example.com/game.png',
      active: true,
      emulator: false
    }
  ],
  settings: {
    connection_mode: 'secure',
    secure_mode: true,
    emulator_mode: false,
    stream_mode: false
  }
};

function mergeDefaults(data) {
  const d = data && typeof data === 'object' ? data : {};
  return {
    admin: { ...DEFAULT.admin, ...(d.admin || {}) },
    keys: Array.isArray(d.keys) ? d.keys : structuredClone(DEFAULT.keys),
    games: Array.isArray(d.games) ? d.games : structuredClone(DEFAULT.games),
    settings: { ...DEFAULT.settings, ...(d.settings || {}) }
  };
}

export function readStore() {
  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    return mergeDefaults(JSON.parse(raw));
  } catch {
    // On Vercel the filesystem may be read-only or file missing; fall back to defaults.
    return structuredClone(DEFAULT);
  }
}

export function writeStore(data) {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(STORE_FILE, JSON.stringify(mergeDefaults(data), null, 2) + '\n');
  } catch (e) {
    const msg = e && e.code === 'EROFS'
      ? 'Storage is read-only on this host. Use a persistent host or external database.'
      : (e.message || 'Failed to write store');
    const err = new Error(msg);
    err.status = 503;
    throw err;
  }
}

export function payloadPath(packageName, arch) {
  const safePkg = String(packageName || '').replace(/[^a-zA-Z0-9._-]/g, '_');
  const safeArch = String(arch || '').replace(/[^a-zA-Z0-9._-]/g, '_');
  return path.join(PAYLOAD_DIR, `${safePkg}__${safeArch}.jar`);
}

export function listPayloads() {
  try {
    fs.mkdirSync(PAYLOAD_DIR, { recursive: true });
    return fs.readdirSync(PAYLOAD_DIR)
      .filter(f => f.endsWith('.jar'))
      .map(f => {
        const p = path.join(PAYLOAD_DIR, f);
        const st = fs.statSync(p);
        return { name: f, size: st.size, mtime: st.mtime.toISOString() };
      });
  } catch {
    return [];
  }
}

export function savePayload(packageName, arch, buffer) {
  fs.mkdirSync(PAYLOAD_DIR, { recursive: true });
  const p = payloadPath(packageName, arch);
  fs.writeFileSync(p, buffer);
  return p;
}

export function deletePayload(fileName) {
  const safe = String(fileName || '').replace(/[^a-zA-Z0-9._-]/g, '');
  const p = path.join(PAYLOAD_DIR, safe);
  if (!p.startsWith(PAYLOAD_DIR)) throw new Error('Invalid path');
  if (fs.existsSync(p)) fs.unlinkSync(p);
}

export function adminSecret() {
  return process.env.ADMIN_SECRET || 'rorax-admin-secret-change-me';
}

export function signToken(payload) {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', adminSecret()).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const [data, sig] = token.split('.');
  if (!data || !sig) return null;
  const expected = crypto.createHmac('sha256', adminSecret()).update(data).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (payload.exp && Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}
