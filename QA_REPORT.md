# OffTrack — Full QA Report

- **Branch:** `qa/full-test` (branched from `2c1bad49b745d0481e70ca3472c0dfcbd145fb14`; note: working tree also retains uncommitted bug-fix edits from earlier in this session across 16 files — no production files were modified during the QA pass itself)
- **Date:** 2026-12-14
- **Environments tested:** Node `v26.15.0` / npm `11.21.3` (Windows 11), Vitest `3.2.7`, TypeScript `5.9`, Vite `7.3.8`, Android Gradle (`JAVA_HOME` = Android Studio JBR, `ANDROID_HOME` = local Android SDK), Chromium WebView/Browser sandbox (`http://localhost:5173/` and `/sandbox`)

---

## 1. Summary

| Phase | Scope | Result | Passed / Failed / Blocked |
|---|---|---|---|
| **Phase 0** | Baseline (`npm ci`, `tsc`, `vitest`, `vite build`, `./gradlew test`, `./gradlew assembleDebug`) | **PASS** (with audit & chunk warnings) | Web: 26 files / 129 tests passed; Android: 6 suites / 45 tests passed; APK built (`12,363,530` bytes) |
| **Phase 1** | City rules matrix (`engine` + `domain`) | **FAIL** (6 bug checks failed) | `qaRulesMatrix.test.ts`: 19 passed, 6 failed |
| **Phase 2** | Browser QA (`/`, Dev tab, Demo, Mod calm, Azi, 5 viewports, `/sandbox`) | **FAIL** (Blocker 3D crash + console/a11y bugs) | 5 tabs + 20 demo steps + `/sandbox` verified; 2 React/R3F console errors + blank 3D crash after friend click |
| **Phase 3** | Android entry rules, `GuardStore`, `VisitWindowRules`, `AccessibilitySelfHeal`, `CityNumbers` | **PASS** (pure JVM) / **PARTIAL** (Android Context/Service untested on JVM) | `QaPhase3MatrixTest.kt`: 7 Phase 3 tests + 1 Phase 7 fuzz test passed (52/52 total Android tests) |
| **Phase 4** | Kotlin ↔ Web bridge contract (`androidBridge`, parsers, 10k scale, `onCardInfo`) | **FAIL** (2 bug checks failed) | `qaBridge.test.ts`: 4 passed, 2 failed (`O(N^2)` scale + night `onCardInfo`) |
| **Phase 5** | Friends / Supabase REST mock & `supabase/schema.sql` review | **PASS** (with 2 robustness/security notes) | `qaFriends.test.ts`: 4 passed, 0 failed |
| **Phase 6** | Security, privacy, `.text` reads, `npm audit`, bundle/APK size | **PARTIAL PASS** (findings noted) | Static scans + `npm audit` run; 1 `.text` read on reel author, 3 npm vulns (dev deps), 1.49 MB JS chunk |
| **Phase 7** | Chaos fuzzing (1000 city histories, 200×50 classifier sequences), 1y/10y scale, i18n | **FAIL** (1 scale test failed) | Web: 1 passed (1000-history fuzz), 1 failed (`t10Engine = 3358 ms > 1000 ms`); Kotlin fuzz: passed |

**Full Web Test Suite Totals (`apps/web`, `npm test`):** `30` test files (`27 passed | 3 failed`), `166` tests (`157 passed | 9 failed`), `tsc` exit 0.  
**Full Android Unit Test Totals (`apps/android`, `.\gradlew.bat test`):** `7` suites, `52` tests passed, `0` failed, `0` skipped.

