import { useMemo, useRef, type ReactElement } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Mood } from "../sceneState";
import type { EffectProps } from "./types";

/** Light per mood; add a mood here and in sceneState.ts. */
const MOODS: Record<Mood, { sun: string; fill: string; ground: string; intensity: number }> = {
  happy: { sun: "#fff0cf", fill: "#fff4dc", ground: "#9cc46e", intensity: 2.6 },
  neutral: { sun: "#fbf2e0", fill: "#f4f1e6", ground: "#93b56e", intensity: 2.3 },
  tired: { sun: "#e8e6e0", fill: "#e4e6e8", ground: "#8ea07a", intensity: 2.0 },
  sad: { sun: "#cfd8e6", fill: "#d3d9e2", ground: "#86948a", intensity: 1.7 },
};

const MOON = new THREE.Color("#9fb4e8");
const NIGHT_GROUND = new THREE.Color("#2c3550");

/** One shadow-casting sun sized to the island and a soft sky/ground fill, warmer on a happy city, moonlit at night. */
export function Lights({ scene, radius }: EffectProps): ReactElement {
  const sun = useRef<THREE.DirectionalLight>(null);
  const fill = useRef<THREE.HemisphereLight>(null);
  const target = useMemo(() => {
    const m = MOODS[scene.mood];
    const n = scene.night;
    return {
      sun: new THREE.Color(m.sun).lerp(MOON, n),
      fill: new THREE.Color(m.fill).lerp(MOON, 0.7 * n),
      ground: new THREE.Color(m.ground).lerp(NIGHT_GROUND, 0.8 * n),
      intensity: m.intensity * (1 - 0.6 * n),
      fillIntensity: 1 - 0.55 * n,
    };
  }, [scene.mood, scene.night]);
  useFrame((_, dt) => {
    const k = Math.min(1, dt * 2);
    sun.current?.color.lerp(target.sun, k);
    fill.current?.color.lerp(target.fill, k);
    fill.current?.groundColor.lerp(target.ground, k);
    if (sun.current) sun.current.intensity += (target.intensity - sun.current.intensity) * k;
    if (fill.current) fill.current.intensity += (target.fillIntensity - fill.current.intensity) * k;
  });
  const r = radius + 2;
  return (
    <>
      <hemisphereLight ref={fill} args={["#fff4dc", "#9cc46e", 1.0]} />
      <directionalLight
        key={Math.round(r)}
        ref={sun}
        position={[12, 20, 8]}
        intensity={2.6}
        color="#fff0cf"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-r}
        shadow-camera-right={r}
        shadow-camera-top={r}
        shadow-camera-bottom={-r}
        shadow-camera-near={1}
        shadow-camera-far={70}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
    </>
  );
}
