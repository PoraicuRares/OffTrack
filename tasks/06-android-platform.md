# Lane 06 — android-platform (`platform/`, `presentation/`, `di/`)

**Owns:** `…/offtrack/platform/**`, `…/offtrack/presentation/**`, `…/offtrack/di/**`, `AndroidManifest.xml`, `res/**`,
`apps/android/docs/**`, `MainActivity`/`OffTrackApplication` bodies (`…` = `apps/android/app/src/main/java/com/watermelonwere/offtrack`).
**Spec:** ARCHITECTURE §7 (items 1, 2, 3, 5, 6, 8), §14 (android platform/presentation), §16 (all Android screens).
**Depends on:** `android-core` M1 for code (Gradle + domain signatures). Rules stay in `domain/` — none here.

## M0 — Screen signatures (no code, start now with a phone)
- [x] With `adb shell uiautomator dump`, record Instagram view ids / content-descriptions for DM, Feed, Reels,
      Explore, Search, Profile, Post. Save the notes in `apps/android/docs/instagram-screens.md`.
      Done for Instagram 458 (feed, DM list/thread, Reels tab, feed reel, shared reel); Explore/Search/Profile/Post
      still to record.

## M1 — Sensing
- [ ] `OffTrackNotificationListener` + `NotificationClickRegistry`
- [ ] `OffTrackAccessibilityService` (config from §7) + `ScreenClassifier` / `InstagramScreenClassifier` (the only place with heuristics)
- [ ] `di/AppContainer`; Debug card shows foreground app, screen, intent, drifted, aimless seconds

## M2 — Interventions
- [~] `InterventionOverlayController` ("Ai terminat?" card, §16 layout + copy) — `Overlays.showIntervention`, shown after 75 s of one Reels visit; **written without a compiler, not tried on a phone**
- [~] `CalmBlockerController` ("Paza", **Du-mă la mesaje** via `ACTION_CLICK`, fallback back) — `Overlays.showCalm`; calm stops recording Reels time and ends when the user leaves Instagram; **not tried on a phone**

## M3 — App screens
- [ ] Onboarding (3 steps, permission checklist with live status), Orașul (WebView on the bundled web build),
      Azi (timeline), Setări (grouped, Debug collapsed)
- [~] `WebBridge`: `AndroidBridge.onCityChanged` → `CityNumbers`; `MainActivity` also sends `offtrack-decisions` from `DecisionStore` (ARCHITECTURE §6); `window.updateCity` stays optional. Not tried on a phone
- [ ] §16 UX acceptance checks on a real phone (font scale 200 %, dark theme, 360 dp width)
- [ ] Demo flows 2 and 3 (§10) end to end in the app

## Notes (intervention + calm, branch `android-platform/intervention`)
- Files: `Overlays.kt` (two accessibility overlays built in code), `DecisionStore.kt`, `CityNumbers.kt`, changes in `InstagramInterceptorService.kt` and `MainActivity.kt`.
- Simplification: no entry-source / intent detection yet, so "drift" is simply **75 s in one Reels visit**. "Mai stau 10 min" asks once more after 10 minutes if the visit goes on.
- To check on a phone: the card appears after 75 s; **Gata, ies** goes home and adds a decision; **Mod calm** covers Reels, **Du-mă la mesaje** opens the DM tab (the `direct_tab` id may differ between Instagram versions); leaving Instagram turns calm off; the city in the app shows the decisions after reopening it.

## Notes (reels from the feed and from DMs, branch `android-platform/reel-viewer`)
- `Screen.REELS_VIEWER`: any `clips_viewer_view_pager` that is not a DM reel counts at once, like the Reels tab.
  Before, only the dedicated tab counted, so a reel tapped on the feed scrolled untracked.
- Tested on a Galaxy S721B, Instagram 458.0.0.58.163: feed reel, Reels tab and a shared reel (counted from the
  second one) all record a session; ids in `apps/android/docs/instagram-screens.md`.
- Shortcut: the DM reel still needs `clips_author_username` to see a swipe; without it the whole DM visit counts as
  one reel (allowed) until the viewer restarts.