### Release-Readiness Verdict: **NO-GO** (until Blocker & High bugs are resolved)
**Reasons:**
1. **Blocker (Web 3D crash):** Clicking a friend card in **Prieteni** to focus their island crashes the R3F/drei scene (`NotFoundError: Failed to execute 'removeChild' on 'Node'` + React concurrent root unmount error) and leaves **Oraș** as a blank beige screen until reload.
2. **High (Performance / WebView freeze):** Replaying history (`City.applySession` + `cityHistory`) is **$O(N^2)$**; even 2,500 sessions takes `~10.0 s` on desktop Node (`10,000` sessions > 60 s), which will freeze a mid-range Android WebView for heavy/long-term users.
3. **High (Wrong night countdown on Android card):** `onCardInfo` sends daytime minutes (`minutesToNextRuin`) even at night (23:00–05:00), telling the user `"Încă ~30 min"` instead of `"~15 min"`.
4. **Medium/Low data consistency & Android device verification:** Multiple domain edge cases (`nightSeconds` sub-minute crossing, `05:00` split mismatch, duplicate session double-counting in `todayStats`, unhandled `NaN` in `decision.at`), untranslated English Accessibility description in `strings.xml`, and real-device Instagram UI verification still pending.

---

## 2. Bugs

| ID | Severity | Area | Title |
|---|---|---|---|
| **BUG-01** | **Blocker** | Web / 3D Scene | Focusing a friend island from Prieteni crashes `<Canvas>` (`removeChild` `NotFoundError`) leaving Oraș blank |
| **BUG-02** | **High** | Engine / Domain | Quadratic $O(N^2)$ history replay freezes on 2.5k–10k sessions (`10,011 ms` for 2,500 sessions) |
| **BUG-03** | **High** | Web ↔ Android Bridge | `onCardInfo` (`minutesToNextRuin`) ignores 2× night rate (shows 30 min instead of 15 min at night) |
| **BUG-04** | **High** | Web / Hooks | `useReelsSessions` does not validate `event.detail` element shape (unlike `useDecisions`) |
| **BUG-05** | **Medium** | Web / Domain | `todayStats` double-counts duplicate sessions with identical `start`, while `City` deduplicates them |
| **BUG-06** | **Medium** | Web / Domain | Session crossing `05:00` is split by `todayStats` but attributed whole to `started_at` by `mornings()` |
| **BUG-07** | **Medium** | Web / Domain | `nightSeconds()` sub-minute sampling around `23:00`/`05:00` loses/gains up to 59 s |
| **BUG-08** | **Medium** | Web / Domain | Passing `NaN` in `decision.at` throws uncaught `RangeError: Invalid time value` in `DayBoundary.dayKey` |
| **BUG-09** | **Medium** | Web / Accessibility | Hidden `<CityScene>` behind other tabs remains in keyboard Tab order (5 null-box focus stops) |
| **BUG-10** | **Medium** | Web / Accessibility | Interactive HUD pills (`0/3`, `Prieteni`, `Acasă`, friend pins) are `< 44 px` tall (`25–37 px`) |
| **BUG-11** | **Low** | Web / Domain | Same-millisecond decisions (`leave` vs `calm`) and `replay` ties at `< 5` pts depend on array order |
| **BUG-12** | **Low** | Web / Domain | Seconds-scale timestamps (1970) inflate `trackedDays` and `streak` to `MAX_DAYS` (400) |
| **BUG-13** | **Low** | Web / Friends | `useFriends` polls every 5 s with no exponential backoff on `429`/`500` and `rest()` has no fetch timeout |
| **BUG-14** | **Low** | Web / Demo & Calm UI | Demo double-click briefly flashed built toast at step 3/20; non-numeric custom guard text falls back to preset; `> 240` keeps button enabled |
| **BUG-15** | **Low** | Android / i18n | `accessibility_service_description` in `strings.xml` is still in English |

### Detailed Bug Reports

#### BUG-01 (Blocker) — Focusing a friend island crashes `<Canvas>` (`removeChild` `NotFoundError`)
- **Reproduction:** Open `http://localhost:5173/` → **Dev** → enable **Prieteni de test** → open **Prieteni** → click **Andrei** (`onShow(id)` sets `focus = "test-andrei"` and `tab = "city"`).
- **Expected:** Camera glides to Andrei's island, showing detailed view (lamps, townsfolk) without errors.
- **Actual:** Browser console throws `Attempted to synchronously unmount a root while React was already rendering` (`chunk-EZA4UUOD.js:22098`) and `Uncaught NotFoundError: Failed to execute 'removeChild' on 'Node': The node to be removed is not a child of this node.` (`chunk-EZA4UUOD.js:17098`). Returning to **Oraș** renders a solid `#f6f4ec` blank background with no 3D canvas content.
- **Evidence:** Phase 2 browser console log + post-crash behavior on Oraș (`step_51`).
- **Likely cause:** `apps/web/src/scene/world/FriendIsland.tsx:58-65` conditionally unmounts drei `<Html>` (`{!detailed && <Html ...>}`) when `detailed` flips `false → true`, triggering synchronous React root unmount inside R3F commit, with no React ErrorBoundary around `<CityScene>` in `apps/web/src/pages/MainPage.tsx:120-131`.

