# Lane 04 — web-app (`apps/web` except scene)

**Owns:** `apps/web/**` except `src/scene/**` (`web-scene`) and `src/engine/**` (`engine`).
**Spec:** ARCHITECTURE §8 (Scene input, Bridge, Pages, Data, Mock mode), §14 (web), §16 (HUD, toasts, loading/error, microcopy).
**Depends on:** `engine` M2/M3 for `MockCityClient`; `web-scene` M1 for `CityScene` + `SceneState` (until then
render a placeholder `<div>` with the same props); `server` M2/M3 for `HttpWsCityClient` (code it against the §6 table).

## M1 — Data layer
- [x] `services/CityClient` interface, `MockCityClient` (in-browser engine), `HttpWsCityClient` (fetch + reconnecting WS `/ws?user_id=`)
- [x] `app/ClientProvider.tsx`: `VITE_MOCK=1` or server unreachable (`/api/health`) → mock; `?server=http://ip:3000` picks another server
- [x] `state/useCity.ts`: `CityView` + last event + demo progress
- [x] `SceneState` derivation: use `sceneStateFrom(view)` from `src/scene` (smog, beauty, mood per §8) — no own copy
- [x] `app/androidBridge.ts`: `window.updateCity(partial)` (validated overrides on top of the derived `SceneState`; smog, beauty, mood only)

## M2 — Pages and HUD
- [x] `CityPage` (`/`, `?user=`, default `demo`): `CityScene` full screen + `Hud`, `NextBuildingCounter`, `EventToast` (+ the Reels history button)
- [x] `DemoPage` (`/demo`): `DemoPanel` with the 6 buttons from §8, `demo_progress`, ≥ 24 px labels
- [x] Loading ("Se încarcă orașul…") and error ("Nu găsim serverul…" + **Reîncearcă**) states
- [x] Acceptance (mock mode): "Derulează o lună" raises smog and ruins buildings; "Recuperare" clears smog and
      rebuilds; 3× "Gata, ies" builds one (tests in `MockCityClient.test.ts`, also clicked through in Firefox)

## M3 — Real server
- [ ] Same flows against the real server (blocked: `apps/server` still depends on the deleted `packages/engine`)
- [x] View-model unit tests for Romanian strings (`domain/viewModels`)

## Notes
- Routing without a router: `app/route.ts` (`/demo` or `#/demo` = stage panel, `/sandbox` = the scene dev panel, else the city).
- Mock state lives in memory: a page reload starts a fresh city. The mock is **not** fed by the phone's real Reels
  sessions yet (`useReelsSessions` is only shown in the history button); linking them to points is a separate task.
- On a narrow screen the counter sits bottom-right so it does not cover the Reels history button.
