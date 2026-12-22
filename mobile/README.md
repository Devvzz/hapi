# Hapi in Google Play and the App Store

Both apps show the website, so a new version of the site is in the apps at once. Inside the apps the site hides prices, PayPal and "Get Premium" (`lib/in-app.ts`), because the stores do not allow other payment systems for digital things.

| | How | Extra |
|---|---|---|
| Android (`android/`) | Trusted Web Activity: Hapi full screen in Chrome | Chrome's downloads, sharing and notifications |
| iPhone (`ios/`) | Swift app around the website | Own tab bar, reminders planned on the phone, files, "no internet" message |

The website address is `hapiHost` in `android/gradle.properties` and `HapiURL` in `ios/project.yml`.

## Before the first upload

1. The website version with `lib/in-app.ts` must be live.
2. Run `supabase/safety.sql` in the Supabase SQL Editor (delete account, reports).
3. Set up a contact for the store pages. Both stores show it.

## Google Play

1. Create the signing key once, in `mobile/android`. It asks for a password. Keep the file and the password safe, outside this repository:
   `keytool -genkeypair -v -keystore hapi-upload.jks -alias hapi -keyalg RSA -keysize 2048 -validity 10000`
   (`keytool` is in Android Studio's `jbr/bin` folder.)
2. Write `mobile/android/keystore.properties` with three lines: `storeFile=hapi-upload.jks`, `storePassword=...`, `keyAlias=hapi`. Git ignores both files.
3. `gradlew bundleRelease` makes `app/build/outputs/bundle/release/app-release.aab`. Upload it in Play Console.
4. Play Console shows the SHA-256 fingerprint of the app signing key (App integrity). Put it in Vercel as `ANDROID_CERT_SHA256` and redeploy. This removes the address bar in the app.
5. For each new upload, raise `versionCode` in `app/build.gradle`.

## App Store

No Mac is needed. `.github/workflows/ios-store.yml` signs and uploads the app.

1. In App Store Connect, create the app with the bundle ID `io.github.devvzz.hapi`.
2. Under Users and Access > Integrations, create an API key with the role Admin.
3. In GitHub, Settings > Secrets and variables > Actions, add `APPLE_TEAM_ID`, `ASC_KEY_ID`, `ASC_ISSUER_ID` and `ASC_KEY_P8` (the whole text of the key file).
4. Actions > "iPhone app to App Store Connect" > Run workflow. It shows up there once the file is on `master`.
5. The build appears in TestFlight. Test it on an iPhone, then send it for review.

`.github/workflows/ios.yml` only checks on every change that the app still builds.
