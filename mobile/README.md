# Hapi on phones

There are three ways, and all of them show the same website, so a new version of the site is in the app at once.

| | How | State |
|---|---|---|
| Any phone or computer | "Get the app" in the footer, or "Add to Home Screen" in Safari | Works, also offline |
| Android app (`android/`) | A small app that opens Hapi full screen in Chrome's app mode | Builds; `app-debug.apk` can be installed for testing |
| iPhone app (`ios/`) | A Swift app around the website | Built on a Mac by `.github/workflows/ios.yml`; not signed |

The address is `hapiHost` in `android/gradle.properties` and `HapiURL` in `ios/project.yml`.

## Android

In `mobile/android`, with Android Studio installed (set `JAVA_HOME` to its `jbr` folder and `ANDROID_HOME` to the SDK):

- Test build: `gradlew assembleDebug`. The file is `app/build/outputs/apk/debug/app-debug.apk`.
- For Google Play: open the folder in Android Studio, Build > Generate Signed App Bundle, and create your own key there. Keep the key and its password safe and never commit them.
- Until the website confirms the app, Chrome shows a small address bar on top. To remove it, put the key's SHA-256 fingerprint in `public/.well-known/assetlinks.json` (Play Console shows the finished file under App integrity).

## iPhone

On a Mac with Xcode: `brew install xcodegen`, run `xcodegen` in `mobile/ios`, open `Hapi.xcodeproj`, choose your team and run it. Installing on a real iPhone through TestFlight or the App Store needs a paid Apple Developer account. Apple can refuse apps that are only a website, so the first review may ask for changes.
