# Rabbitastro — private Android APK distribution

This guide is for distributing Rabbitastro directly as a signed APK, without Google Play. All app-source changes and release builds stay on the `android-hybrid-apk` branch. This workflow does not publish the website or create a GitHub Release.

## Distribution path

Because the app is intended for a closed/private group, first evaluate an **Android Developer Console Limited Distribution** account. Google describes this as a no-fee option without government-ID verification for a limited set of trusted devices. Google's currently published pages are inconsistent about the exact device cap: the Android Developers overview and FAQ updated 30 November 2026 say up to 50 devices, while a Help Center article says up to 20. Treat the limit displayed in the signed-in Android Developer Console as authoritative before inviting users.

Official information:
- https://developer.android.com/developer-verification
- https://developer.android.com/developer-verification/guides/faq
- https://support.google.com/android-developer-console/answer/16561738

If the intended audience exceeds the Limited Distribution cap, use a Full Distribution account instead. Google currently lists a US$25 registration fee for Full Distribution. Do not create a Google Play Console account for this private-only route.

## App identity — do not change casually

- Application ID / package name: `com.rabbitastro.app`
- Display name: `Rabbitastro`
- Android branch: `android-hybrid-apk`

The package name and signing certificate must remain stable for future updates. Changing either can prevent Android from installing an update over the existing app or break developer-verification registration.

## Signing key: owner-controlled and never committed

A signed release APK is required for normal private distribution and for associating the package with its developer registration. Create one long-lived upload/release keystore on a trusted computer using a secure JDK installation. Keep at least two encrypted backups in separate secure locations.

Example command (run locally, not in GitHub Actions):

```sh
keytool -genkeypair -v \
  -keystore rabbitastro-upload.jks \
  -alias rabbitastro-upload \
  -keyalg RSA -keysize 3072 -validity 10000
```

Keep the keystore file, store password, key alias, and key password private. Never paste them into chat, commit them to Git, place them in public artifacts, or print them in CI logs.

For the GitHub Actions release workflow, add these four repository Actions secrets on the `android-hybrid-apk` repository:
- `ANDROID_KEYSTORE_BASE64`: base64-encoded contents of the keystore file
- `ANDROID_KEYSTORE_PASSWORD`: keystore password
- `ANDROID_KEY_ALIAS`: key alias
- `ANDROID_KEY_PASSWORD`: key password

The keystore must be encoded locally, for example with `base64 -w 0 rabbitastro-upload.jks` on Linux/macOS. On Windows PowerShell, use a base64 conversion command and ensure it encodes the file bytes, not the filename. Do not send the encoded value in chat. GitHub Actions secrets are required before the manual release workflow can run.

## Build the signed APK

1. Add the four secrets above in GitHub repository Settings → Secrets and variables → Actions.
2. Open Actions → **Build Rabbitastro Private Release APK**.
3. Run workflow on `android-hybrid-apk`.
4. Confirm the job verifies the APK signature.
5. Download the short-lived `rabbitastro-private-release-apk` artifact.

This workflow builds and uploads an artifact only. It does not deploy the website, publish to Google Play, or create a public GitHub Release. Artifact retention is 3 days.

## Android Developer Console registration

After creating the first signed APK:

1. Sign in to Android Developer Console: https://android.google.com/
2. Choose the Limited Distribution account if the actual device count fits its displayed cap.
3. Complete the account setup and any invitation/device-registration steps shown by Google.
4. Register/claim package name `com.rabbitastro.app` using the signed app and its signing certificate as requested by the console.
5. Keep the same signing key for every subsequent build and update.

If the console requires a different account type, identity step, or package-claim evidence, stop and review the displayed requirements before proceeding. Do not switch to Play Console or change the package ID automatically.

## Play Protect and safety checks

Developer verification is not the same as a Play Protect malware verdict. A registered developer identity helps Android associate the app with its publisher; Play Protect can still scan the APK and block or warn about harmful behavior.

Before wider distribution:
- Build from the reviewed feature branch and keep dependencies updated.
- Request only permissions Rabbitastro actually needs.
- Keep API traffic HTTPS-only; never disable TLS validation or use cleartext HTTP.
- Keep Admin authentication server-side; do not embed Admin credentials, API secrets, or signing credentials in the APK.
- Verify session/token handling and logout behavior.
- Test installation, first launch, app update over the previous signed version, API access, Admin login, and all four Engines on physical Android devices.
- Publish a privacy policy and accurately describe data collection/processing wherever users receive the APK.
- Check the installed APK with Google Play Protect and investigate any warning; do not tell users to bypass a warning as a routine installation step.

Google's direct-distribution guidance: https://developer.android.com/studio/publish

## Current state and remaining owner action

- The existing GitHub Actions workflow produces a debug APK only.
- A separate manual signed-release workflow is provided at `.github/workflows/android-private-release.yml`.
- The signed-release workflow intentionally fails closed until all four signing secrets are configured.
- No keystore or passwords are stored in this repository.
- The developer-console account and package registration must be completed by the account owner.
- A successful CI build is not proof that Google Play Protect will classify the app as safe; that must be checked on real devices.
