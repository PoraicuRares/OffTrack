import { useMemo, type ReactElement } from "react";
import { Canvas } from "@react-three/fiber";
import type { CityView } from "@busola/engine";
import { Atmosphere } from "./atmosphere/Atmosphere";
import { BuildingSlot } from "./BuildingSlot";
import { Decor } from "./Decor";
import { unlockedRings } from "./layout/hex";
import { roadEdges } from "./layout/roads";
import { Rig } from "./Rig";
import { Roads } from "./Roads";
import type { SceneState, ToolName } from "./sceneState";
import { Terrain, islandRadius } from "./Terrain";
import { Paza } from "./tools/Paza";
import { Posta } from "./tools/Posta";
import { Santier } from "./tools/Santier";
import { toolHex } from "./tools/spots";
import { Cars } from "./traffic/Cars";
import { useReducedMotion } from "./transitions/useReducedMotion";

export type CityProps = {
  view: CityView;
  scene: SceneState;
  /** Called when a tool building is clicked. */
  onToolClick?: (name: ToolName) => void;
};

const TOOLS = { posta: Posta, paza: Paza, santier: Santier };

/** Road edges; recomputed only when a slot becomes occupied, not on every city update. */
function useRoads(view: CityView, rings: number) {
  const occupied = view.slots
    .filter((s) => s.state !== "empty")
    .map((s) => `${s.q},${s.r}`)
    .join(";");
  return useMemo(() => {
    const hexes = occupied.split(";").map((key) => {
      const [q, r] = key.split(",").map(Number) as [number, number];
      return { q, r };
    });
    return roadEdges(occupied ? hexes : [], rings);
  }, [occupied, rings]);
}

/** The 3D city: a procedural low-poly island seen from an isometric camera. Pure display, no data access. */
export function CityScene({ view, scene, onToolClick }: CityProps): ReactElement {
  const reduced = useReducedMotion();
  const rings = unlockedRings(view.slots);
  const edges = useRoads(view, rings);
  const active = (Object.keys(TOOLS) as ToolName[]).filter((name) => scene.tools[name]);
  return (
    <Canvas dpr={[1, 2]} shadows flat style={{ width: "100%", height: "100%", touchAction: "none" }}>
      <Atmosphere smog={scene.smog} mood={scene.mood} paza={scene.tools.paza} reduced={reduced} />
      <Rig radius={islandRadius(rings)} />
      <Terrain rings={rings} />
      <Roads edges={edges} />
      <Decor slots={view.slots} rings={rings} taken={active.map((name) => toolHex(rings, name))} />
      {view.slots.map((s) => (
        <BuildingSlot key={s.index} slot={s} reduced={reduced} />
      ))}
      <Cars edges={edges} traffic={scene.traffic} posta={scene.tools.posta} />
      {active.map((name) => {
        const Tool = TOOLS[name];
        return <Tool key={name} rings={rings} reduced={reduced} onClick={onToolClick} />;
      })}
    </Canvas>
  );
}
