# OffTrack — MVP Architecture (build spec for AI agents)

> Hermes Hackathon 2026 · theme "Digital wellbeing".
> Pitch: **"Orașul tău se strică doar când telefonul te fură de la ce voiai să faci."**
> UI language: **Romanian**. Code, comments, commit messages: English.

This document is the single source of truth. Build exactly this. Anything not described here is out of scope
for the MVP. If something is ambiguous, choose the simplest option that keeps the demo working and leave a
`// TODO(post-mvp):` comment.

---

## 1. Product in one minute

**OffTrack** (Android) notices *how* you opened **Instagram** (from a message notification, from a link, or
from reflex) and *where* you end up (DMs vs Reels/Explore). If you drift away from what you came for, it asks
once: **"Ai terminat?"** with 3 buttons: **Gata, ies** / **Mai stau 10 min** / **Mod calm**.
**Mod calm** covers Reels and Explore until you leave the app.

**Scope: Instagram only** (Android app `com.instagram.android`). Other apps are roadmap.

**Orașul** (web, 3D, shown inside the app) is a small low-poly hex city:
- drifting (aimless time) earns **points**; every 15 points (30 min by day, 15 at night) knocks one building into **ruins**;
- every morning at 05:00 the city repairs: **a third of the buildings** after a good day (under 15 min of Reels, or no data), **a sixth** after a heavier day (at least 1) (`REPAIR_AFTER_*`, `domain/cityFromReels.ts`; the engine's own halving rollover is no longer used by the app);
- a good decision counts **at most once per 30 min** (no farming buildings with quick in-and-out visits);
- every **3 good decisions** ("Gata, ies" or "Mod calm") build a **new building** on an empty hex.

Normal, on-purpose use never changes the city. Only drifting does.

---

## 2. System overview

```
┌──────────────────────── Android phone (Kotlin) ────────────────────────┐
│ NotificationListener → entry source                                     │
│ AccessibilityService → current app + screen                             │
│ SessionTracker (pure Kotlin) → drift, aimless seconds                   │
│ Overlay "Ai terminat?" + Calm blocker                                   │
│ MainActivity: WebView(city) · Azi · Setări                              │
│        │ SessionSummary snapshots (JS bridge)      ▲ city numbers       │
│        ▼                                           │                    │
│ ┌──────────────────────────────────────────────────┴───────────────┐    │
│ │ apps/web build, bundled in the app assets (Vite + React + R3F)   │    │
│ │ engine (apps/web/src/engine) computes the city locally           │    │
│ │ tabs: Oraș · Azi · OffTrack (+ Dev while testing)                  │    │
│ └──────────────────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────────┘
```

**The city runs on the phone; the only server is optional multiplayer** (Supabase: anonymous accounts, each city's drawing numbers, friendships; `supabase/schema.sql`, `src/friends/`). Without it everything still works. The same web build also runs in
any browser (`npm run dev`); there the Dev tab feeds test data through the same rules.

**Privacy by design (say it in the pitch, keep it true in code):** nothing leaves the phone, there is no backend.
Raw screen events are reduced on the phone to one summary per session (app, entry source, seconds on purpose /
aimless, button pressed). Notification text is never read beyond what is needed locally.

---

## 3. Repository layout (npm, one package per app — no workspaces)

```
OffTrack/
├─ ARCHITECTURE.md           # this file
├─ AGENTS.md / CLAUDE.md     # rules for AI agents + multi-agent workflow
├─ tasks/                    # one task file per parallel agent lane (see AGENTS.md §3)
├─ docs/                     # PITCH.md, CITY-3D-BRIEF.md, DEMO.md (Romanian)
├─ apps/web/                 # Vite + React + TS + @react-three/fiber + drei (npm)
│  ├─ src/engine/            # PURE TypeScript: types, city rules, simulator. No I/O, no React.
│  │  ├─ types.ts / constants.ts   # frozen contracts (§4/§5)
│  │  ├─ city.ts, slot-planner.ts, city-view-factory.ts, simulator.ts, …
│  │  └─ __tests__/*.test.ts       # vitest
│  ├─ src/scene/             # the 3D city (§8, see src/scene/README.md)
│  ├─ src/hooks/             # useReelsSessions (WebView ↔ Kotlin, AGENTS.md §4)
│  └─ src/main.tsx
└─ apps/android/             # Android Studio project
```

The engine is imported as `@offtrack/engine`: a Vite + tsconfig alias to `apps/web/src/engine/index.ts`.
Scripts (run inside `apps/web`; no eslint/prettier, no CI workflow):
```
npm install
npm run dev        # web dev server on :5173 (/ = the app with its tabs, /sandbox = scene dev panel)
npm run typecheck  # tsc
npm test           # vitest (engine + scene)
npm run build      # web → apps/web/dist
```

---

## 4. Shared contracts (`apps/web/src/engine/types.ts`)

Field names are identical in TypeScript and the Kotlin JSON. **snake_case** in JSON.

```ts
export type AppId = "instagram";            // MVP: Instagram only
export type EntrySource = "notification" | "link" | "launcher";
export type Intent = "message" | "link" | "none";
export type Response = "leave" | "snooze10" | "calm" | null;

/** Sent by the phone. Upserted by session_id: the phone re-sends the running totals
 *  every 30 s while the session is drifted, and once more at the end. */
export interface SessionSummary {
  session_id: string;          // uuid generated on the phone
  user_id: string;
  app: AppId;
  started_at: number;          // unix ms
  updated_at: number;          // unix ms
  ended: boolean;
  entry_source: EntrySource;
  intent: Intent;
  on_purpose_sec: number;
  aimless_sec: number;         // total aimless seconds (day + night)
  night_aimless_sec: number;   // part of aimless_sec that happened 23:00–05:00 local
  drifted: boolean;
  response: Response;          // button pressed on "Ai terminat?" (null if none / not shown)
}

export interface CityState {
  user_id: string;
  points: number;              // 0 .. buildings_total * POINTS_PER_RUIN
  buildings_total: number;     // START_BUILDINGS .. MAX_SLOTS, never decreases
  decisions_progress: number;  // 0 .. DECISIONS_PER_BUILDING - 1
  last_rollover_day: string;   // "YYYY-MM-DD" (Europe/Bucharest, day starts at 05:00)
  applied: Record<string, { points: number; decision_counted: boolean }>; // per session_id, for idempotent upserts
}

export type SlotState = "empty" | "intact" | "ruin";

export interface SlotView {
  index: number;               // 0 .. MAX_SLOTS - 1
  q: number; r: number;        // axial hex coordinates
  state: SlotState;
  seed: number;                // fixed per slot and user: the scene picks type, skin, ruin style from it (§8)
  level: number;               // 0 .. MAX_LEVEL: how developed the building is (older = more developed)
  damage: number;              // 0 .. MAX_DAMAGE: 0 whole, 1..RUIN_DAMAGE-1 cracked, RUIN_DAMAGE.. a ruin's stage
}

/** What the web renders. Derived from CityState, never stored. */
export interface CityView {
  user_id: string;
  points: number;
  buildings_total: number;
  ruins: number;
  decisions_progress: number;  // show as "Clădirea următoare: {n}/3 decizii"
  health: number;              // 0..100 = round(100 * (1 - ruins / buildings_total))
  slots: SlotView[];
}

export type WsMessage =
  | { type: "city"; data: CityView }
  | { type: "event"; data: { kind: "ruin" | "rebuilt" | "built" | "drift" | "leave" | "calm"; text: string } }
  | { type: "demo_progress"; data: { day: number; days: number; profile: string } };
```

---

## 5. City rules (`apps/web/src/engine/constants.ts` + `city.ts`)

```ts
export const START_BUILDINGS = 6;
export const MAX_SLOTS = 61;                 // center hex + 4 rings; the city grows ring by ring
export const MIN_PER_POINT_DAY = 2;          // 2 aimless minutes = 1 point
export const MIN_PER_POINT_NIGHT = 1;        // 23:00–05:00: 1 aimless minute = 1 point
export const LEAVE_BONUS = 5;                // "Gata, ies" removes 5 points
export const POINTS_PER_RUIN = 15;
export const DECISIONS_PER_BUILDING = 3;
export const DAY_START_HOUR = 5;             // rollover at 05:00 Europe/Bucharest
export const TZ = "Europe/Bucharest";
export const MAX_DAMAGE = 15;                // damage stages: 0 = untouched .. 15 = flattened
export const RUIN_DAMAGE = 10;               // ruins sit at 10..15; the next building to fall cracks 0..9
export const MAX_LEVEL = 3;                  // buildings develop 0..3 as the city grows around them
export const LEVEL_EVERY = 4;                // +1 level for every 4 buildings built after this one
```

Rules (fully unit-tested; implemented by the classes in §14, e.g. `City`, `PointsPolicy`, `SlotPlanner`):

1. `newCity(user_id): CityState` → points 0, buildings_total 6, progress 0.
2. `sessionPoints(s): number` = `dayAimlessMin / 2 + nightAimlessMin / 1` (not rounded, so short visits add up) where
   `dayAimlessMin = (aimless_sec - night_aimless_sec) / 60`, `nightAimlessMin = night_aimless_sec / 60`.
3. `applySession(city, s): CityState` — **idempotent upsert**:
   - `delta = sessionPoints(s) - (city.applied[s.session_id]?.points ?? 0)`; `points += delta`.
   - If `s.response === "leave"` and the decision was not yet counted: `points -= LEAVE_BONUS`.
   - If `s.response` is `"leave"` or `"calm"` and not yet counted: `decisions_progress += 1`; when it reaches 3 →
     `decisions_progress = 0`, `buildings_total = min(MAX_SLOTS, buildings_total + 1)`. Mark `decision_counted`.
   - `"snooze10"` changes nothing. On-purpose time changes nothing.
   - Clamp `points` to `[0, buildings_total * POINTS_PER_RUIN]`.
   - Note: "Mod calm" stops aimless time on the phone (Reels are covered), so the engine needs no extra logic.
4. `rollover(city, now): CityState` — for every day boundary (05:00 local) crossed since `last_rollover_day`:
   `points = floor(points / 2)`. Called lazily on every read/write and by the demo simulator.
5. `ruins(city) = min(buildings_total, floor(points / POINTS_PER_RUIN))`.
6. `toView(city): CityView` (`CityViewFactory` + `SlotPlanner`):
   - Slot coordinates: index 0 = (0,0), then ring 1 (6 hexes), ring 2 (12), ring 3 (18), ring 4 (24), axial order.
   - Every slot gets a **seed** drawn from the user's seeded PRNG (mulberry32 of a string hash), fixed forever.
   - Build order = ring by ring, shuffled **inside each ring** by the same PRNG: the city grows outwards, organic
     but stable. Occupied slots = the first `buildings_total` of that order.
   - Ruined slots = the **oldest** `ruins` occupied slots (build order), except that the plaza at the centre falls
     last; a building added by good decisions stands where its scaffolding was and the ruins stay put.
   - `level = min(MAX_LEVEL, floor((built - 1 - order) / LEVEL_EVERY))`: older buildings are more developed.
   - `damage`: a ruin gets a stage `RUIN_DAMAGE..MAX_DAMAGE` from its own seed (fixed); the next intact building
     to fall (next in that order) cracks `floor((points % POINTS_PER_RUIN) / POINTS_PER_RUIN * RUIN_DAMAGE)`; the others are 0.

Tests (vitest) must cover: idempotent re-send of the same summary, leave bonus counted once, 3 decisions → new
building, points clamp, rollover halves once per day, `toView` deterministic for the same user, and the scenario
"2 h aimless day 1 → 60 pts (6 ruins of 6), next morning 30 pts (3 ruins)".

### Simulator (`simulator.ts`)
`simulate(profile, days, seed): Array<{ day: number; sessions: SessionSummary[] }>` with profiles:
- `doomscroll`: 8–12 sessions/day, 70 % from launcher, most drift, 60–150 aimless min/day, some at night,
  responses mostly `snooze10`, rarely `leave`.
- `recovery`: 6–8 sessions/day, mostly from notifications, rare drift, responses mostly `leave` / `calm`.
Deterministic for a given seed.

---

## 6. Data flow (no server)

The server was removed (no multiplayer for now). One place owns the city: the web app, running the engine.

| From → to | How | What |
|---|---|---|
| Kotlin → web | `CustomEvent("reels-events")` on `window` (exists, see AGENTS.md §4) | the Reels visits `{start, end}`: the city (below), the "Azi" tab and its history |
| Kotlin → web | `CustomEvent("offtrack-decisions")`, `detail` = `[{ at, kind: "leave" \| "calm" }]` | the buttons pressed on "Ai terminat?" (the full list, like `reels-events`) |
| web → Kotlin | `AndroidBridge.onAppReady()` (exists) | the page is ready: Kotlin sends both events (also on every resume) |
| web → Kotlin | `AndroidBridge.onCardInfo(json)` `{minutesToRuin, decisions, perBuilding, nextGoodAt}` | the "Ai terminat?" text (Kotlin only words it, the rules stay in web) |
| web → Kotlin | `AndroidBridge.permissions()` / `openSettings(which)` | the start screen: Accessibility (required) and notifications |
| web → Kotlin | `AndroidBridge.startGuard(minutes)` / `guardUntil()` | "Mod calm", a timed block (max 4 h, cannot be ended early); `guardUntil` is epoch ms, 0 = none |
| Kotlin → web | `CustomEvent("offtrack-guard")`, `detail` = `{ until, open }` | the guard changed; `open` = show the Mod calm tab (asked for over Instagram) |
| web → Kotlin | `AndroidBridge.stopGuard()` / `clearHistory()` (Dev tab only) | testing: end the running guard now / forget the phone's visits and decisions |
| Kotlin → web | `window.updateCity(partial)` (optional) | overrides of `SceneState` (smog, beauty, mood) |

- **The city is rebuilt from what happened** (`domain/cityFromReels.ts`, `replay`): every Reels visit becomes a
  `SessionSummary` (all Reels time counts as aimless until Kotlin sends entry source and intent; night minutes
  23:00–05:00 are split off; a visit counts at most 4 h; under 10 s is ignored), every decision becomes a
  session with that `response`. The engine then applies them in order with its own rules: 1 point per 2 min (1 per
  night minute), 15 points ruin a building, at 05:00 a third of the buildings' worth of points come off after a good day (< 15 min), a sixth after a heavier one;
  3 good decisions build a house (at most one counts per 30 min, `countedDecisions`), "Gata, ies" −5.
  The same input always gives the same city, so it survives a reload: Kotlin stores the visits and decisions.
- **One number on screen**: the city's health (the old score badge was removed, it measured the same Reels time
  in a second, unrelated way).
- `state/useOffTrack.ts` is the only data source of the screens: phone visits + decisions (+ Dev tab test data) →
  `domain/offTrackModel.ts` → the city (`CityView`), each building's story (`cityHistory`), the next building's slot
  (scaffolding) and today's numbers (`cityDay.ts`). The toasts ("O clădire s-a prăbușit" / "Clădire nouă în oraș!" /
  "Orașul se reconstruiește") come from comparing two cities.

