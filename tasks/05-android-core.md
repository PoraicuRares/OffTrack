# Lane 05 — android-core (Gradle + `domain/` + `data/`)

**Owns:** `apps/android/` Gradle files (`settings.gradle.kts`, `build.gradle.kts`, `gradle/`, `app/build.gradle.kts`),
`…/busola/domain/**`, `…/busola/data/**` and their tests (`…` = `apps/android/app/src/main/java/ro/hermes/busola`).
**Spec:** ARCHITECTURE §7 (items 2, 4, 7), §13, §14 (android domain/data), §15 specs 15–22.
**Provides to `android-platform`:** `SessionTracker` + `SessionTrackerListener`, `EntrySourceResolver`,
`SessionRepository`, `SettingsRepository`, `domain/model/*`. Freeze their public signatures in M1.

## M1 — Skeleton (unblocks android-platform — merge fast)
- [ ] Gradle project: Kotlin, minSdk 26, targetSdk 35, Compose, OkHttp, kotlinx.serialization, DataStore, ktlint, detekt
- [ ] Empty `MainActivity` + `BusolaApplication` placeholders so the app builds (platform lane fills them)
- [ ] `domain/model/*` mirroring `types.ts` (snake_case JSON), `Clock`, `BusolaConfig`
- [ ] Public signatures of `SessionTracker`, `SessionTrackerListener`, `SessionRepository` (bodies may be TODO)

## M2 — Domain (JVM tests, fake clock, coverage ≥ 90 %)
- [ ] `EntrySourceResolver`, `IntentMapper`, `DefaultDriftPolicy`, `NightSplitter`
- [ ] `SessionTracker` — specs 15–22 as tests with the same names

## M3 — Data
- [ ] `RemoteSessionRepository` (OkHttp `POST /api/sessions`, offline queue retry 10 s, keeps last `CityView`)
- [ ] `SettingsRepository` (DataStore: server URL, user id, display name) + `POST /api/users`
