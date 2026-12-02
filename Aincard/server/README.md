# AINCRAD-style Server

Backend for the mod-manager app: **auth-key login → game list → payload delivery**.

This recreates the *observable system* of AINCRAD (plain HTTP + JSON, `org.json`-friendly field names). The original backend language is unknown/hidden, so this is a behavioral clone, not byte-identical code.

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Health check |
| POST | `/login` (also `/auth`) | Body `{"key":"...","hwid":"..."}` → `{status:"success",user,expiry,message,settings}` |
| GET | `/games` | `{status:"success",games:[{name,version,packageName,arch,versionCode,type,image,active,emulator}]}` |
| GET | `/config` | `{connection_mode, secure_mode, emulator_mode, stream_mode}` |
| GET | `/loader?game=<package>&arch=<arch>&key=<key>` | Binary JAR payload for that game/arch |

Every endpoint also works under `/api/...`. Extra aliases: `/getLoader`.

## Local test

```sh
cd server
node server.js
# or: pnpm dev
```

```sh
curl localhost:3000/health
curl -X POST localhost:3000/login -H 'Content-Type: application/json' \
  -d '{"key":"DEMO-KEY-123","hwid":"test"}'
curl localhost:3000/games
```

## Manage data (local only)

```sh
node scripts/manage.js list
node scripts/manage.js add-key MY-KEY username 2027-12-31 23:59:59 '*'
node scripts/manage.js add-game "My Game" com.my.game 1.0 arm64-v8a 1 unity https://img/game.png
node scripts/manage.js disable-key MY-KEY
```

Payload files go in:

```
storage/payloads/<packageName>__<arch>.jar
storage/payloads/<packageName>__<arch>.jar   # e.g. com.my.game__arm64-v8a.jar
```

Pay the loader a JAR (DEX inside). The app does `extractDexFromJar` → `DexClassLoader` → reflective init.

## Deploy to Vercel (free)

```sh
pnpm add -g vercel        # or: npm i -g vercel
cd server
vercel                    # link + deploy
```

`vercel.json` sets the rewrites, so the app can call `https://<your-project>.vercel.app/login`, `/games`, `/loader`.

### Free-tier caveats (important)
- Vercel serverless functions have **read-only filesystems** — `data/store.json` and payload files cannot be changed at runtime. They must be **committed to the repo** and redeployed to update, or moved to external storage:
  - Keys/games → **Supabase** free Postgres, or Vercel Edge Config
  - Payload JARs → **Cloudflare R2** (10 GB free) or Vercel Blob, served by `/api/loader` via fetch
- Function payload limit (~4.5 MB on Vercel) — large JARs should be redirected to external storage with a presigned URL.
- Avoid cold-start latency by keeping handlers dependency-free (this project uses only Node built-ins).

## TODO / not yet recovered

Exact original URLs, login JSON schema, and payload format are still hidden in AINCRAD's native `libapp.so`. When you capture them with a MITM proxy / Frida, update `lib/handlers.js` to match exactly. Aliases in `ROUTES` make that easy.

## Legal note

Use with games you own or have permission to modify. Cheating in online games usually violates Terms of Service.