#### BUG-02 (High) — Quadratic $O(N^2)$ history replay
- **Reproduction:** Call `offTrackModel("u", sessions, [], now)` with 2,500–10,000 sessions, or run `City.applySession` 3,650 times (`qaBridge.test.ts`, `qaChaos.test.ts`).
- **Expected:** 10,000 sessions / 10 years of history completes in `< 1–2 s` without blocking the UI thread.
- **Actual:** `2,500` sessions in `offTrackModel` took `10,011.28 ms` (10,000 sessions timed out `> 60 s`). Pure `City.applySession` for `3,650` days took `3,357.75 ms` (exceeding `1,000 ms`).
- **Evidence:** Vitest failures `BUG check: offTrackModel handles 10,000 sessions in < 2 s` and `measures engine vs offTrackModel on 365 days and 10 years of history`.
- **Likely cause:** `apps/web/src/engine/city.ts:8-11,63` clones the entire `state.applied` map via `Object.fromEntries(Object.entries(...))` on every `applySession`, and `apps/web/src/domain/cityFromReels.ts:162-184` (`cityHistory`) calls `views.create(next)` (which runs `SlotPlanner.plan`) twice per session.

#### BUG-03 (High) — `onCardInfo` ignores night 2× rate
- **Reproduction:** At `23:30` Bucharest time (`nightAt(now) === 1`), inspect `minutesToNextRuin(model.view)` passed to `AndroidBridge.onCardInfo` in `useOffTrack.ts:58`.
- **Expected:** `15` min (15 points × 1 min/point at night).
- **Actual:** Returns `30` min (uses `MIN_PER_POINT_DAY = 2` unconditionally).
- **Evidence:** Vitest failure `BUG check: minutesToNextRuin (used for Android onCardInfo) ignores night 2x rate` (`expected 30 to be 15`).
- **Likely cause:** `apps/web/src/domain/viewModels.ts:25-29` (`minutesToNextRuin`) has no `night` parameter and `apps/web/src/state/useOffTrack.ts:58` does not account for night hours when building `card`.

#### BUG-04 (High) — `useReelsSessions` lacks element validation
- **Reproduction:** Dispatch `new CustomEvent("reels-events", { detail: [null, { start: "bad" }] })`.
- **Expected:** Malformed elements are filtered out (matching `useDecisions.ts:5-11`).
- **Actual:** Only `Array.isArray(detail)` is checked; invalid elements enter state and propagate to `cityDay.ts` / `formatSession`.
- **Evidence:** Static code inspection.
- **Likely cause:** `apps/web/src/hooks/useReelsSessions.ts:35-38`.

#### BUG-05 (Medium) — Duplicate sessions double-counted in `todayStats`
- **Reproduction:** Pass `[{ start: t, end: t + 20*MIN }, { start: t, end: t + 20*MIN }]` to `offTrackModel`.
- **Expected:** City points (`10`) and today's Reels time (`1200 s` = 20 min) agree.
- **Actual:** `view.points` is `10` (deduplicated via `session_id = "reels-" + start`), while `today.reelsSec` is `2400` (40 min).
- **Evidence:** Vitest failure `BUG check: duplicate sessions with identical start in offTrackModel vs todayStats` (`expected 2400 to be 1200`).
- **Likely cause:** `apps/web/src/domain/cityDay.ts:70` maps `sessions` without deduplicating by `start`.

