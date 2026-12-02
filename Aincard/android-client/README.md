# Aincard Android Client

Kotlin + Jetpack Compose client for the AINCRAD-style server in `../server`.

## Features

- **Login**: POST `/login` with `key` + device `ANDROID_ID` (HWID). Mirrors the decrypted AINCRAD login flow.
- **Games**: GET `/games` and render the server game list.
- **Floating panel**: requests `SYSTEM_ALERT_WINDOW`, starts a foreground `FloaterService`, shows a draggable overlay with cheat toggles and Close.
- **Settings**: editable server base URL + mode toggles (`secure_mode`, `emulator_mode`, `stream_mode`) stored in SharedPreferences.
- **Profile**: shows logged-in user, expiry, HWID.

## Configure server URL

Default is `http://192.168.1.10:3000`. Change it in **Settings > Server URL** to your Vercel URL, e.g.:

```text
https://your-project.vercel.app
```

## Build

```sh
cd "Aincard/android-client"
gradle --no-daemon assembleDebug
```

Output APK:

```text
app/build/outputs/apk/debug/app-debug.apk
```

A copy is also placed at `../AincardClient-debug.apk`.

## Notes

- Uses cleartext HTTP for local testing (`android:usesCleartextTraffic="true"`). Prefer HTTPS in production.
- Overlay requires "Display over other apps" permission.
- Android 13+ requests `POST_NOTIFICATIONS` for the foreground service notification.
- This is a **behavioral/compatible client**, not the original AINCRAD app. The original loader/injection path (`Native.getLoader` -> `Loader.Start` -> `DexClassLoader`) is not reproduced here; the floating panel is a clean-room UI stub.
