# Lane 04 — web-app (`apps/web` except scene)

**Owns:** `apps/web/**` except `src/scene/**` (`web-scene`) and `src/engine/**` (`engine`).
**Spec:** ARCHITECTURE §8 (Scene input, Pages, Data), §14 (web), §16 (HUD, toasts, loading/error, microcopy).
**Depends on:** `engine` M2/M3 for `LocalCityClient`; `web-scene` M1 for `CityScene` + `SceneState`.

## M1 — Data layer
- [x] `services/CityClient` interface + `LocalCityClient` (engine in the browser, state in memory)
- [x] `app/ClientProvider.tsx`: provides the `LocalCityClient`
- [x] `state/useCity.ts`: `CityView` + last event + demo progress
- [x] `SceneState` derivation: use `sceneStateFrom(view)` from `src/scene` (smog, beauty, mood per §8) — no own copy
- [x] `app/androidBridge.ts`: `window.updateCity(partial)` (validated overrides on top of the derived `SceneState`; smog, beauty, mood only)

## M2 — Pages and HUD
- [x] `CityPage` (`/`, `?user=`, default `demo`): `CityScene` full screen + `Hud`, `NextBuildingCounter`, `EventToast` (+ the Reels history button)
- [x] `DemoPage` (`/demo`): `DemoPanel` with the 6 buttons from §8, `demo_progress`, ≥ 24 px labels
- [x] Loading state ("Se încarcă orașul…")
- [x] Acceptance (`/demo`): "Derulează o lună" raises smog and ruins buildings; "Recuperare" clears smog and
      rebuilds; 3× "Gata, ies" builds one (tests in `LocalCityClient.test.ts`, also clicked through in Firefox)

## M3 — Phone bridge (ARCHITECTURE §6)
- [x] The city is rebuilt from the Reels visits + decisions with the engine rules (`domain/cityFromReels.ts`: aimless time, night split, 05:00 halving, 3 good decisions build a house); it survives a reload because Kotlin stores them
- [x] `offtrack-decisions` event (`hooks/useDecisions.ts`) and `AndroidBridge.onCardInfo(json)` (was `onCityChanged`)
- [ ] Kotlin side of both (tasks/06: `DecisionStore`, "Ai terminat?", Mod calm) — on branch `android-platform/intervention`, not tried on a phone
- [x] View-model unit tests for Romanian strings (`domain/viewModels`)

## Notes
- Routing without a router: `app/route.ts` (`/demo` or `#/demo` = stage panel, `/sandbox` = the scene dev panel, else the city).
- On `/` the city is a pure function of the stored Reels visits and decisions; `/demo` state lives in memory and is lost on reload (it is a playground).
- On a narrow screen the counter sits bottom-right so it does not cover the Reels history button.

## M4 — App v3 (tabs, one number, Dev tab)
- [x] One page with bottom tabs (`pages/MainPage.tsx`): **Oraș**, **Azi**, **OffTrack**, **Dev** (testing only)
- [x] One data source `state/useOffTrack.ts` → `domain/offTrackModel.ts`; removed `services/`, `ClientProvider`, `useCity`, `/demo`, the score badge and `score/`
- [x] Building stories (`cityHistory`), scaffolding on the next slot (`nextBuildSlot`), today/7-day stats (`domain/cityDay.ts`)
- [x] Scene: `night` knob (Bucharest clock: sky, moonlight, stars, brighter lamps), decor grows with every new building, tap a building, `ConstructionSite`
- [x] Dev tab (`src/dev/`): Reels time (clock moves on), decisions, clock jumps, demo speed (only for later visits), sky, raw numbers
- [x] Checked in Firefox: every tab, decisions → scaffolding → new building, ruins, smog, night, story card

## M5 — Townsfolk and lively nights
- [x] Little people on the streets (`scene/world/Townsfolk.tsx`, `scene/plan/walkers.ts`): ~1 per 2 standing buildings (random, max 14), fewer in smog, 1–2 at night only in a healthy city; random routes and clothes
- [x] They speak on their own: first after 4 s, then every 10–16 s, at most 2 at once and never next to each other; lines in `domain/townMessages.ts` (pick by today's numbers, no repeat of the last 10). Dev tab: "Un omuleț vorbește acum"
- [x] Night: warm halos and light pools under lamps (`scene/world/LampGlow.tsx`), dimmed by smog

## M6 — Fair rules, start screen
- [x] 30 min of Reels per ruin (`POINTS_PER_RUIN` = 15), a good day (< 15 min) repairs the whole city at 05:00, one good decision per 30 min (`countedDecisions`)
- [x] Rules in plain minutes in "OffTrack"; the next-building card is a small button that opens and closes; the card says when a decision counts again
- [x] The "Ai terminat?" text comes from the web numbers (`onCardInfo` → `CityNumbers.cardBody`, tested in Kotlin)
- [x] Start screen (`ui/StartScreen.tsx`, `hooks/usePermissions.ts`): Accessibility (required) + notifications, opens the settings; Dev tab preview

## M7 — Multiplayer (friends' islands)
- [x] "Prieteni" tab: name, 6-letter friend code (copy/share), add by code, list, remove
- [x] Archipelago: friends' islands around ours (zoom out or the "Prieteni" button), tap one to fly there; people and lamp glow only on the island in focus; invite spot on the ring
- [x] Supabase over plain REST (`src/friends/supabase.ts`, no SDK): anonymous account, our numbers every 5 s when they changed, friends every 5 s while the app is visible; rows validated (`parseFriend`) before drawing
- [x] `supabase/schema.sql`: tables, Row Level Security, `add_friend` / `remove_friend`; checked end to end against the real project (14 server checks, 44 two-user UI checks)
- [x] Dev tab: "Prieteni de test"; Dev decisions count at once (no 30-min gap) so a building takes three taps
- Setup: copy `apps/web/.env.example` to `.env.local`; without it the tab says the server is not configured
- Not done: true push updates (polling every 5 s instead), more than 8 friends on the map, a friend sees our island with our account's shape (we see "demo")
- [x] Simpler UI (jury feedback): "OffTrack" tab → "Paza" (guard only); rules in a "Cum funcționează" sheet (from Azi and Paza); Azi history shows 5, the rest in a scrollable list; streak stats behind a button; Dev grouped (Demo, Simulează, Timp, Arată, numbers folded)
- [x] Dev: "Paza (Mod calm)" group with "Termină Paza acum" (phone: `stopGuard()`, browser: a pretend guard in the Dev store); the old Dev "Mod calm" button is gone (a finished Paza is that decision); demo plays on the city tab with a bar (line, step, app clock, seconds left, stop)