#### BUG-06 (Medium) — Session crossing `05:00` split in `todayStats` vs whole in `mornings()`
- **Reproduction:** Single session `04:50..05:10` (20 min total = 10 min before `05:00`, 10 min after `05:00`) following a heavy previous day (`60 pts`).
- **Expected:** Consistent classification of yesterday's day across `Azi` and `Oraș` morning repair.
- **Actual:** `todayStats` reports `10 min` yesterday (`< 15 min`, good day, `streak = 2`), while `mornings()` attributes all `20 min` (`1200 s >= 900 s`) to `started_at`'s day and repairs only `1/6` (`15 pts`) instead of `1/3` (`30 pts`).
- **Evidence:** Vitest failure `BUG check: session crossing 05:00 (04:50..05:10 = 20 min total) consistency between todayStats and mornings` (`expected 45 to be 30`).
- **Likely cause:** `apps/web/src/domain/cityFromReels.ts:122-123` buckets all `s.aimless_sec` under `days.dayKey(s.started_at)`.

#### BUG-07 (Medium) — `nightSeconds()` sub-minute boundary error
- **Reproduction:** Call `nightSeconds(22:59:30, 23:01:30)` (30 s day + 90 s night).
- **Expected:** `90` night seconds.
- **Actual:** `60` night seconds (`22:59:30..23:00:30` bucket is skipped because `isNight(22:59:30)` is `false`).
- **Evidence:** Vitest failure `BUG check: sub-minute boundary crossing 22:59:30..23:01:30` (`expected 60 to be 90`).
- **Likely cause:** `apps/web/src/domain/cityFromReels.ts:46-52` samples only at `t = startMs + k * 60_000`.

#### BUG-08 (Medium) — `NaN` in `decision.at` throws `RangeError`
- **Reproduction:** Call `offTrackModel("u", [], [{ at: NaN, kind: "leave" }], now)`.
- **Expected:** Invalid decision ignored or domain error handled cleanly.
- **Actual:** Throws uncaught `RangeError: Invalid time value` inside `Intl.DateTimeFormat.formatToParts(NaN)`.
- **Evidence:** Vitest failure `BUG check: NaN in decision.at crashes offTrackModel via DayBoundary.dayKey`.
- **Likely cause:** `apps/web/src/domain/cityFromReels.ts:14-21` (`countedDecisions`) does not filter `!Number.isFinite(d.at)`, passing `NaN` to `apps/web/src/engine/day-boundary.ts:18`.

#### BUG-09 (Medium) — Hidden `<CityScene>` remains keyboard-focusable behind active tabs
- **Reproduction:** On `Azi` tab, press `Tab` through the page.
- **Expected:** Focus moves only through visible tab controls and the `TabBar`.
- **Actual:** 5 zero-rect (`box: null`) focus stops appear between `Dev` and `Vezi statisticile`.
- **Evidence:** Phase 2 keyboard Tab order check on `Azi`.
- **Likely cause:** `apps/web/src/pages/MainPage.tsx:119` sets `aria-hidden={tab !== "city"}` on the `<CityScene>` wrapper without `inert`, leaving drei `<Html>` buttons focusable behind `z-30` sheets.

#### BUG-10 (Medium) — Touch targets `< 44 px` on **Oraș**
- **Reproduction:** Measure bounding boxes on **Oraș** at `390×844`.
- **Expected:** Interactive controls `>= 44 px` (`48 dp` in `ARCHITECTURE.md` §16).
- **Actual:** `0/3` pill (`65.8 × 35.5 px`), `Prieteni` pill (`91.2 × 35.5 px`), `Acasă` button (`81.8 × 37 px`), and floating friend pins (`~110 × 25 px`) are under `44 px` height.
- **Evidence:** Phase 2 layout & accessibility measurement.
- **Likely cause:** `apps/web/src/ui/CityHud.tsx:53`, `apps/web/src/pages/MainPage.tsx:144,160`, `apps/web/src/index.css:45`.

#### BUG-11 (Low) — Same-millisecond tie order sensitivity
- **Reproduction:** Call `offTrackModel` with `[{ at: t, kind: "leave" }, { at: t, kind: "calm" }]` vs reversed, or `replay` with `[reels@t, leave@t]` vs `[leave@t, reels@t]`.
- **Expected:** Deterministic result independent of input array order.
- **Actual:** `10` vs `15` points depending on array order.
- **Evidence:** Vitest failures `BUG check: same-millisecond decisions of different kind depend on input order` and `BUG check: replay order sensitivity when Reels and leave share exact started_at with < 5 pts`.
- **Likely cause:** `apps/web/src/domain/cityFromReels.ts:16,100` uses timestamp-only sort without tie-breaker.

