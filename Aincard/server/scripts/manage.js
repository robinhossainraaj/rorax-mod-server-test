// Simple local admin helper for editing data/store.json.
// Usage:
//   node scripts/manage.js list
//   node scripts/manage.js add-key KEY USER EXPIRY [HWID]
//   node scripts/manage.js add-game NAME PACKAGE VERSION ARCH VERSIONCODE TYPE IMAGE
//   node scripts/manage.js disable-key KEY
//   node scripts/manage.js disable-game PACKAGE
import { readStore, writeStore } from '../lib/store.js';

const [cmd, ...args] = process.argv.slice(2);
const s = readStore();

switch (cmd) {
  case 'list':
    console.log(JSON.stringify(s, null, 2));
    break;

  case 'add-key': {
    const [key, user, expiry, hwid = '*'] = args;
    if (!key || !user || !expiry) throw new Error('usage: add-key KEY USER EXPIRY [HWID]');
    s.keys = s.keys.filter((k) => k.key !== key);
    s.keys.push({ key, user, expiry, hwid, active: true });
    writeStore(s);
    console.log('key added');
    break;
  }

  case 'disable-key': {
    const k = s.keys.find((k) => k.key === args[0]);
    if (k) k.active = false;
    writeStore(s);
    console.log('key disabled');
    break;
  }

  case 'add-game': {
    const [name, packageName, version, arch, versionCode, type, image] = args;
    if (!name || !packageName) throw new Error('usage: add-game NAME PACKAGE VERSION ARCH VERSIONCODE TYPE IMAGE');
    s.games = s.games.filter((g) => g.packageName !== packageName);
    s.games.push({
      name, version: version || '1.0', packageName, arch: arch || 'arm64-v8a',
      versionCode: versionCode || '1', type: type || 'unity',
      image: image || '', active: true, emulator: false
    });
    writeStore(s);
    console.log('game added');
    break;
  }

  case 'disable-game': {
    const g = s.games.find((g) => g.packageName === args[0]);
    if (g) g.active = false;
    writeStore(s);
    console.log('game disabled');
    break;
  }

  default:
    console.log('commands: list | add-key | disable-key | add-game | disable-game');
}
