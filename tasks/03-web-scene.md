# Lane 03 — web-scene (`apps/web/src/scene`)

**Owns:** `apps/web/src/scene/**`.
**Spec:** ARCHITECTURE §8 (Look, Grid and terrain, Camera, Scene input, How the scene reacts, Debug panel,
Performance), §14 (web/scene), §16 (Visual style, reduced motion). Visual brief: `docs/CITY-3D-BRIEF.md`.
**Hard rules:** everything procedural (no glTF/glb, no files in `public/models`); no fetch, no context, no HUD,
no city math (ruins/buildings come from `CityView`, atmosphere from `SceneState`).
**Depends on:** nothing — `debug/SceneSandbox.tsx` drives the scene with **real engine views**
(`debug/fixtures.ts` → `City.fromState` + `CityViewFactory`) and a leva panel.
**Provides to `web-app`** (`src/scene/index.ts`):
```ts
export type SceneState = { smog: number; beauty: number; mood: "happy" | "neutral" | "tired" | "sad" };
export const DEFAULT_SCENE_STATE: SceneState;           // clean, pleasant city
export function sceneStateFrom(view: CityView): SceneState; // default derivation (§8)
export function CityScene(props: { view: CityView; scene?: SceneState }): JSX.Element;
```
How to add building types, skins, ruin styles, decor, effects or SceneState knobs: `src/scene/README.md`.

## M1 + M2 — first city (done by `lead`, replaced by City v2)
- [x] Ortho isometric camera + `MapControls`, terrain, slots, collapse/scaffold transitions, smog, mood, leva panel
- Traffic and the tool buildings (Poșta, Paza, Șantier) were **removed** in City v2.

## City v2 (done by `lead` in `lead/city-v2`)
- [x] Engine contract: 61 slots (4 rings, growing ring by ring), `SlotView { seed, level 0..3, damage 0..15 }`
- [x] `core/`: seeded random, hex maths, `Builder` of low-poly parts, geometry merge, 2 shared materials
- [x] `catalog/`: 18 building types + landmark (grows well → fountain → statue → clock tower), 12 skins,
      levels 0..3, 5 ruin styles with damage stages (monotonic, fixed per slot), 14 decor kinds
- [x] `plan/`: island that grows with the rings, streets from each door to the plaza, decor rules gated by beauty
- [x] `world/`: Terrain + lagoon, Streets, instanced Decor, `BuildingSlot` (appear, rebuild with scaffolding,
      collapse, crack, upgrade; reduced motion)
- [x] `effects/` registry: Sky/fog, Lights (mood), Colour (smog/beauty saturation, lamps), Clouds (smog + fair)
- [x] `SceneState { smog, beauty, mood }` + `sceneStateFrom`; sandbox with stories and URL params
- [x] Tests: catalogue at every level, ruins monotonic + deterministic, streets connected, decor stable, timing

## Next
- [ ] Smooth on a mid-range Android phone in a 390 px WebView (check with the real device)
- [ ] Ideas: day/night, seasons, weather knob, small walking people, boats on the lagoon
