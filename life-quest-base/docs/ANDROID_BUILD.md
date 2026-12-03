# Android APK build (LifeQuest Demo v1)

LifeQuest ships as an Expo app with a per-account Supabase cloud save. This document covers generating an installable Android APK with Expo Application Services (EAS) Build.

## Requirements

- **Node.js** compatible with this repo (Demo v1 was verified on Node.js 22; Expo SDK 58 also supports current LTS releases listed in the Expo docs).
- An **Expo account** ([https://expo.dev](https://expo.dev)).
- **EAS CLI** (`eas-cli`) available on your PATH (install globally or use `npx eas-cli`).
- An **internet connection** for cloud builds.
- No local Android SDK is required for a cloud APK build.

The release APK is a standalone app: after installation it does **not** need Metro, Expo Go, or a development client.

## Application identity

Configured in `app.json`:

| Field | Value |
| --- | --- |
| Display name | `LifeQuest` |
| Android package | `com.lifequest.app` |
| `version` | `1.0.0` |
| `android.versionCode` | `1` |
| Orientation | `portrait` |

Keep `com.lifequest.app` stable across builds. Changing the package creates a different app on the device; the cloud save still follows the signed-in account.

## Cloud save on Android

- Auth session is persisted with AsyncStorage via `@supabase/supabase-js`.
- Game data lives in the LifeQuest Supabase project (Postgres + RLS).
- Sign in on any device with the same account to load the same save.
- Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` for EAS builds if you override the defaults.

## First-time setup

From the project root:

```bash
npm install

# If needed
npm install -g eas-cli

eas login
eas whoami
```

Link the directory to an Expo project (creates or attaches an EAS project id under `extra.eas.projectId` in `app.json` when prompted):

```bash
eas build:configure
```

Confirm `eas.json` still contains the `preview` profile with Android APK output:

```json
{
  "build": {
    "preview": {
      "distribution": "internal",
      "android": {
        "buildType": "apk"
      }
    }
  }
}
```

Generate credentials when EAS asks (cloud keystore is fine for Demo v1 internal installs).

## Normal build

```bash
npm run build:android:apk
```

This runs (via `npx eas-cli`, so a global EAS install is optional):

```bash
npx eas-cli build --platform android --profile preview
```

That profile:

- Targets Android only for this command.
- Produces an **APK** (`android.buildType: apk`), not an AAB.
- Uses **internal** distribution.
- Builds a **release** binary (no development client, no Metro dependency at runtime).

When the cloud build finishes, EAS prints a page URL and an APK download link. You can also open the build on [https://expo.dev](https://expo.dev) under the project’s Builds tab.

Check recent builds:

```bash
npm run build:android:status
```

## Retrieve the APK

1. Wait until the build status is finished (CLI output or Expo dashboard).
2. Open the build details URL from the CLI, or use **Builds** on expo.dev.
3. Download the `.apk` artifact.

Optional CLI install onto a connected emulator/device after a successful build:

```bash
eas build:run -p android --latest
```

## Installation on a phone

1. Copy the APK to the device (download link, USB, Drive, etc.).
2. Open the file on the phone.
3. If Android blocks the install, allow installation from that source (Files, Chrome, etc.) for this one install.
4. Confirm the install, then launch **LifeQuest** from the app drawer.
5. Create a character on first launch. Progress stays on that device under `com.lifequest.app`.

## Local web workflow

Web development is unchanged:

```bash
npm run web
# or
npx expo start --web
```

EAS Android configuration does not replace or reset the browser save.

## Validation before a build

```bash
npm run typecheck
npx tsx scripts/check-game-rules.ts
npx expo config --type public
```
