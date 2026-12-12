import { useMemo, type ReactElement } from "react";
import { Canvas } from "@react-three/fiber";
import type { CityView } from "@busola/engine";
import { islandRadius } from "./config";
import { EFFECTS } from "./effects";
import { planDecor } from "./plan/decorPlan";
import { islandShape, ringsInUse } from "./plan/island";
import { planStreets } from "./plan/streets";
import { Rig } from "./Rig";
import { sceneStateFrom, type SceneState } from "./sceneState";
import { useReducedMotion } from "./transitions/useReducedMotion";
import { BuildingSlot } from "./world/BuildingSlot";
import { Decor } from "./world/Decor";
import { Streets } from "./world/Streets";
import { Terrain } from "./world/Terrain";

export type CityProps = {
  view: CityView;
  /** Visual knobs; derived from `view` when left out. */
  scene?: SceneState;
};

/** Streets change only when a slot gets built, not on every city update. */
function useStreets(view: CityView, rings: number) {
  const built = view.slots
    .filter((s) => s.state !== "empty")
    .map((s) => `${s.q},${s.r}`)
    .join(";");
  return useMemo(() => {
    const hexes = built ? built.split(";").map((k) => k.split(",").map(Number) as [number, number]) : [];
    return planStreets(hexes.map(([q, r]) => ({ q, r })), rings);
  }, [built, rings]);
}

/** The 3D city: a procedural low-poly island seen from an isometric camera. Pure display, no data access. */
export function CityScene({ view, scene }: CityProps): ReactElement {
  const knobs = scene ?? sceneStateFrom(view);
  const reduced = useReducedMotion();
  const rings = ringsInUse(view.slots);
  const radius = islandRadius(rings);
  const shape = useMemo(() => islandShape(view.user_id), [view.user_id]);
  const streets = useStreets(view, rings);
  const beauty = Math.round(knobs.beauty / 4) * 4; // fewer decor rebuilds while a slider moves
  const looks = view.slots.map((s) => `${s.state}${s.level}${s.damage}`).join("");
  const decor = useMemo(
    () => planDecor({ view, rings, radius, shape, beauty, streets }),
    // `view` is read through `looks`, which changes whenever a slot's look does.
    [looks, view.user_id, rings, radius, shape, beauty, streets],
  );
  return (
    <Canvas dpr={[1, 2]} shadows flat style={{ width: "100%", height: "100%", touchAction: "none" }}>
      {EFFECTS.map((Effect, i) => (
        <Effect key={i} scene={knobs} radius={radius} reduced={reduced} />
      ))}
      <Rig radius={radius} />
      <Terrain radius={radius} shape={shape} seed={view.user_id} />
      <Streets segments={streets} />
      <Decor items={decor} />
      {view.slots.map((s) => (
        <BuildingSlot key={s.index} slot={s} reduced={reduced} />
      ))}
    </Canvas>
  );
}