---

## 7. Android app (`apps/android`, Kotlin)

Kotlin, minSdk 26, targetSdk 35, Jetpack Compose for the app screens, kotlinx.serialization.
Target package: **`com.instagram.android` only**.

### Components
1. **`OffTrackNotificationListener`** (NotificationListenerService)
   - Keeps `lastClick = (packageName, timeMs)` when a target-app notification is removed with `REASON_CLICK`.
   - Reads nothing else. Sends nothing.
2. **`OffTrackAccessibilityService`**
   - Config: `typeWindowStateChanged|typeWindowContentChanged|typeViewScrolled`, `canRetrieveWindowContent`,
     `flagReportViewIds`, packageNames = null (all apps, needed to see foreground changes and the previous app), but only
     `com.instagram.android` windows are classified (to see foreground changes).
   - Tracks foreground package; calls `ScreenRules.detect(root, pkg)` → `"dm" | "feed" | "reels" | "explore" |
     "search" | "profile" | "post" | "other"`; debounce 1 s; forwards to `SessionTracker`.
3. **`ScreenRules.kt`** — the ONLY place with UI heuristics (selected bottom tab content-description, view ids,
   visible texts). Must be easy to patch after an app update. Unknown → `"other"`.
   Discover signatures with the in-app Debug screen and `adb shell uiautomator dump`.
