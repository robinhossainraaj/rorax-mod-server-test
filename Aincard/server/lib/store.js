import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.join(process.cwd(), 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');

const DEFAULT = {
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

export function readStore() {
  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    return JSON.parse(raw);
  } catch {
    // On Vercel the filesystem is read-only; fall back to defaults.
    return structuredClone(DEFAULT);
  }
}

export function writeStore(data) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(STORE_FILE, JSON.stringify(data, null, 2) + '\n');
}

export function payloadPath(packageName, arch) {
  return path.join(process.cwd(), 'storage', 'payloads', `${packageName}__${arch}.jar`);
}
