# Lane 05 — android-core (Gradle + `domain/` + `data/`)

**Owns:** `apps/android/` Gradle files (`settings.gradle.kts`, `build.gradle.kts`, `gradle/`, `app/build.gradle.kts`),
`…/offtrack/domain/**`, `…/offtrack/data/**` and their tests (`…` = `apps/android/app/src/main/java/com/watermelonwere/offtrack`).
**Spec:** ARCHITECTURE §7 (items 2, 4, 7), §13, §14 (android domain/data), §15 specs 15–22.
**Provides to `android-platform`:** `SessionTracker` + `SessionTrackerListener`, `EntrySourceResolver`,
`SessionRepository`, `SettingsRepository`, `domain/model/*`. Freeze their public signatures in M1.

## M1 — Skeleton (unblocks android-platform — merge fast)
- [ ] Gradle project: Kotlin, minSdk 26, targetSdk 35, Compose, OkHttp, kotlinx.serialization, DataStore, ktlint, detekt
- [ ] Empty `MainActivity` + `OffTrackApplication` placeholders so the app builds (platform lane fills them)
- [ ] `domain/model/*` mirroring `types.ts` (snake_case JSON), `Clock`, `OffTrackConfig`
- [ ] Public signatures of `SessionTracker`, `SessionTrackerListener`, `SessionRepository` (bodies may be TODO)

## M2 — Domain (JVM tests, fake clock, coverage ≥ 90 %)
- [ ] `EntrySourceResolver`, `IntentMapper`, `DefaultDriftPolicy`, `NightSplitter`
- [ ] `SessionTracker` — specs 15–22 as tests with the same names

## M3 — Data
- [ ] `LocalSessionRepository` (on-phone store, `listByDay`; hands snapshots to the `WebBridge`; keeps the last `onCityChanged` numbers)
- [ ] `SettingsRepository` (DataStore: user id, display name)
