# CRD for Android

A small native Android shell around the existing CRD game. The APK includes the
current production web build, artwork, fonts and AI workers, so local play works
offline on the first launch. There is no address bar or additional home screen.

## Build and install

Requirements: Node.js/npm, JDK 17 or 21, Android SDK Platform 36 and build tools.
Devices need a current Android System WebView for the game's web platform features.
Use the same Android Studio setup as the other Android projects. Select JDK 17/21
for Gradle; Studio's JDK 25 cannot run the pinned Gradle 8.13.

From the CRD project root:

```powershell
npm ci
npm run android:build
npm run android:lint
```

The helper uses `JAVA_HOME` and `ANDROID_HOME`. On Windows it can find the default
Android SDK, compatible Studio/user JDKs, and this workspace's existing
BedtimePlayer JDK 21. Elsewhere, set those variables yourself. You can also open
this `android` directory in Android Studio and run the `app` configuration.
Gradle automatically rebuilds and bundles the web game before assembling the APK;
no manual copying or running web server is required.

Debug APK: `app/build/outputs/apk/debug/app-debug.apk`.

```powershell
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

Choose a device explicitly with `adb -s SERIAL` when several are connected. The
package is `dev.kalle.crd`; minimum Android version is 9 (API 28).

## App behavior

- Fullscreen play in portrait, landscape and resizable tablet/desktop windows.
  System bars can be revealed with an edge swipe. Cutouts, captions and the
  keyboard keep their safe space; the screen stays awake while the game is open.
- Android Back dismisses card inspection, sheets or the menu first. At the table
  it backgrounds the app, retaining the current game. Rotation keeps the live
  WebView, so it does not redeal or interrupt preparation.
- Local storage saves games and preferences across app restarts and APK updates.
  Android storage is separate from Chrome/PWA storage. Uninstalling or clearing
  app data removes these saves.
- Copy rules/invitations use Android's clipboard; Print collection opens the
  system print flow. Native access is restricted to the bundled main frame.
- External links open in the user's browser. Network access is available for
  existing online rooms; local play needs none. The bundled game uses CRD's
  published HTTPS origin/path, preserving public invitation URLs and relay
  origin checks. No relay/server configuration changes are required by the shell.
- APK updates supply new game versions. Web service-worker registration and the
  redundant browser fullscreen button are disabled only for Android builds.
  Browser/PWA builds keep their existing update and fullscreen behavior.

Only ordinary game assets from Vite's production output enter the APK. Generated
web bundles and Gradle outputs are ignored by Git. Research data and original
art archives are outside the packaged tree.

For distribution, configure your release signing identity in Android Studio and
increase `versionCode` in `app/build.gradle.kts` before each update. The initial
debug APK uses Android's standard development signing key; it is not a signed
Play Store release. `node android/build.mjs bundleRelease` builds a release bundle
once release signing is configured.

Implementation references: [Android in-app web content](https://developer.android.com/develop/ui/views/layout/webapps/load-local-content)
and [immersive system bars](https://developer.android.com/develop/ui/views/layout/immersive).

See [verification](VERIFICATION.md) for the initial APK's checks and their scope.
