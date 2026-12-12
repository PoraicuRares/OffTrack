# Lane 04 — web-app (`apps/web` except scene)

**Owns:** `apps/web/**` except `src/scene/**` (that is `web-scene`).
**Spec:** ARCHITECTURE §8 (Scene input, Bridge, Pages, Data, Mock mode), §14 (web), §16 (HUD, toasts, loading/error, microcopy).
**Depends on:** `engine` M2/M3 for `MockCityClient`; `web-scene` M1 for `CityScene` + `SceneState` (until then
render a placeholder `<div>` with the same props); `server` M2/M3 for `HttpWsCityClient` (code it against the §6 table).

## M1 — Data layer
- [ ] `services/CityClient` interface, `MockCityClient` (in-browser engine), `HttpWsCityClient` (fetch + reconnecting WS `/ws?user_id=`)
- [ ] `app/ClientProvider.tsx`: `VITE_MOCK=1` or server unreachable → mock
- [ ] `state/useCity.ts`: `CityView` + last event + demo progress
- [ ] `domain/sceneStateFrom.ts`: `CityView` + recent events → `SceneState` (smog, mood, paza, santier per §8) — unit tests
- [ ] `app/androidBridge.ts`: `window.updateCity(partial)` (validated overrides on top of the derived `SceneState`),
      `onToolClick` → `window.AndroidBridge?.onToolClick(name)` when present

## M2 — Pages and HUD
- [ ] `CityPage` (`/`, `?user=`, default `demo`): `CityScene` full screen + `Hud`, `NextBuildingCounter`, `EventToast`
- [ ] `DemoPage` (`/demo`): `DemoPanel` with the 6 buttons from §8, `demo_progress`, ≥ 24 px labels
- [ ] Loading ("Se încarcă orașul…") and error ("Nu găsim serverul…" + **Reîncearcă**) states
- [ ] Acceptance (mock mode): "Derulează o lună" raises smog and ruins buildings; "Recuperare" clears smog and
      rebuilds with scaffolding; 3× "Gata, ies" builds one

## M3 — Real server
- [ ] Same flows against `pnpm dev` server; view-model unit tests for Romanian strings (`domain/viewModels`)