#### BUG-12 (Low) — Seconds-scale timestamps inflate streak to 400 days
- **Reproduction:** Pass `start = 1_797_085_472` (1970-01-21) to `todayStats`.
- **Expected:** Implausible pre-epoch/seconds timestamp rejected or flagged.
- **Actual:** `trackedDays = 400`, `streak = 400`, `month` shows 28 green days.
- **Evidence:** `qaRulesMatrix.test.ts` (`BUG check: timestamps in seconds (1970) inflate trackedDays/streak to MAX_DAYS (400)`).
- **Likely cause:** `apps/web/src/domain/cityDay.ts:80-81` clamps span to `MAX_DAYS = 400` without minimum-date sanity check.

#### BUG-13 (Low) — `useFriends` has no backoff on `429`/`500` and no request timeout
- **Reproduction:** Return HTTP `429` or `500` from `/rest/v1/cities`.
- **Expected:** Exponential backoff and request timeout (`AbortController`).
- **Actual:** `useFriends` continues polling every `5_000 ms` unconditionally while tab is visible, and `fetch()` in `supabase.ts` has no `AbortSignal`.
- **Evidence:** Static review + `qaFriends.test.ts`.
- **Likely cause:** `apps/web/src/friends/useFriends.ts:75` and `apps/web/src/friends/supabase.ts:54-63`.

#### BUG-14 (Low) — Demo toast timing & custom calm-mode input quirks
- **Reproduction:** (a) Double-click **Următorul** rapidly from `pas 1/20` to `3/20`; (b) in **Mod calm**, type `"1".repeat(500)` or `"abc"` or `"241"` in **Altă durată**.
- **Expected:** (a) No built toast before `pas 4/20`; (b) invalid input disables **Pornește**, `> 240` rejected or flagged clearly.
- **Actual:** (a) `"Clădire nouă în oraș!"` toast briefly displayed at `pas 3/20` (`6/6 clădiri`, `2/3`); (b) `<input type="number">` discards `"abc"`/`"1".repeat(500)` leaving `custom === ""` so it silently falls back to the selected preset (`120 min`), and `"241"`/`"999999"` leave **Pornește** enabled (clamped to `240` min on start).
- **Evidence:** Phase 2 browser run (`GuardCard.tsx:14,52-65`).

#### BUG-15 (Low) — Untranslated Accessibility service description
- **Reproduction:** Inspect Android Settings → Accessibility → OffTrack.
- **Expected:** Romanian UI text (`ARCHITECTURE.md` header: `"UI language: Romanian"`).
- **Actual:** `"Detects when Instagram opens and can send you back out of the feed."` (English).
- **Evidence:** `apps/android/app/src/main/res/values/strings.xml:3`.

---

## 3. Spec vs Code Mismatches