4. **`SessionTracker.kt`** — pure Kotlin, unit-tested, no Android imports:
   - Session starts when a target app comes to foreground; ends when it is not foreground for 30 s.
   - Entry source: `notification` if `lastClick` for this package < 3 s ago; `link` if the previous foreground
     app was another non-launcher app; else `launcher`.
   - Intent: notification → `message`; link → `link`; launcher → `none`.
   - Allowed screens: `message` → {dm, other}; `link` → {post, profile, dm, other}; `none` → {feed, dm, profile,
     search, post, other}.
   - **Drift**: for `message`/`link`: > 75 s continuously on a non-allowed screen. For `none`: > 180 s
     continuously on reels/explore. A reel opened from a DM is allowed until the user swipes to a second one.
   - After drift, all time on non-allowed screens counts as `aimless_sec`; split night part (23:00–05:00).
   - On drift: request the intervention overlay **once per session**.
   - While Calm mode is on: aimless time stops counting (reels are covered).
   - Emits `SessionSummary` snapshots: every 30 s while drifted, and at session end.
5. **`InterventionOverlay`** (`TYPE_ACCESSIBILITY_OVERLAY`, bottom card):
   title "Ai terminat?", body "Încă {n} min și o clădire din orașul tău se prăbușește." (n = minutes until the
   next ruin given current points, from the last `onCityChanged`), buttons **Gata, ies** (→ `response = leave`,
   then `GLOBAL_ACTION_HOME`), **Mai stau 10 min** (`snooze10`, dismiss), **Mod calm** (`calm`, enable blocker).
