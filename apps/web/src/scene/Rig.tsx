import { useEffect, useRef, type ComponentRef, type ReactElement, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { MapControls, OrthographicCamera } from "@react-three/drei";
import type { Camera, OrthographicCamera as Ortho } from "three";
import { damp } from "./transitions/timing";

type MapControlsImpl = ComponentRef<typeof MapControls>;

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

/** Zooms so the island fits; eases there when the island grows, then leaves the zoom to the user. */
function useFittedZoom(fit: number) {
  const camera = useThree((s) => s.camera) as Ortho;
  const goal = useRef<number | null>(null);
  const framed = useRef<Camera | null>(null);
  useEffect(() => {
    if (framed.current === camera) goal.current = fit;
    else {
      framed.current = camera;
      camera.zoom = fit;
      camera.updateProjectionMatrix();
    }
  }, [camera, fit]);
  useFrame((_, dt) => {
    if (goal.current === null) return;
    camera.zoom = damp(camera.zoom, goal.current, Math.min(dt, 0.1));
    camera.updateProjectionMatrix();
    if (camera.zoom === goal.current) goal.current = null;
  });
}

/** Isometric camera with pan and zoom, no rotation. */
export function Rig({ radius }: { radius: number }): ReactElement {
  const controls = useRef<MapControlsImpl | null>(null);
  const size = useThree((s) => s.size);
  const fit = Math.min(size.width, size.height) / (radius * 2.1);
  const clamp = useClampedPan(controls, radius * 0.6);
  useFittedZoom(fit);
  return (
    <>
      <OrthographicCamera makeDefault position={[20, 28, 20]} near={0.1} far={300} />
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
