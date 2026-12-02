# Rabbitastro PWA and Android APK

This branch contains the first Hybrid app foundation. The web app remains the source UI; Capacitor packages a local copy of the web assets for Android, while prediction and Admin APIs remain hosted over HTTPS.

## PWA

1. Serve the repository over HTTPS.
2. Open the site in Chrome on Android.
3. Use Chrome's Install app / Add to Home screen action.
4. The service worker caches the static app shell only. Prediction and Admin API requests are deliberately excluded from offline caching.

The PWA can open its shell offline after the first successful load. Calculations or views that require centrally published prediction data, login, or Admin operations still require a network connection.

## Android APK (debug build)

Requirements:
- Node.js 24 or later
- Android Studio and Android SDK compatible with Capacitor 9
- Java/JDK supplied by the supported Android Studio installation

Commands:

```sh
npm install
npm run build:web
npx cap add android
npx cap sync android
npx cap open android
```

Build a debug APK from Android Studio, or use:

```sh
npx cap build android
```

The first `npx cap add android` creates the native `android/` project. That generated project should be committed on this feature branch after it has been reviewed. It is intentionally not generated as part of the static-web build.


## Cloud APK build from the feature branch

A GitHub Actions workflow at `.github/workflows/android-apk.yml` builds an **unsigned debug APK** when relevant files are pushed to `test-matrix-of-destiny-rhd`. It does not deploy the website, publish a release, or modify `main`.

The workflow installs Node 24, Java 21, and Android SDK 37; runs `npm test`; builds the local web bundle; generates the Android project in the temporary runner; syncs Capacitor; and uploads `app-debug.apk` as the `rabbitastro-android-debug` artifact for 7 days.

To retrieve it on Android:
1. Open the repository on GitHub and select the Actions tab.
2. Open the latest **Build Rabbitastro Android APK** run for `test-matrix-of-destiny-rhd`.
3. Wait until the run is complete and successful.
4. Download the `rabbitastro-android-debug` artifact ZIP and extract the APK.

This is a debug build for testing, not a signed Play Store release. Installing it will connect native API requests to the configured API origin in `assets/js/api-base.js`; verify that backend target before using Admin or making changes to published data.

## API origin

- PWA: uses same-origin `/api/*` routes.
- Capacitor: uses `window.RABBITASTRO_API_ORIGIN` when supplied, otherwise the configured Rabbitastro Vercel origin in `assets/js/api-base.js`.
- Native WebView requests are accepted only from the Capacitor localhost origins (`https://localhost`, `capacitor://localhost`, and `http://localhost`) by the API CORS helper; arbitrary website origins are not allowed.
- Before producing a distributable APK, confirm that the selected HTTPS API deployment is running this branch's API code and has the correct `GITHUB_TOKEN`, `PREDICTION_BRANCH`, and `GAS_WEB_APP_URL` environment variables.
- Do not use production credentials or publish a build until the API origin and environment have been explicitly verified.

## Current limits

- This is a hybrid shell foundation, not a completed APK.
- Offline mode caches the app shell, not the full prediction library or authentication.
- The Android native project and signed APK are not included yet.
- Device tests, Android build, API-origin validation, and Admin authentication tests remain required.