6. **`CalmBlocker`** (`TYPE_ACCESSIBILITY_OVERLAY`, full screen over Reels/Explore while calm is on):
   text "Mod calm: Reels sunt închise până ieși din Instagram", button **Du-mă la mesaje** (click the DM/Home tab
   node via `ACTION_CLICK`; fallback `GLOBAL_ACTION_BACK`). Calm turns off when the session ends.
7. **`WebBridge`**: `addJavascriptInterface(…, "AndroidBridge")` + `evaluateJavascript`. Sends the stored Reels
   sessions and every `SessionSummary` snapshot to the page, receives `onCityChanged` (points, buildings) and keeps
   it for the overlay text. Nothing goes over the network.
8. **`MainActivity`** (Compose, bottom navigation):
   - **Orașul**: WebView → the bundled web build (`https://appassets.androidplatform.net/assets/web/index.html`,
     JS + DOM storage on).
   - **Azi**: today's sessions from the on-phone store (`ReelsEventStore`) — e.g. "14:02 · Instagram · din mesaj ·
     pe scop ✓", "22:40 · Instagram · din reflex · 35 min fără scop" — plus "Clădirea următoare: 2/3 decizii".
   - **Setări**: display name, permission buttons (Accessibility settings, Notification access, "Permite setările
     restricționate" hint), and a **Debug** card showing live: foreground app, detected screen, intent, drifted,
     aimless seconds.
   - First launch: one onboarding screen explaining in plain Romanian what is collected (app + screen type + time,
     never content), that it stays on the phone, and the 2 permissions.

---

## 8. Web (`apps/web`)

Vite + React + TypeScript + `three` + `@react-three/fiber` + `@react-three/drei` + `leva` (debug panel)
(+ Tailwind for the HUD). Mobile-first (390 px portrait inside the WebView) and projector-friendly.
Full visual brief (Romanian): `docs/CITY-3D-BRIEF.md`. This section is how it fits the contracts.

### Look — 100 % procedural, no model files
- Everything is built from Three.js geometry in code: **no glTF/glb, no Blender, no external assets**.
  Houses = boxes + gable/hip roofs + windows, porches, chimneys; trees = low-poly cones/icosahedra; lamps, benches,
  flowers. Original style (cozy mobile city builder), not a copy of any existing game.
- Own warm palette: warm grass green, pastel roofs (coral `#D85A30`-ish, blue, sun yellow `#FAC775`), turquoise
  water. `flatShading: true`. One directional "sun" with soft shadows + hemisphere/ambient light.
- Per slot the scene picks a **building type** (≈ 20: cottage, townhouse, villa, rowhouses, cabin, farmhouse,
  bakery, market, tavern, workshop, chapel, tower, hall, school, windmill, barn, granary, greenhouse; the centre is a
  landmark: well → fountain → statue → clock tower) and one of 12 **skins** from `SlotView.seed`, builds it at its
  `level` and breaks it to its `damage` with one of 5 **ruin styles** (crumble, burnt, collapsed, overgrown, split),
  also fixed by the seed. Scaffolding = thin beam frame. All procedural, all deterministic.

### Grid and terrain (hexes are never drawn)
- Axial hex grid (q, r), Red Blob Games conventions; slots are logical only (rings 0–4, `MAX_SLOTS = 61`).
- Objects sit at the slot centre with a small offset; buildings face their street.
- Terrain: one continuous grass island with an organic edge and a beach, sized to the outermost occupied ring
  + a countryside margin (woods, rocks, wild flowers); it grows smoothly when a new ring opens. Lagoon around.
- Streets: smooth strips from the central plaza to each building's door along hex edges.
- Decor (gardens, flower beds, lamps, benches, blossom, meadows on empty slots) appears as **beauty** rises, never moves.

### Camera
- `OrthographicCamera`, ~45° tilt and ~45° yaw (isometric, top-down base view). drei `MapControls`: pan + zoom
  (pinch on phone), **rotation disabled**, zoom and pan limits. `<Canvas dpr={[1, 2]}>`.

### Scene input = `CityView` + `SceneState` (hybrid)
`CityView` (§4) stays the source of truth for buildings, ruins and decisions. The scene also takes a purely
visual `SceneState` (`apps/web/src/scene/sceneState.ts`, owned by `web-scene`; adding a knob = README in that folder):
```ts
export type SceneState = {
  smog: number;      // 0..100
  beauty: number;    // 0..100
  mood: "happy" | "neutral" | "tired" | "sad";
};
```
`<CityScene view scene? />`: when `scene` is left out it is derived by `sceneStateFrom(view)` (pure, tested):
- `smog = round(100 * points / (buildings_total * POINTS_PER_RUIN))` (rises before each collapse, falls with the morning halving).
- `beauty = round(health * (0.4 + 0.6 * growth))`, `growth` = how far `buildings_total` is from 6 towards 61.
- `mood` from `health`: ≥ 80 happy, ≥ 50 neutral, ≥ 20 tired, else sad.

Traffic and the tool buildings (Poșta, Paza lighthouse, Șantier crane) were **removed** from the city.

### How the scene reacts (always smooth, never instant)
- **Slots** (from `CityView`, keyed by slot index, compared with the previous look): empty → intact: grow-in with a
  small bounce; ruin → intact: scaffolding, then grow-in; intact → ruin: sink/shake 0.6 s + dust, then the ruin;
  more damage: a short shiver + dust; a level up: a small "breath". Reduced motion: no shake, dust or bounce.
- **smog** 0 → 100: denser fog; sky light blue → grey → dark grey; colours desaturate and darken; grey clouds; lamps go out.
- **beauty** 0 → 100: more flowers, flower beds, lamps, benches, blossom and livelier colours; white clouds.
- **mood**: overall light warmth (warmer on happy).

### Debug panel (leva, `scene/debug/SceneSandbox.tsx`)
Real engine views: seed, buildings, points; smog/beauty/mood auto (from the city) or manual; story buttons
**Oraș nou**, **O zi bună**, **Orașul crește**, **O săptămână de scroll**, **O lună de doomscroll**, **Recuperare**
that move the numbers gradually. URL params `user`, `buildings`, `points`, `smog`, `beauty`, `mood`; `?demo=0` hides it.

### Performance (mid-range Android WebView)
One merged mesh per building, `InstancedMesh` per decor kind (trees, flowers, lamps…); geometries and materials created once and reused
(never per frame); one shadow-casting light with a moderate shadow map; no post-processing.

### Pages (one page, bottom tabs; `/sandbox` = the scene dev panel)
- **Oraș**: the city full screen. Top: health ring + "{standing}/{total} clădiri", "Azi {Reels time}", "Noapte ×2" at
  night. Bottom card: the next building (3 dots, "Încă n decizii bune…") and a bar towards the next ruin ("cade după
  încă ~n min de Reels"). Tap a building: its name and story ("Construită azi la 14:02, după «Gata, ies»").
  The city shows every number: smog = points, decor (flowers, lamps, benches) grows with every new building
  (complete after 12), cracks on the next building to fall, scaffolding on the next slot after 1–2 good decisions,
  night sky with stars and brighter lamps 23:00–05:00 (Bucharest clock), warmer light when healthy.
- **Azi**: today's Reels time / night time / good decisions, the day as a 05:00→05:00 timeline (visits, decisions,
  night), the last 7 days against a 15-minute line with a streak of good days, and the full Reels history.
- **OffTrack**: phone connection, every rule with its live number, the "Ai terminat?" buttons explained.
- **Dev** (testing only, `src/dev/`, `SHOW_DEV` in `pages/MainPage.tsx`): fake Reels time (the clock moves on),
  decisions, clock jumps (23:30, tomorrow 05:01), demo speed ×10/×30 (only for visits started after it is set),
  day/night sky, raw numbers, clear test data. Saved in `localStorage`.

---

## 9. Build order (each phase must end green and demoable)

> Parallel mode: phase 1 is done on `main`. Phases 2–5 run in parallel lanes (`tasks/0*-*.md`), each lane
> following its own phase order; dependencies between lanes are listed in each task file.

1. **Scaffold**: npm app in `apps/web` with the engine inside, tsconfig, vitest. ✅ `npm run typecheck && npm test`.
2. **Engine**: types, constants, `city.ts`, `slot-planner.ts`, `simulator.ts` + tests from §5. ✅ all tests pass.
3. **Web city**: scene, slots, transitions, HUD, tabs, Dev tab.
   ✅ "Derulează o lună" visibly ruins buildings; "Recuperare" rebuilds with scaffolding; 3× "Gata, ies" builds one.
4. **(removed)** There is no server phase: the city runs on the phone (§6).
5. **Android**: Debug screen → NotificationListener → AccessibilityService + ScreenRules → SessionTracker
   (+ JVM unit tests) → WebBridge → InterventionOverlay → CalmBlocker → MainActivity tabs.
   ✅ Real phone: open Instagram from a DM notification, go to Reels > 75 s → "Ai terminat?" appears;
   "Mod calm" covers Reels; the city in the app updates.
6. **Polish**: README with screenshots and run instructions, demo script, 60-second backup video.

## 10. Acceptance — the 3 demo flows
1. **Fast city**: in the Dev tab, speed ×10 and "+5 min" a few times → buildings crack and collapse one by one;
   "Gata, ies" ×3 → scaffolding rises and a new building appears; "Mâine 05:01" → the city repairs itself.
2. **Real phone**: notification → DM (no change) → Reels → after 75 s "Ai terminat?" → "Gata, ies" → the city
   in the app shows 1/3; staying aimless instead makes a building collapse live.
3. **Calm mode**: "Mod calm" → Reels covered by the calm-mode screen → "Du-mă la mesaje" goes to DMs.

## 11. Out of scope for the MVP (roadmap slide only)
Other apps (YouTube Shorts, TikTok), friends / shared districts, Poșta (notification batching), Primarul (mayor messages), focus sessions, prediction,
fog/night lighting, iOS, accounts/passwords, **a server and multiplayer** (removed), any LLM, reading content.

## 12. Rules for agents
- Do not change constants, types or rules without updating this file in the same commit.
- No business logic in the web UI or in Android UI code: city rules live in `apps/web/src/engine`,
  drift rules live in the Android `domain` layer.
- Keep `main` demoable; run `npm run typecheck && npm test && npm run build` (in `apps/web`) before every merge.
- Never commit real usage data (`data/` is git-ignored).
- Working mode: **Ponytail (full)**, see `AGENTS.md`. The structure required here is never cut; Ponytail only stops extras.
- Follow §13 (engineering standards) and §14 (module design). §15 (behaviour specs) are the tests to write first. Every screen and message must follow §16 (UI/UX).

---

## 13. Engineering standards (mandatory)

### Principles
- **SOLID.** One responsibility per class; depend on interfaces, not implementations (Dependency Inversion);
  extend behaviour with new classes (Open/Closed), e.g. a new app = a new `ScreenClassifier`, not an `if` chain.
- **Layered / ports-and-adapters.** Domain code (rules) has zero framework imports. Frameworks (React,
  Android services) are thin adapters around the domain.
- **Immutability in the domain.** Domain objects return new instances instead of mutating
  (`city.applySession(s)` returns a new `City`). Makes rules trivially testable and idempotent.
- **Composition over inheritance.** Inheritance only for implementing interfaces; no deep class hierarchies.
- **Dependency injection by constructor.** Manual DI via a small composition root
  (Android `AppContainer`; in the web, React context). No DI frameworks (no Hilt, no InversifyJS).
- **No magic numbers.** Every rule number lives in `constants.ts` / `OffTrackConfig.kt`.
- **Fail fast at the edges.** Validate all external input (bridge messages, JSON from storage) before the domain
  sees it (`parseSceneOverrides` on the web, kotlinx.serialization on Android); domain code may assume valid input.
- **Errors.** Domain throws typed errors (`DomainError` subclasses); the UI turns them into a friendly message. Never swallow errors silently; log with context.

### Code style
- TypeScript `strict: true`, no `any` (use `unknown` + narrowing). No ESLint/Prettier (dropped): `tsc` is the gate.
  Kotlin: official style, ktlint (Gradle plugin), detekt with default config.
- Naming: classes `PascalCase` nouns (`CityService`), methods verbs (`applySession`), booleans `is/has`
  (`isDrifted`). Files named after their main export. One public class per file.
- Size limits: functions ≤ 30 lines, files ≤ 250 lines, max 3 levels of nesting. Split when exceeded.
- Public classes and methods have a short doc comment (TSDoc / KDoc) stating *what* and *why*, not *how*.
- No commented-out code, no dead code, no `console.log` outside the logger.

### Testing
- Test pyramid: many unit tests (domain), some integration tests (the web client with fake timers,
  Android `SessionTracker` with a fake clock), a few manual end-to-end demo checks (§10).
- Every behaviour spec in §15 becomes a test with the same name. Write the test first.
- Domain coverage ≥ 90 % lines (`apps/web/src/engine`, Android `domain`). Time is always injected
  (`Clock` interface) — never call `Date.now()` / `System.currentTimeMillis()` inside domain code.

### Git
- Conventional commits (`feat(engine): …`, `fix(web): …`). Small commits, one concern each.
- No CI workflow for now: run typecheck → test → build locally before a PR. Android: `./gradlew ktlintCheck detekt test assembleDebug`.
- Architecture decisions that deviate from this file → a short ADR in `docs/adr/NNN-title.md`.

---

## 14. Module design (classes and interfaces)

### apps/web/src/engine (domain, pure TS)
```
Clock (interface)                 now(): number
CityConfig (value object)         all constants from §5, overridable in tests
City (immutable aggregate)        static create(userId, config)
                                  applySession(s: SessionSummary): City     // idempotent
                                  rollover(now: number, tz: string): City
                                  get ruins(): number
                                  toState(): CityState / static fromState(state, config)
PointsPolicy                      pointsFor(s: SessionSummary): number      // day/night minutes → points
DecisionPolicy                    isGoodDecision(r: Response): boolean; leaveBonus(r): number
DayBoundary                       dayKey(ts, tz, dayStartHour): string; boundariesCrossed(fromKey, toTs): number
HexLayout                         slotCoords(maxSlots): {q,r}[]             // center + rings
SlotPlanner                       plan(city: City, seed: string): SlotView[] // occupied order, ruins, variant keys (§8)
CityViewFactory                   create(city: City): CityView
SeededRandom                      next(): number                           // mulberry32
Simulator                         run(profile: SimulationProfile, days, seed): SimDay[]
SimulationProfile (interface)     sessionsForDay(day, rng): SessionSummary[]
  ├─ DoomscrollProfile
  └─ RecoveryProfile
```

### apps/web (React)
```
domain/            cityFromReels (visits → sessions, replay, cityHistory, nextBuildSlot), cityDay (05:00 days, today
                   and 7-day stats), offTrackModel (all of it together), viewModels (Romanian strings), cityEvents
hooks/             useReelsSessions, useDecisions (the phone bridge)
state/useOffTrack.ts                hook: the model + toast event + onCardInfo back to Kotlin
dev/                              Dev tab + its localStorage test data (testing only, remove before launch)
app/androidBridge.ts              window.updateCity(partial SceneState) overrides (owned by web-app)
scene/                            (owned by web-scene; full map + "how to add" in scene/README.md)
  index.ts                        public API: CityScene, SceneState, sceneStateFrom, DEFAULT_SCENE_STATE, MOODS
  sceneState.ts                   SceneState { smog, beauty, mood, night } + sceneStateFrom(view, now) (pure, tested)
  CityScene                       <CityScene view={CityView} scene?={SceneState}>: canvas, effects, rig, world
  core/                           seeded random, hex maths, Builder (low-poly parts), geometry merge, 2 shared materials
  catalog/                        building types (by group) + kit, skins, ruin styles (damage 0..15), decor kinds, palette
  plan/                           island shape/profile, streets (door → plaza), decor rules (beauty thresholds); pure, tested
  world/                          Terrain (island + lagoon), Streets, Decor (instanced), BuildingSlot (+ its animations)
  effects/                        registry: Sky (fog, night), Lights (mood, moon), Colour (saturation/lamps), Clouds, Stars
  transitions/                    pure timing (appear, rebuild, collapse, crack, upgrade) + reduced motion
  debug/SceneSandbox              leva panel on real engine views (hidden with ?demo=0)
ui/
  CityHud, HealthRing, BuildingStory, EventToast, TabBar, TodayTab, GuideTab, theme
pages/
  MainPage (the tabs)
```
Components are presentational where possible (props in, JSX out); data access only through `useOffTrack`.
No fetch calls inside scene components.

### apps/android (clean architecture, packages under `com.watermelonwere.offtrack`)
```
domain/            (pure Kotlin, no android.* imports — unit-tested on the JVM)
  model/           SessionSummary, Screen, AppId, EntrySource, Intent, Response, CityView
  Clock (interface)
  OffTrackConfig     drift thresholds, allowed screens, night window
  EntrySourceResolver      resolve(pkg, lastNotificationClick, previousForegroundPkg, now): EntrySource
  IntentMapper             fromEntrySource(source): Intent
  DriftPolicy (interface)  isAllowed(intent, screen); driftThresholdMs(intent)
    └─ DefaultDriftPolicy
  SessionTracker           onForeground(pkg), onScreen(screen), onScroll(), onTick(now),
                           onResponse(r), onCalm(enabled) → emits SessionSummary snapshots and
                           InterventionRequest via a listener interface (SessionTrackerListener)
  NightSplitter            split(intervalStart, intervalEnd, tz): (daySec, nightSec)
data/
  SessionRepository (interface)  save(summary), listByDay(day); lastCity(): CityView?
  LocalSessionRepository         on-phone store + WebBridge to the page
  SettingsRepository             user id, display name (DataStore)
platform/          (thin adapters, no rules)
  OffTrackAccessibilityService     forwards events to SessionTracker; owns overlay controllers
  OffTrackNotificationListener     records last click into NotificationClickRegistry
  NotificationClickRegistry      in-memory, thread-safe
  screen/ScreenClassifier (interface)  classify(root: AccessibilityNodeInfo): Screen
    └─ InstagramScreenClassifier   (interface kept so other apps can be added later)
  overlay/InterventionOverlayController, CalmBlockerController
presentation/      Compose screens + ViewModels (StateFlow): CityScreen (WebView), TodayScreen,
                   SettingsScreen, DebugCard, OnboardingScreen
di/AppContainer    manual DI, created in OffTrackApplication
```

---

## 15. Behaviour specifications (Given / When / Then → one test each)

### Engine — City
1. **Normal use changes nothing** — Given a new city, When a session with `aimless_sec = 0` and
   `on_purpose_sec = 1800` is applied, Then points = 0 and ruins = 0.
2. **Day points** — Given a new city, When a session with 40 aimless minutes (day) is applied, Then points = 20,
   ruins = 2.
3. **Night points count double** — When a session with 20 aimless minutes, all at night, is applied,
   Then points = 20.
4. **Idempotent upsert** — When the same session is sent twice with the same totals, Then points are added once;
   When it is re-sent with larger totals, Then only the difference is added.
5. **Leave bonus once** — Given points = 30, When a session with `response = leave` is applied twice,
   Then points = 25 and decisions_progress = 1.
6. **Snooze is neutral** — When `response = snooze10`, Then points and progress change only by aimless time.
7. **Three decisions build** — Given progress = 2 and 6 buildings, When a `calm` decision is applied,
   Then buildings_total = 7 and progress = 0.
8. **Build cap** — Given 61 buildings (`MAX_SLOTS`), When a third decision arrives, Then buildings_total stays 61.
9. **Clamp** — Given 6 buildings, When 300 aimless minutes are applied, Then points = 60 (all 6 in ruins, not more).
10. **Morning halves** — Given points = 60 at 23:00, When rollover runs at 05:01 next day, Then points = 30;
    When rollover runs again the same day, Then points stay 30.
11. **Several days** — Given points = 80 and 3 day boundaries crossed, Then points = 10.
12. **Stable layout** — `toView` for the same user and state returns identical slots; ruins are the oldest
    houses (the plaza falls last), so a new building never moves a ruin. The city fills ring by ring; older buildings have a higher
    level; each ruin's damage stage is fixed; the next building to fall cracks as points rise.

### Android — SessionTracker (fake Clock)
15. Opened from a notification click < 3 s earlier → entry = notification, intent = message.
16. Intent message, DM for 5 min → drifted = false, aimless = 0.
17. Intent message, DM 30 s then Reels 60 s → not drifted; Reels 80 s → drifted, intervention requested once.
18. Intent none, Reels 170 s → not drifted; 200 s → drifted.
19. Reel opened from DM is allowed; first swipe to another reel starts the drift timer.
20. Calm on → aimless stops increasing; session end → calm off.
21. Aimless interval 22:50–23:20 → day 10 min, night 20 min.
22. App in background 20 s then back → same session; 35 s → new session.

---

## 16. UI / UX guidelines (user-friendly by default)

The app must feel **calm, friendly and never judgmental**. It is a wellbeing tool: it should take seconds of the
user's attention, not minutes. Every screen must be understandable in **3 seconds** without reading a manual.

### Principles
1. **Encourage, never shame.** Celebrate good decisions, describe drift neutrally. No red alarms, no guilt.
   ✔ "Ai ieșit la timp. +1 spre o clădire nouă."  ✘ "Ai pierdut 40 de minute!"
2. **One idea per screen, one main action per screen.** Secondary actions are visually quieter.
3. **Show, don't tell.** The city is the feedback; numbers are secondary and always explained in words.
4. **Fast in, fast out.** The intervention card is answerable with one thumb tap in < 2 s.
5. **Respect attention.** No badges, no streaks, no push notifications from OffTrack in the MVP
   (the only interruption is the single "Ai terminat?" card per session).
6. **Transparent about data.** Plain-language privacy note in onboarding and Settings.

### Visual style
- Cozy, low-poly, toy-like procedural city (§8), soft daylight, rounded UI matching it.
- **Palette** (light theme first; dark theme supported on Android via Material 3 dynamic-off tokens):
  - Primary (compass / actions): teal `#1D9E75`, on-primary white
  - Background: warm off-white `#FAF8F3`; surfaces white; text `#2C2C2C` / secondary `#5E5E5E`
  - Positive accents: sun yellow `#FAC775`; ruins/attention: soft coral `#D85A30` (never pure red)
- **Typography:** one family (Android: system Roboto / Material 3 type scale; web: `Inter` or system-ui).
  Sizes: title 22, body 16, caption 13. Two weights only (400, 600).
- **Shape:** corner radius 16 for cards and sheets, 12 for buttons; generous padding (16–24).
- **Icons:** one outline icon set (Material Symbols Rounded on Android, Lucide on web). The compass is the logo.

### Key screens (Android, Compose + Material 3)
1. **Onboarding (3 short steps, swipeable, skippable after step 1):**
   ① "OffTrack te prinde doar când te pierzi" + city illustration
   ② "Ce vedem: aplicația, tipul ecranului și ora. Nu citim niciodată conținutul."
   ③ Permissions as a checklist with live status (✓ when granted) and one button each:
      "Activează OffTrack" (Accessibility), "Permite accesul la notificări". Include a short collapsible
      "Butonul e gri?" help for restricted settings.
2. **Orașul (home):** full-bleed city (WebView) + compact top HUD chips:
   "🏙️ 7/8 clădiri" · "🧭 Clădirea următoare: 2/3". Tap a chip → bottom sheet with a one-sentence explanation.
3. **Azi:** a friendly timeline. Each session is one row with an icon, time, app, source and a pill:
   green "pe scop" or soft-coral "fără scop · 35 min". Header summary in words:
   "Azi: 8 din 10 sesiuni pe scop. Bravo!" Empty state: "Nicio sesiune încă. Orașul tău e liniștit."
4. **Setări:** grouped list — Profil (nume), Permisiuni (with status), Confidențialitate (what is stored: only on the phone),
   Debug (collapsed by default).

### "Ai terminat?" intervention card
- Bottom sheet style overlay, max 1/3 of the screen, rounded top corners, subtle slide-up (200 ms), light haptic.
- Content: compass icon, title **"Ai terminat?"**, one line of context:
  "Ai intrat pentru un mesaj. Încă {n} min și o clădire se prăbușește."
- Buttons stacked full width, thumb-reachable, min height 48 dp:
  **Gata, ies** (filled, primary) · **Mod calm** (tonal) · **Mai stau 10 min** (text button).
- Never covers the system navigation; dismiss by tapping a button only (no accidental swipe-away).
- After "Gata, ies": brief toast "Ai ieșit la timp. +1 spre o clădire nouă 🏗️", then go Home.

### Calm mode blocker ("Mod calm")
- Full-screen calm card (not an error screen): soft background, shield icon,
  "Modul calm e activ. Reels sunt închise până ieși din Instagram.", primary button **Du-mă la mesaje**,
  secondary text button **Ies din Instagram**.

### Web city & demo panel
- HUD with large, high-contrast labels (readable on a projector from the back of the room: ≥ 24 px on /demo).
- Event toasts (top-center, 3 s): "O clădire s-a prăbușit", "Orașul se reconstruiește", "Clădire nouă!".
- Smooth transitions only (no flashing); respect `prefers-reduced-motion` (skip shake/dust, keep fades).
- Loading: a simple compass spinner + "Se încarcă orașul…". Never show raw error text or stack traces.

### Microcopy rules (Romanian)
- Short, warm, second person singular ("tu"), sentence case, no exclamation marks except celebrations.
- Name things consistently: **OffTrack**, **Orașul**, **Mod calm** (never "Paza"), **decizie bună**, **fără scop**.
- Numbers always with a word: "2/3 decizii", "35 min fără scop", never a bare "35".

### Accessibility
- Contrast ≥ 4.5:1 for text; touch targets ≥ 48 dp; all icons have content descriptions.
- Supports system font scaling up to 200 % without clipping (test it).
- Colour is never the only signal (pills have text; ruins also change shape, not just colour).
- TalkBack: the city tab announces a text summary, e.g. "Orașul tău: 7 clădiri întregi, una în ruină."

### UX acceptance checks (manual, before the demo)
- A first-time user completes onboarding and grants both permissions in < 60 s.
- The intervention card can be answered with one thumb tap; text fits on a 360 dp-wide phone.
- Every screen has a defined empty, loading and error state.
- Font scale 200 % and dark theme do not break any screen.
