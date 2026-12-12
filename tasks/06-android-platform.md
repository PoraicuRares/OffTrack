# Lane 06 — android-platform (`platform/`, `presentation/`, `di/`)

**Owns:** `…/busola/platform/**`, `…/busola/presentation/**`, `…/busola/di/**`, `AndroidManifest.xml`, `res/**`,
`apps/android/docs/**`, `MainActivity`/`BusolaApplication` bodies (`…` = `apps/android/app/src/main/java/ro/hermes/busola`).
**Spec:** ARCHITECTURE §7 (items 1, 2, 3, 5, 6, 8), §14 (android platform/presentation), §16 (all Android screens).
**Depends on:** `android-core` M1 for code (Gradle + domain signatures). Rules stay in `domain/` — none here.

## M0 — Screen signatures (no code, start now with a phone)
- [ ] With `adb shell uiautomator dump`, record Instagram view ids / content-descriptions for DM, Feed, Reels,
      Explore, Search, Profile, Post. Save the notes in `apps/android/docs/instagram-screens.md`.

## M1 — Sensing
- [ ] `BusolaNotificationListener` + `NotificationClickRegistry`
- [ ] `BusolaAccessibilityService` (config from §7) + `ScreenClassifier` / `InstagramScreenClassifier` (the only place with heuristics)
- [ ] `di/AppContainer`; Debug card shows foreground app, screen, intent, drifted, aimless seconds

## M2 — Interventions
- [ ] `InterventionOverlayController` ("Ai terminat?" card, §16 layout + copy)
- [ ] `CalmBlockerController` ("Paza", **Du-mă la mesaje** via `ACTION_CLICK`, fallback back)

## M3 — App screens
- [ ] Onboarding (3 steps, permission checklist with live status), Orașul (WebView on the bundled web build),
      Azi (timeline), Setări (grouped, Debug collapsed)
- [ ] `WebBridge`: `AndroidBridge` (`onAppReady`, AGENTS.md §4, plus `onCityChanged`); sends `busola-session` snapshots to the page (ARCHITECTURE §6); `window.updateCity` stays optional
- [ ] §16 UX acceptance checks on a real phone (font scale 200 %, dark theme, 360 dp width)
- [ ] Demo flows 2 and 3 (§10) end to end in the app
