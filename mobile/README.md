# Rabbitastro Mobile — Native Android
Flutter native Android application scaffold.

## Implemented foundation
- Fantasy Storybook purple/gold Material 3 theme.
- Five primary navigation destinations.
- SQLite local database with initial 18-table schema.
- Multiple local profiles: create, rename, switch, delete.
- Separate game profile initialized for each profile.
- No login or registration.

## Build
Install Flutter stable and Android SDK, then:
```sh
cd mobile
flutter pub get
flutter analyze
flutter test
flutter build apk --debug
```
APK output: `build/app/outputs/flutter-apk/app-debug.apk`

## Not yet complete
This is the native foundation, not a feature-complete port. Exact astrology engines/formulas, game runtime and save migration, Moona Seer deck content, Journey features, and verified backup/restore remain subsequent milestones. Existing website source remains untouched.

Target application ID: `com.rabbitastro.app`