| Topic | Spec (`ARCHITECTURE.md` / `README.md` / Prompt) | Code | Location |
|---|---|---|---|
| **Rollover formula** | `ARCHITECTURE.md` §5: `points = floor(points / 2)`; §1/§6: 1/3 good day, 1/6 heavy day | Engine `City.rollover` halves; app uses `domain/cityFromReels.ts` `mornings()` (1/3 vs 1/6) | `city.ts:69-78`, `cityFromReels.ts:118-136` |
| **Intervention threshold** | `ARCHITECTURE.md` §7: `> 75 s` (message/link), `> 180 s` (launcher) | Demo values: `10_000 ms` (Reels), `30_000 ms` (Feed) | `InstagramInterceptorService.kt:503-504` |
| **Calm mode on 1st DM reel** | Prompt Phase 3: "the first DM reel is free and swiping in a DM is blocked" | `guardOn = true` covers **even the first DM reel** (`Verdict.COVER`), matching `instagram-screens.md:34` & `DEMO.md:30` | `ReelsEntryClassifier.kt:69-74`, `ReelsEntryClassifierTest.kt:51` |
| **Explore / Search screen** | `ARCHITECTURE.md` §7: `reels/explore` counts after drift | `search_tab` maps to `Screen.SEARCH` (`NOT_COUNTED` unless after DM; covered by Mod calm) | `InstagramInterceptorService.kt:515`, `ReelsEntryClassifier.kt:76-77` |
| **Card & blocker wording** | `ARCHITECTURE.md` §7/§16: `"Ai terminat?"`, button `"Mod calm"`, blocker `"Modul calm e activ..."` + `"Ies din Instagram"` | `"Ai terminat cu feedul?"`, `"Mod calm · Alege timpul"`, blocker `"Mod calm activ până HH:MM. Mesajele rămân libere."` (only `"Du-mă la mesaje"`) | `Overlays.kt:135-151`, `GuardStore.kt:54` |
| **No streaks / no push notifications** | `ARCHITECTURE.md` §16 #5: "No badges, no streaks, no push notifications from OffTrack in the MVP" | Streaks (`StreakCard.tsx`) and Reels-detected notification (`notifyReelsDetected`) are implemented | `StreakCard.tsx:10`, `InstagramInterceptorService.kt:426-447` |
| **Android `NotificationListenerService` & `SessionTracker`** | `ARCHITECTURE.md` §7: `OffTrackNotificationListener`, `SessionTracker` with `EntrySource`/`Intent`/`SessionSummary` | Replaced by `InstagramInterceptorService` (`TYPE_NOTIFICATION_STATE_CHANGED` on `ig_direct*`) + `ReelsEventStore` `{start, end}` pairs | `InstagramInterceptorService.kt:134-138`, `ReelsEventStore.kt:8` |
| **App tabs & Android UI** | `ARCHITECTURE.md` §2/§7/§8: `Oraș · Azi · OffTrack`, Compose `CityScreen`/`TodayScreen`/`SettingsScreen` | Web tabs: `Oraș · Azi · Prieteni · Mod calm · Dev`; `MainActivity` is WebView-only (Compose `ui/theme/*` unused) | `MainPage.tsx:38-44`, `MainActivity.kt:24-73` |
| **Empty state text** | `ARCHITECTURE.md` §16: `"Nicio sesiune încă. Orașul tău e liniștit."` | `"Nicio vizită încă. Când intri pe Reels, apare aici."` | `TodayTab.tsx:122` |
| **Multiplayer removed vs present** | `ARCHITECTURE.md` §6/§11: "server was removed (no multiplayer for now)" | `src/friends/` + `supabase/schema.sql` + **Prieteni** tab actively implemented | `MainPage.tsx:41`, `supabase.ts`, `schema.sql` |
| **Unknown screen debounce comment** | `ReelsEntryClassifierTest.kt:86` test name says "ThreeSeconds" | Actual `UNKNOWN_AS_FEED_MS = 2_000L` (2 s) | `ReelsEntryClassifier.kt:101` |

---

## 4. Coverage Gaps Remaining

1. **Android Framework & Persistence Classes (no Robolectric / instrumentation run):**
   - `ReelsEventStore.kt` and `DecisionStore.kt`: corrupt/empty JSON recovery, 10k+ entries, concurrent writes across Service + Activity.
   - `InstagramInterceptorService.kt` lifecycle & `Overlays.kt`: `WindowManager.addView` / `removeView`, `screenOff` receiver, `LEAVE_AFTER_MS` / `LEAVE_GRACE_MS` timing, `SHOW_SCREEN_DEBUG` banner, `goToMessages()` node traversal.
   - `MainActivity.kt`: actual Android `WebView` + `@JavascriptInterface` (`AndroidBridge`), `onNewIntent(EXTRA_OPEN_GUARD)`, `POST_NOTIFICATIONS` Settings fallback.
2. **Browser / Web Environment:**
   - Raw `localStorage` JSON inspection via `page.evaluate` (blocked by browser sandbox), system **200% font scaling**, OS **dark mode** (web app is light-only `#FAF8F3`), **WebGL context lost/restored** simulation, and **FPS** profiling.
   - Live Supabase integration (anonymous signup/refresh, `add_friend` / `remove_friend` RPCs, RLS enforcement on real Postgres).
