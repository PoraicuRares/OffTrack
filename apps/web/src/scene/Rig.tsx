import { useEffect, useRef, type ComponentRef, type ReactElement, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { MapControls, OrthographicCamera } from "@react-three/drei";
import type { Camera, OrthographicCamera as Ortho } from "three";
import { damp } from "./transitions/timing";
import { CAMERA_POSITION } from "./config";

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

/** Glides the view to `center` (a friend's island, or back home) without changing the camera angle. */
function useGlideTo(controls: RefObject<MapControlsImpl | null>, center: { x: number; z: number }) {
  const goal = useRef<{ x: number; z: number } | null>(null);
  useEffect(() => {
    goal.current = center;
  }, [center.x, center.z]); // eslint-disable-line react-hooks/exhaustive-deps
  useFrame((_, dt) => {
    const c = controls.current;
    if (!c || !goal.current) return;
    const k = 1 - Math.exp(-4 * Math.min(dt, 0.1));
    const dx = (goal.current.x - c.target.x) * k;
    const dz = (goal.current.z - c.target.z) * k;
    c.target.x += dx;
    c.target.z += dz;
    c.object.position.x += dx;
    c.object.position.z += dz;
    c.update();
    if (Math.hypot(goal.current.x - c.target.x, goal.current.z - c.target.z) < 0.01) goal.current = null;
  });
}

const HOME = { x: 0, z: 0 };

/**
 * Isometric camera with pan and zoom, no rotation. `world` is how far friends' islands reach: zooming out (or
 * `focus`ing the whole world) shows them; `focus` frames one island, ours by default.
 */
export function Rig({ radius, world = radius, focus }: { radius: number; world?: number; focus?: { x: number; z: number; radius: number; pad?: number } }): ReactElement {
  const controls = useRef<MapControlsImpl | null>(null);
  const size = useThree((s) => s.size);
  const fitFor = (r: number, pad = 0) => Math.max(1, Math.min(size.width, size.height) - pad * 2) / (r * 2.1);
  const fit = fitFor(focus?.radius ?? radius, focus?.pad);
  const clamp = useClampedPan(controls, world > radius ? world * 0.85 : radius * 0.6);
  useFittedZoom(fit);
  useGlideTo(controls, focus ?? HOME);
  return (
    <>
      {/* Ground between the camera and the target is cut by a positive `near`: zoomed out, that showed as a grey band
          at the bottom of the screen. A negative near keeps the whole sea in front of the lens. */}
      <OrthographicCamera makeDefault position={CAMERA_POSITION} near={-2500} far={2500} />
      <MapControls
        ref={controls}
        makeDefault
        enableRotate={false}
        screenSpacePanning={false}
        minZoom={Math.min(fitFor(world, focus?.pad) * 0.9, fitFor(radius) * 0.6)}
        maxZoom={fitFor(radius) * 3.5}
        onChange={clamp}
      />
    </>
  );
}
