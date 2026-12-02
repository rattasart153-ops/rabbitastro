# Rabbitastro — Android APK distribution

This setup distributes Rabbitastro as a public Android APK download from the Rabbitastro website, without Google Play. App and workflow changes stay on `android-hybrid-apk`; this workflow does not deploy the website or modify `main` or `Admin`.

## Public download route

- Website landing page: `/download/` (intended URL: https://rabbitastro.vercel.app/download/)
- The page links to the latest signed APK and release notes.
- The APK binary is stored as a public GitHub Release asset because the repository is public. Visitors start from the Rabbitastro website; GitHub serves the binary file.
- Stable asset URL: https://github.com/rattasart153-ops/rabbitastro/releases/latest/download/rabbitastro.apk
- SHA-256 sidecar: https://github.com/rattasart153-ops/rabbitastro/releases/latest/download/rabbitastro.apk.sha256

The website page is committed to this branch but is not live until the website is separately deployed. No deployment is performed by the Android release workflow.

## Android developer verification

A public download link does not remove Android's developer-verification requirements. Android's current sideloading / Advanced Flow may require each user to complete additional device-side steps, including a waiting period, depending on device and rollout status. Do not promise one-tap installation or that Play Protect will show no warning.

Google's published pages have shown conflicting Limited Distribution device limits (20 vs 50). Limited Distribution is intended for a small known set of devices, not unrestricted public distribution. Since this project targets unrestricted public downloads, do not rely on Limited Distribution as the distribution model. Check the current Android Developer Console requirements and official Android guidance before public launch:
- https://developer.android.com/developer-verification
- https://developer.android.com/developer-verification/guides/faq
- https://support.google.com/android-developer-console/answer/16561738

A Full Distribution account currently has a US$25 registration fee according to Google's published Help Center. If remaining at zero registration cost is mandatory, the public sideload route may still involve user friction and future policy changes; re-check official requirements before launch.

## App identity — do not change casually

- Application ID / package name: `com.rabbitastro.app`
- Display name: `Rabbitastro`
- Android branch: `android-hybrid-apk`

Keep the package name and signing certificate stable. Changing either can prevent Android from installing updates over the existing app.

## Signing key: owner-controlled and never committed

Create one long-lived release keystore locally on a trusted computer using a secure JDK installation. Keep at least two encrypted backups in separate secure locations.

Example command (run locally, not in GitHub Actions):

```sh
keytool -genkeypair -v \
  -keystore rabbitastro-upload.jks \
  -alias rabbitastro-upload \
  -keyalg RSA -keysize 3072 -validity 10000
```

Keep the keystore file, store password, key alias, and key password private. Never paste them into chat, commit them to Git, or place them in public artifacts.

Add these four repository Actions secrets:
- `ANDROID_KEYSTORE_BASE64`: base64-encoded keystore file
- `ANDROID_KEYSTORE_PASSWORD`: keystore password
- `ANDROID_KEY_ALIAS`: key alias
- `ANDROID_KEY_PASSWORD`: key password

Encode the keystore locally (Linux/macOS example: `base64 -w 0 rabbitastro-upload.jks`). Do not send the encoded value in chat.

## Build and publish a website-downloadable APK

1. Add the four signing secrets in GitHub repository Settings → Secrets and variables → Actions.
2. Open Actions → **Build and publish Rabbitastro Android APK**.
3. Run the workflow on `android-hybrid-apk` and enter a version such as `1.0.0`.
4. The workflow runs the Android pre-build test, builds the signed APK, verifies its signature, and creates a public GitHub Release containing `rabbitastro.apk` and its SHA-256 checksum.
5. The website's stable download link automatically points to the latest release asset.

The workflow does not deploy the website or publish to Google Play. It intentionally fails until all four signing secrets exist. Never reuse a version tag for a different build unless intentionally replacing that release asset.

## Safety checks before wider distribution

- Build from the reviewed feature branch and keep dependencies updated.
- Request only permissions Rabbitastro actually needs.
- Keep API traffic HTTPS-only; never disable TLS validation or use cleartext HTTP.
- Keep Admin authentication server-side; do not embed Admin credentials, API secrets, or signing credentials in the APK.
- Test installation, first launch, update over the previous signed version, API access, Admin login, and all four Engines on physical Android devices.
- Publish a privacy policy and accurately describe data collection and processing.
- Check the installed APK with Google Play Protect. Investigate warnings; do not instruct users to bypass security warnings.

Google's direct-distribution guidance: https://developer.android.com/studio/publish

## Current owner actions

- Create and securely back up the signing keystore.
- Add the four GitHub Actions secrets.
- Confirm current Android developer-verification / sideloading requirements.
- Deploy the website branch separately when explicitly approved.
- Run the signed release workflow and test the resulting APK on physical Android devices.
