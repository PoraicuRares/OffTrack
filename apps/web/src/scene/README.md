# `src/scene` — the 3D city

Pure display: `<CityScene view={CityView} scene?={SceneState} />`. No data access, no bridge. Public API in
`index.ts`; everything else here is internal.

```
CityScene.tsx      canvas: effects + camera rig + terrain + streets + decor + one BuildingSlot per slot
sceneState.ts      SceneState { smog, beauty, mood, night } + sceneStateFrom(view, now) (the default derivation)
config.ts          sizes: hex, yard, streets, island radius per ring, water level
core/              random (seeded), hex maths, Builder (low-poly parts), mergeGeometry, the 2 shared materials
catalog/           WHAT things look like: building types, skins, ruin styles, decor kinds, palette
plan/              WHERE things go: island shape, streets (door → plaza), decor rules
world/             React meshes: Terrain (island + lagoon), Streets, Decor (instanced), BuildingSlot (+ animations)
effects/           React components that read SceneState: Sky (fog, night), Lights (mood, moon), Colour (saturation, lamps), Clouds, Stars
transitions/       pure animation timing (tested) + reduced-motion hook
debug/             SceneSandbox (leva) on real engine views: seed, buildings, points, smog/beauty/mood, stories
```

## How the city is decided (all deterministic)

The engine gives each slot `{ q, r, state, seed, level, damage }` (ARCHITECTURE §4/§5):

- **type** = `typeFor(seed, ring)` (ring 0 is always the landmark; inner rings lean to town, outer to country),
  **skin** = `skinFor(seed)`. Same user → same city on every load.
- **level 0..3**: older buildings develop (more floors, porches, flowers, flags…).
- **damage 0..15**: 0 = whole; 1..9 = the next building to fall cracks as points rise; 10..15 = a ruin, its stage
  and **ruin style** (crumble, burnt, collapsed, overgrown, split) fixed by its seed. Every stage only breaks more
  than the previous one (tested).
- Random streams are keyed by seed + a name (`rndFor(seed, "type")`), never by order, so adding one thing never
  reshuffles another.

## Add things

| You want | Do this |
|---|---|
| a building type | new `BuildingType` in `catalog/buildings/<group>.ts` (`build({ b, skin, level, rnd })` with the `kit.ts` helpers; stay within radius ~1 and use `level`), add it to its group array. `catalog.test.ts` checks it at every level. |
| a skin | add a `Skin` to `catalog/skins.ts` |
| a ruin style | add a `RuinStyle` to `catalog/ruins.ts` (`apply(ctx)` gets the parts and `t` 0..1; use `knockDown`, `bend`, `stain`, `rubble`); the monotonic test covers it |
| a decor kind | add to `DECOR` in `catalog/decor.ts` (`variants`, `build(b, variant)`) |
| decor somewhere | a `DecorRule` in `plan/decorPlan.ts`, add it to `DECOR_RULES`. Gate with `beauty >= need` and keep the random keyed by position so props never move |
| a visual effect | a component `(props: EffectProps)` in `effects/`, add it to `EFFECTS` |
| a SceneState knob (e.g. `weather`) | add it to `SceneState` + `DEFAULT_SCENE_STATE`, derive it in `sceneStateFrom`, read it in an effect, add a leva control in `debug/SceneSandbox.tsx` |
| a slot animation | a `Change` in `transitions/timing.ts` (`changeFor`, `changeSeconds`, a pose fn + test), play it in `world/BuildingSlot.tsx` |

## Rules of thumb

- Geometry is merged: one mesh per building (plus one per animated part), decor instanced per kind+variant.
  Colours are vertex colours; only `cityMaterial` (lit) and `glowMaterial` (lamps/windows) exist, so smog and
  beauty restyle everything through two uniforms.
- Keep everything a pure function of `(seed, level, damage)` and cache it (`world/buildingGeometry.ts`).
- Respect `useReducedMotion()`: no shake, dust or bounce.

## Look at it

`npm run dev` in `apps/web`, open http://localhost:5173. URL params: `user`, `buildings`, `points`, `smog`,
`beauty`, `mood`, `demo=0` (hides the panel).
