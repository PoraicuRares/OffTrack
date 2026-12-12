# Lane 03 — web-scene (`apps/web/src/scene`, `apps/web/public/models`)

**Owns:** `apps/web/src/scene/**`, `apps/web/public/models/**`.
**Spec:** ARCHITECTURE §8 (Assets, Scene), §14 (web/scene), §16 (Visual style, Web city, reduced motion).
**Depends on:** nothing — use fixture `CityView`s in `src/scene/fixtures.ts` (delete when web-app wires real data).
**Provides to `web-app`:** `export function CityScene(props: { view: CityView })` from `src/scene/CityScene.tsx`.
It must animate transitions by itself when `view` changes (compare with the previous view, keyed by slot index).
No fetch, no context, no HUD in this lane.

## M1 — Static city
- [ ] Copy KayKit glTF + `.bin` + `hexagons_medieval.png` (list in §8) into `public/models/kaykit/` + `LICENSE.txt` (CC0, source URL)
- [ ] `assets/modelRegistry.ts` (model key → path, preload list)
- [ ] `HexIsland`: 19 grass tiles + water ring + a few trees; `CityScene`: camera, lights, limited `OrbitControls`
- [ ] `BuildingSlot`: intact / ruin / empty ("+" ring) from `SlotView.state`

## M2 — Transitions
- [ ] `transitions/`: collapse (sink/shake 0.6 s + dust), scaffoldThenBuild (1.5 s scaffolding → spring pop-in)
- [ ] `prefers-reduced-motion`: skip shake/dust, keep fades
- [ ] Pure timing functions have unit tests

## M3 — Performance pass
- [ ] Runs smoothly in a 390 px Android WebView (cloned instances, `useGLTF.preload`, no post-processing)
