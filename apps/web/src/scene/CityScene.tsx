import { useEffect, useMemo, useRef, type ComponentRef, type ReactElement, type RefObject } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { MapControls, OrthographicCamera } from "@react-three/drei";
import type { CityView } from "@busola/engine";
import { Atmosphere } from "./atmosphere/Atmosphere";
import { BuildingSlot } from "./BuildingSlot";
import { Decor } from "./Decor";
import { unlockedRings } from "./layout/hex";
import { roadEdges } from "./layout/roads";
import { Roads } from "./Roads";
import type { SceneState, ToolName } from "./sceneState";
import { Terrain, islandRadius } from "./Terrain";

type MapControlsImpl = ComponentRef<typeof MapControls>;

export type CityProps = {
  view: CityView;
  scene: SceneState;
  /** Called when a tool building is clicked (M2). */
  onToolClick?: (name: ToolName) => void;
};

/** Keeps the pan target near the island so the user cannot get lost. */
function useClampedPan(controls: RefObject<MapControlsImpl | null>, maxPan: number) {
  return () => {
    const c = controls.current;
    if (!c) return;
    const over = Math.hypot(c.target.x, c.target.z) - maxPan;
    if (over <= 0) return;
    const k = over / Math.hypot(c.target.x, c.target.z);
    const dx = c.target.x * k;
    const dz = c.target.z * k;
    c.target.x -= dx;
    c.target.z -= dz;
    c.object.position.x -= dx;
    c.object.position.z -= dz;
  };
}

function Rig({ radius }: { radius: number }): ReactElement {
  const controls = useRef<MapControlsImpl | null>(null);
  const size = useThree((s) => s.size);
  const fit = Math.min(size.width, size.height) / (radius * 2.1);
  const clamp = useClampedPan(controls, radius * 0.6);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    camera.zoom = fit;
    camera.updateProjectionMatrix();
  }, [camera, fit]);
  return (
    <>
      <OrthographicCamera makeDefault position={[20, 28, 20]} zoom={fit} near={0.1} far={300} />
      <MapControls
        ref={controls}
        makeDefault
        enableRotate={false}
        screenSpacePanning={false}
        minZoom={fit * 0.6}
        maxZoom={fit * 3.5}
        onChange={clamp}
      />
    </>
  );
}

/** The 3D city: a procedural low-poly island seen from an isometric camera. Pure display, no data access. */
export function CityScene({ view, scene }: CityProps): ReactElement {
  const rings = unlockedRings(view.slots);
  const edges = useMemo(
    () =>
      roadEdges(
        view.slots.filter((s) => s.state !== "empty"),
        rings,
      ),
    [view.slots, rings],
  );
  return (
    <Canvas dpr={[1, 2]} shadows flat style={{ width: "100%", height: "100%", touchAction: "none" }}>
      <Atmosphere smog={scene.smog} />
      <hemisphereLight args={["#fff4dc", "#8fb06a", 0.9]} />
      <directionalLight
        position={[10, 16, 6]}
        intensity={2.4}
        color="#fff0cf"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-camera-near={1}
        shadow-camera-far={60}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
      <Rig radius={islandRadius(rings)} />
      <Terrain rings={rings} />
      <Roads edges={edges} />
      <Decor slots={view.slots} rings={rings} />
      {view.slots.map((s) => (
        <BuildingSlot key={s.index} slot={s} />
      ))}
    </Canvas>
  );
}
