# Lane 03 — web-scene (`apps/web/src/scene`)

**Owns:** `apps/web/src/scene/**`.
**Spec:** ARCHITECTURE §8 (Look, Grid and terrain, Camera, Scene input, How the scene reacts, Debug panel,
Performance), §14 (web/scene), §16 (Visual style, reduced motion). Visual brief: `docs/CITY-3D-BRIEF.md`.
**Hard rules:** everything procedural (no glTF/glb, no files in `public/models`); no fetch, no context, no HUD,
no city math (ruins/buildings come from `CityView`, atmosphere from `SceneState`).
**Depends on:** nothing — use fixtures in `src/scene/fixtures.ts` (`CityView`s: clean, half ruined, full ruins,
19 buildings) and the leva panel. Delete the fixtures once `web-app` wires real data.
**Provides to `web-app`:**
```ts
// src/scene/sceneState.ts
export type SceneState = { smog: number; traffic: number; mood: "happy" | "neutral" | "tired" | "sad";
  tools: { posta: boolean; paza: boolean; santier: boolean } };
export const DEFAULT_SCENE_STATE: SceneState; // clean, happy city
// src/scene/CityScene.tsx
export function CityScene(props: { view: CityView; scene: SceneState; onToolClick?: (name: keyof SceneState["tools"]) => void }): JSX.Element;
```
Freeze these signatures in M1 (first PR) so `web-app` can code against them.

## M1 — Static city (first PR: signatures + something on screen)
- [x] `sceneState.ts`, `CityScene` with ortho isometric camera, `MapControls` (no rotation, zoom/pan limits), sun + hemisphere light
- [x] `layout/`: axial hex → world, seeded offset/rotation, unlocked rings from `buildings_total`, decor ring, road graph — unit tests
- [x] `geometry/`: shared palette + materials (`flatShading`), house per variant key (`house_coral`, `house_blue`,
      `house_yellow`, `house_tall`, `market`, `windmill`, `tower`), rubble, scaffolding, trees, lamps, benches, flowers
- [x] `Terrain`: organic grass island + turquoise water; `BuildingSlot`: intact / ruin / empty
- [x] `debug/DebugPanel` (leva): sliders + mood + tools + buildings (drives a local fixture `CityView`); hidden with `?demo=0`
- Done by `lead` in `lead/city-m1` (also mounts `SceneSandbox` in `main.tsx` until `web-app` replaces it). Sandbox URL params: `?buildings=19&ruins=6&smog=50&traffic=…&demo=0`.
- Island size = outermost *occupied* ring (not `buildings_total`), because the engine shuffles occupied slots over all 19. Smog so far = sky + fog only; the rest is M2.

## M2 — Reactions
- [x] `transitions/`: collapse (sink/shake 0.6 s + dust → rubble), scaffoldThenGrow (1.5 s scaffolding → scale 0→1 bounce); island grows smoothly on ring unlock
- [x] `atmosphere/`: smog (fog, sky blue→grey→dark, desaturation, clouds; trees grey + lamps off at high values), mood warmth
- [x] `traffic/`: `InstancedMesh` cars on the road graph, slower + bunching with traffic
- [x] `tools/`: Posta (cars enter, traffic thins), Paza lighthouse (beam pushes clouds), Santier crane; click → `onToolClick`
- [x] leva buttons **O zi bună**, **O săptămână de scroll**, **O lună de doomscroll** animate values gradually
- [x] `prefers-reduced-motion`: skip shake/dust/bounce, keep fades; pure timing functions unit-tested

- M2 notes: with `prefers-reduced-motion` there is no shake, dust or bounce (buildings still sink and grow gently). Sandbox URL params: `mood`, `posta`, `paza`, `santier`.

## M3 — Performance pass
- [x] `<Canvas dpr={[1, 2]}>`, instancing for trees/cars/flowers, geometries/materials created once, one shadow light, moderate shadow map
- [ ] Smooth on a mid-range Android phone in a 390 px WebView (check with the real device)
- M3 notes: the phone check is still open (only run in headless Chrome with software WebGL, no frame rate measured).
