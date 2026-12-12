import { useRef, type ReactElement } from "react";
import { useFrame } from "@react-three/fiber";
import type * as THREE from "three";
import { CITY_MATERIALS } from "../core/material";
import { hexToWorld } from "../core/hex";
import { frontAngle } from "../plan/streets";
import { scaffolding } from "./buildingGeometry";

/**
 * The empty slot where the next building goes, framed by scaffolding that rises with every good decision
 * (`progress` 1..2 of 3; at 3 the building itself appears).
 */
export function ConstructionSite({ q, r, progress, reduced }: { q: number; r: number; progress: number; reduced: boolean }): ReactElement {
  const frame = useRef<THREE.Group>(null);
  const target = 0.35 + 0.3 * progress;
  useFrame((_, dt) => {
    const g = frame.current;
    if (!g) return;
    g.scale.y = reduced ? target : g.scale.y + (target - g.scale.y) * Math.min(1, dt * 3);
  });
  const c = hexToWorld({ q, r });
  return (
    <group position={[c.x, 0.02, c.z]} rotation={[0, frontAngle({ q, r }), 0]}>
      <group ref={frame} scale={[1, reduced ? target : 0.01, 1]}>
        <mesh geometry={scaffolding()} material={CITY_MATERIALS} castShadow />
      </group>
    </group>
  );
}
