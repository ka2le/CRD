# Initial Android wrapper verification — 1 December 2026

APK: `app/build/outputs/apk/debug/app-debug.apk`, 28,278,145 bytes.
Package: `dev.kalle.crd`, version 0.1.0 (1), minimum API 28, target/compile API 36.
SHA-256: `c25cb58d8391b312976c6ecb2af69ebf3ce16d821628d16a84f85cc137b09934`.

- `npm run android:build`: passed using the workspace's JDK 21 and Android SDK 36.
- `npm run android:lint`: passed, zero errors. Remaining warnings/hint concern
  newer dependency/SDK versions, icon metadata, Kotlin conveniences and the
  recovery button's literal text. Versions follow the existing Android projects.
- `npm run lint` and `npm run build`: passed. All 124 image derivatives verified.
- Independently compared every one of the APK's 153 web assets with the generated
  bundle: byte-identical. No web service worker, research directories or original
  artwork archives are included.

## Runtime

A separate fresh API 37 Google Play emulator was used. Wi-Fi and mobile data were
disabled **before the APK's first launch**, and stayed disabled for these checks.

- First launch displayed the table, fonts and card art with no broken images.
- A player draft pick and an AI reply completed. Selecting Felix loaded the
  bundled `searchAi.worker` and completed an offline draft decision.
- Portrait (411 × 914 CSS pixels) and landscape (914 × 411) had no page overflow.
  Rotation retained the same JavaScript marker and player hand, proving the
  live WebView was preserved. Both rendered layouts were inspected.
- Back closed the menu and sheets; closing card inspection retained its underlying
  Collection sheet. Back at the table backgrounded the app; reopening retained
  its JavaScript marker and hand.
- Force-stopping and relaunching restored the saved player hand and Felix setting.
- The actual Copy rules button returned its Copied feedback through Android's
  clipboard bridge. `window.print()` opened Android's PrintActivity, and Back
  returned to the game. No physical print job was submitted.
- Editing the player name opened the native keyboard and reduced the game viewport
  to 411 × 578 without page overflow. Dismissing it restored the full viewport.
- Android reported the CRD window fullscreen and holding the screen-awake flag.
  The browser fullscreen button was absent and no service worker was installed.
- No CRD JavaScript errors or application crashes appeared in the runtime log.

The ordinary browser build was checked at 1360 × 900, 390 × 844 and 844 × 390:
Collection opened/closed, the normal fullscreen button remained available, and no
page overflow or JavaScript errors occurred. The Android web bundle was separately
served entirely from local intercepted assets with networking disabled at those
same sizes: launch, draft pick, saved-hand reload and Android-only controls passed.

Generated screenshots and probe results are under `build/verification/` (ignored).
The temporary test emulator was stopped after verification; the connected phone
and the other app's emulator were not modified. The shared CRD dev URL is
`http://127.0.0.1:5173/`.

Temporary AVD files remain under `build/emulator/`, with the stopped
`CRDWrapperChecks` profile in the user's Android AVD list. Automatic approval
review rejected their deletion with the reason "blocked by policy"; no deletion
was performed. These generated files are ignored by Git and outside the APK.

Physical devices, Android 9, native desktop windowing, cutout variations and live
online-room entry were not exercised. This is a development APK, not a Play Store
release or a public web deployment.
