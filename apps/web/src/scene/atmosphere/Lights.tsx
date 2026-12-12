import { useMemo, useRef, type ReactElement } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Mood } from "../sceneState";

const MOODS: Record<Mood, { sun: string; fill: string; intensity: number }> = {
  happy: { sun: "#fff0cf", fill: "#fff4dc", intensity: 2.5 },
  neutral: { sun: "#fbf2e0", fill: "#f4f1e6", intensity: 2.25 },
  tired: { sun: "#e8e6e0", fill: "#e4e6e8", intensity: 1.95 },
  sad: { sun: "#cfd8e6", fill: "#d3d9e2", intensity: 1.65 },
};

/** One shadow-casting sun and a soft fill light, warmer on a happy city. */
export function Lights({ mood }: { mood: Mood }): ReactElement {
  const sun = useRef<THREE.DirectionalLight>(null);
  const fill = useRef<THREE.HemisphereLight>(null);
  const target = useMemo(() => {
    const m = MOODS[mood];
    return { sun: new THREE.Color(m.sun), fill: new THREE.Color(m.fill), intensity: m.intensity };
  }, [mood]);
  useFrame((_, dt) => {
    const k = Math.min(1, dt * 2);
    sun.current?.color.lerp(target.sun, k);
    fill.current?.color.lerp(target.fill, k);
    if (sun.current) sun.current.intensity += (target.intensity - sun.current.intensity) * k;
  });
  return (
    <>
      <hemisphereLight ref={fill} args={["#fff4dc", "#8fb06a", 0.9]} />
      <directionalLight
        ref={sun}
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
    </>
  );
}
