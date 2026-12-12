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

/** One shadow-casting sun sized to the island and a soft sky/ground fill, warmer on a happy city. */
export function Lights({ scene, radius }: EffectProps): ReactElement {
  const sun = useRef<THREE.DirectionalLight>(null);
  const fill = useRef<THREE.HemisphereLight>(null);
  const target = useMemo(() => {
    const m = MOODS[scene.mood];
    return { sun: new THREE.Color(m.sun), fill: new THREE.Color(m.fill), ground: new THREE.Color(m.ground), intensity: m.intensity };
  }, [scene.mood]);
  useFrame((_, dt) => {
    const k = Math.min(1, dt * 2);
    sun.current?.color.lerp(target.sun, k);
    fill.current?.color.lerp(target.fill, k);
    fill.current?.groundColor.lerp(target.ground, k);
    if (sun.current) sun.current.intensity += (target.intensity - sun.current.intensity) * k;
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