3. **Phase 6 Security / Privacy Findings:**
   - **Privacy `.text` read:** `InstagramInterceptorService.kt:169-170` reads `.text` on `REEL_AUTHOR_ID` (`clips_author_username`) to detect swipes in `DM_REEL_VIEWER` (`logScreen` hashes it via `reel?.hashCode()`, never persisted or sent). No DM message text or notification body is read.
   - **Secrets scan:** Only `apps/web/.env.example` contains `VITE_SUPABASE_URL` and placeholder `sb_publishable_...`. No `service_role` or real tokens in tracked files or git history.
   - **WebView security (`MainActivity.kt:54-70`):** `javaScriptEnabled = true`, `domStorageEnabled = true`, `WebViewAssetLoader` serves only APK assets at `https://appassets.androidplatform.net`, `shouldOverrideUrlLoading` blocks navigation away from `ASSET_HOST`. `allowFileAccess` / `allowContentAccess` remain at Android defaults (`true` on minSdk 24–29 unless explicitly disabled; `mixedContentMode` not explicitly set to `MIXED_CONTENT_NEVER_ALLOW`).
   - **Exported components (`AndroidManifest.xml:23-56`):** `MainActivity` (`exported=true`, `MAIN/LAUNCHER`), `InstagramInterceptorService` (`exported=true`, guarded by `BIND_ACCESSIBILITY_SERVICE`), `BootReceiver` (`exported=false`).
   - **`npm audit`:** 3 dev-dependency vulnerabilities (`@vitest/mocker` moderate, `tinypool` critical, `vitest` critical); 0 runtime dependency vulnerabilities reported.
   - **Bundle / APK size:** `apps/web/dist/assets/index-CHjZwKIN.js` = `1,491,610` bytes (`440.27 kB` gzip; triggers Vite >500 kB warning due to bundled Three.js/drei/leva); `index-BVEAZ4y4.css` = `29,045` bytes; `app-debug.apk` = `12,363,530` bytes.
   - **`supabase/schema.sql` RLS:** RLS enabled on `cities` and `friends`; column grants exclude `friend_code`; `add_friend` creates mutual friendship immediately on 6-hex-char code (`16^6 = 16.7M` space, relies on Supabase rate limiting against brute-force).

---

## 5. New Tests Added

| File | Phase | Command | Result |
|---|---|---|---|
| `apps/web/src/domain/qaRulesMatrix.test.ts` | Phase 1 | `cd apps/web && npx vitest run src/domain/qaRulesMatrix.test.ts` | 19 passed, 6 failed (bug checks) |
| `apps/web/src/app/qaBridge.test.ts` | Phase 4 | `cd apps/web && npx vitest run src/app/qaBridge.test.ts` | 4 passed, 2 failed (bug checks) |
| `apps/web/src/friends/qaFriends.test.ts` | Phase 5 | `cd apps/web && npx vitest run src/friends/qaFriends.test.ts` | 4 passed, 0 failed |
| `apps/web/src/engine/__tests__/qaChaos.test.ts` | Phase 7 | `cd apps/web && npx vitest run src/engine/__tests__/qaChaos.test.ts` | 1 passed (1000 fuzz), 1 failed (10y perf) |
| `apps/android/app/src/test/java/com/watermelonwere/offtrack/QaPhase3MatrixTest.kt` | Phase 3 & 7 | `cd apps/android && ./gradlew test --tests com.watermelonwere.offtrack.QaPhase3MatrixTest` | 8 passed, 0 failed |

Full suite commands:
- Web: `cd apps/web && npm run typecheck && npm test && npm run build`
- Android: `cd apps/android && ./gradlew test assembleDebug`

---

## 6. Manual Device Checklist