## Notes (one visit = one interval, branch `android-platform/visit-lifecycle`)
- Bug: one continuous scroll was stored as 15 sessions of 30–60 s. Cause: every non-Instagram window closed the
  visit. On a Galaxy S721B the launcher (`com.sec.android.app.launcher`) sends window changes while Instagram is
  still on screen, and the volume panel / notification shade are `com.android.systemui` windows.
- Fix: `VisitWindowRules.kt` (pure, tested in `VisitWindowRulesTest`) says which windows only draw over Instagram;
  the service now decides by the **active** window (`rootInActiveWindow`) instead of the event package, and ends a
  visit only after `LEAVE_AFTER_MS` (1.5 s) without Instagram coming back — same pattern as `ShortVideoService`.
  `ACTION_SCREEN_OFF` now ends the visit (a lock would otherwise leave the interval open, since System UI no longer
  ends it). New log line `window left: <package>` for `adb logcat -s InstagramInterceptor`.
- Tested on a Galaxy S721B, Instagram 458: volume keys, notification shade, lock and Home all behave; a 35 s scroll
  is one entry (48.2 s incl. the app being open). Details in `apps/android/docs/instagram-screens.md`.
- Old fragmented sessions stay in the store. (The TikTok / Facebook / YouTube services were removed: Instagram only.)

## Notes (screen debug banner)
- `InstagramInterceptorService` shows every screen change, not every Android Activity: `MainTabActivity` holds Home,
  Reels, Search and Profile alike, and `ModalActivity` holds several sheets. The banner shows the detected screen and
  the Instagram id behind it (`feed` / `feed_tab`, `comments` / `layout_comment_thread_edittext_multiline`, …), or
  `unknown` + the window class when nothing matched. Table and full ids: `apps/android/docs/instagram-screens.md`.
- `ReelsEntryClassifier.Screen` gained `FEED`, `DM_LIST`, `SEARCH`, `PROFILE` instead of one `OTHER_TAB`; counting is
  unchanged (only `REELS_TAB`, `REELS_VIEWER` and the swiped DM reel count). Comments are detected for the banner only,
  so the comments sheet keeps a Reels visit open as before.
- Toasts were dropped: Android blocks them above a per-app quota (`NotificationService: … above allowed toast quota`),
  which is why chats were announced only sometimes. `Overlays.showDebug/hideDebug` draw a small accessibility overlay
  instead — replaced in place, no quota, not focusable, taps pass through; it is hidden on leaving Instagram and on
  service stop, and `VisitWindowRules.isOverlay` counts it as an overlay so it never splits a visit.
- The debug banner is temporary: delete `showScreen`/`commentComposerId`/`showDebug` when the screen rules are settled.
  Verified on a Galaxy S721B: DM chat → `dm_thread` always, reels → `reels_tab` with the session still open, 0 quota
  messages.
- The banner is now off for the demo (`SHOW_SCREEN_DEBUG = false` in `InstagramInterceptorService`): one early return in
  `showScreen`, the detection and logcat lines stay. Flip the flag back to `true` when tuning the screen rules.

## Notes (entry rules: normal, from messages, calm)
- `ReelsEntryClassifier` is the state machine (rules in `apps/android/docs/instagram-screens.md`); new verdict
  `WARN_THEN_COUNT`, `Overlays.showWarning` (3 s). Reels tab now needs the visible viewer; the tab-click shortcut is gone.
- Late or missing overlays: the debug banner's tree walk per event put the service up to 11 s behind. Fixed with one
  id lookup and one check per burst of events.
- Differs from ARCHITECTURE §7 (for `lead`): after messages, all non-DM screens count.
- Tried on a Pixel 7 emulator (Instagram 458): warning, 10 s card, calm cover on Reels and on a DM swipe.
  Seen once: the service stopped for about a minute on an emulator with no free swap; not explained.
- Fixed notification DM → top-left Back → Home staying `unknown` / `RecyclerView`: visible `main_feed_action_bar` is now
  a Feed fallback when no tab is recognised. Verified on the Galaxy S721B: warning and counting start without scrolling.
- Self-heal (`AccessibilitySelfHeal`, `BootReceiver`, card "OffTrack e oprită" in `ui/ServiceOffCard.tsx`): needs
  `adb shell pm grant … WRITE_SECURE_SETTINGS`. Unit tests only, not tried on a phone.
