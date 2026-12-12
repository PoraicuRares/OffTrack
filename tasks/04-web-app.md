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
- [x] Interim: the city follows the Reels score (`ReelsOverlay` → `CityClient.setPoints(lostPoints(score))`); survives reload
- [ ] `busola-session` event: `SessionSummary` from Kotlin → `applySession` + `rollover` in `LocalCityClient`
- [ ] `AndroidBridge.onCityChanged(json)`: tell Kotlin `points` and `buildings_total` after every change
- [ ] Save the city in `localStorage` (and clear it on **Reset**)
- [x] View-model unit tests for Romanian strings (`domain/viewModels`)

## Notes
- Routing without a router: `app/route.ts` (`/demo` or `#/demo` = stage panel, `/sandbox` = the scene dev panel, else the city).
- City state lives in memory: a page reload starts a fresh city (fixed by the `localStorage` item above). The city is
  **not** fed by the phone's real Reels sessions yet (`useReelsSessions` is only shown in the history button).
- On a narrow screen the counter sits bottom-right so it does not cover the Reels history button.