- [ ] **Clean install & package conflict:** Uninstall any older `com.example.testaccessibilitycurrentscreen` or Busola APK before installing `app-debug.apk`; verify `"Ai terminat?"` never renders twice.
- [ ] **Onboarding & permissions (< 60 s):** First launch → grant Accessibility (check restricted-settings flow on Android 13+ if sideloaded) → grant `POST_NOTIFICATIONS` (also test denying twice to confirm Settings fallback).
- [ ] **Two physical devices / targets:** Test on both an emulator (Pixel / Android 14–15) and a **Samsung Galaxy S24** (One UI, where RecyclerView/modals may yield `unknown` screens) across Instagram 458+:
  - [ ] DM notification → DM thread → 1st DM reel (free) → swipe to 2nd DM reel (counts after 10 s → card).
  - [ ] DM list/thread → Feed / Reels tab (one-time 3 s warning, then counts; 10 s card on Reels, 30 s on Feed).
  - [ ] Card actions: **Gata, ies** (Home + `-5` pts + `1/3`), **Mod calm · Alege timpul** (opens Mod calm tab), **Mai stau 10 min** (holds 10 min across tab switches and leaving/returning to Instagram).
  - [ ] Calm mode: blocks feed/search/profile/Reels/DM reel, leaves DM list & DM threads free; **Du-mă la mesaje** navigates to DMs; survives closing Instagram & device reboot; counts 1 `"calm"` decision on expiry.
- [ ] **Lifecycle & chaos on device:**
  - [ ] Switch from Instagram (while card, Mod calm blocker, or 3 s warning is visible) directly into **OffTrack** via Recents/launcher — confirm overlays clear and session closes.
  - [ ] Lock screen (`ACTION_SCREEN_OFF`) during active Reels visit — confirm session closes immediately.
  - [ ] Split-screen / Picture-in-Picture with Instagram + another app; force-stop Instagram mid-visit; toggle Battery Saver.
- [ ] **Clock, rollover & timezone:**
  - [ ] Set device clock to `23:30` (verify 2× night points + night sky/lamps; note BUG-03 card text will still say `30 min`).
  - [ ] Set device clock to `04:50` and cross `05:00` (verify morning 1/3 or 1/6 repair).
  - [ ] Change timezone and test DST boundaries.
- [ ] **Service off & self-heal:** Turn off OffTrack in Accessibility Settings → verify red `"OffTrack e oprită"` card appears on all tabs; optionally grant `WRITE_SECURE_SETTINGS` via `adb` and verify `AccessibilitySelfHeal` re-enables on `onResume` / reboot.
- [ ] **Friends & airplane mode:** Enable airplane mode with **Prieteni** configured (with `.env.local`) — confirm no crash, local city intact, and sync resumes when online.
- [ ] **System accessibility:** Test Android system font scale `200%` and system dark theme across WebView tabs and native overlays.

---

## 7. Post-fix Re-verification

Following the fixes applied on `qa/full-test`:
- **Fixed:** BUG-01 (`WorldHtml` replacing `@react-three/drei` `<Html>` + `SceneErrorBoundary`), BUG-02 (`City` 16-way persistent trie + `summary()`/`withPoints()` + cached `DayBoundary` formatter + `cityHistory` change-only `SlotPlanner`), BUG-03 (`minutesToNextRuin` night 2× rate in `onCardInfo`, `CityHud`, `RulesSheet`), BUG-04 (`parseReelsSessions` validation), BUG-05 (`todayStats` session deduplication by `start`), BUG-06 (`mornings()` proportional `05:00` split), BUG-07 (exact `nightSeconds` interval overlap), BUG-08 (`NaN` filtering in `countedDecisions` & `testDecisions`), BUG-09 (`inert` on hidden `<CityScene>`), BUG-10 (`>= 44 px` tap targets on Oraș HUD/friend pins), BUG-11 (deterministic tie-break sorting), BUG-12 (seconds-scale timestamp guard in `todayStats`), BUG-13 (`useFriends` exponential backoff + `supabase.ts` fetch timeout), BUG-15 (`strings.xml` Romanian description).
- **Web verification:** `npm run typecheck` (0 errors), `npm test` (**30 files, 167/167 passed**), `npm run build` (0 errors).
- **Android verification:** `.\gradlew.bat test assembleDebug` (**7 suites, 52/52 passed**, APK built).
- **Browser verification (`http://localhost:5173/`, `390×844`):** Friends 3D focus (**Andrei**, **Maria**, overview map, **Acasă**) renders cleanly with **0 console errors**, all measured tap targets `44 px`, and `inert` eliminates hidden focus stops on **Azi**.
