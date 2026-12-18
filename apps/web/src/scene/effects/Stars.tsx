import { useEffect, useMemo, useRef, type ReactElement } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { WATER_LEVEL } from "../config";
import { rndFor } from "../core/random";
import { damp } from "../transitions/timing";
import type { EffectProps } from "./types";

const COUNT = 1800;

/**
 * Stars mirrored on the sea around the island at night (23:00–05:00 is when Reels cost double: the city shows
 * it). The isometric camera looks down, so the sea is what surrounds the island on screen.
 */
export function Stars({ scene, world: radius }: EffectProps): ReactElement {
  const material = useRef<THREE.PointsMaterial>(null);
  const shown = useRef(scene.night);
  const geometry = useMemo(() => {
    const rnd = rndFor(7, "stars");
    const positions = new Float32Array(COUNT * 3);
    for (let i = 0; i < COUNT; i++) {
      const a = rnd() * Math.PI * 2;
      const r = radius * (1.25 + Math.sqrt(rnd()) * 7);
      positions.set([Math.cos(a) * r, WATER_LEVEL + 0.03, Math.sin(a) * r], i * 3);
    }
    return new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(positions, 3));
  }, [radius]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame((_, dt) => {
    shown.current = damp(shown.current, scene.night, Math.min(dt, 0.1), 1.5, 0.005);
    if (material.current) {
      material.current.opacity = Math.max(0, (shown.current - 0.3) / 0.7);
      material.current.visible = material.current.opacity > 0;
    }
  });
  return (
    <points geometry={geometry}>
      <pointsMaterial ref={material} color="#fff6d8" size={2.4} sizeAttenuation={false} transparent fog={false} depthWrite={false} opacity={0} />
    </points>
  );
}
