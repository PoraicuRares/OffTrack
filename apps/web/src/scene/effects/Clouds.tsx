import { useMemo, useRef, type ReactElement } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mulberry32 } from "../core/random";
import { damp } from "../transitions/timing";
import { MAX_FAIR_CLOUDS, MAX_SMOG_CLOUDS, fairClouds, smogClouds } from "./smog";
import type { EffectProps } from "./types";

const PUFFS = 3;

type Seed = { x: number; z: number; y: number; size: number };

/** One drifting layer of clouds; `count` of them are shown. */
function Layer({ seeds, count, color, opacity, height, speed, radius, reduced }: {
  seeds: Seed[];
  count: number;
  color: string;
  opacity: number;
  height: number;
  speed: number;
  radius: number;
  reduced: boolean;
}): ReactElement {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const time = useRef(0);
  const shown = useRef(count);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame((_, dt) => {
    const m = mesh.current;
    if (!m) return;
    if (!reduced) time.current += Math.min(dt, 0.1) * speed;
    shown.current = damp(shown.current, count, Math.min(dt, 0.1), 1.2, 0.05);
    const span = radius + 4;
    const n = Math.ceil(shown.current) * PUFFS;
    for (let i = 0; i < n; i++) {
      const c = seeds[Math.floor(i / PUFFS)]!;
      const side = (i % PUFFS) - 1;
      const x = ((c.x * span + time.current + span * 3) % (span * 2)) - span;
      const fade = Math.min(1, shown.current - Math.floor(i / PUFFS));
      dummy.position.set(x + side * c.size * 0.8, height + c.y - Math.abs(side) * 0.15, c.z * span);
      dummy.scale.setScalar(c.size * (side ? 0.7 : 1) * Math.max(0.01, fade));
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.count = n;
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, seeds.length * PUFFS]} frustumCulled={false}>
      <icosahedronGeometry args={[1, 1]} />
      <meshLambertMaterial color={color} transparent opacity={opacity} depthWrite={false} fog={false} flatShading />
    </instancedMesh>
  );
}

const seedsFor = (seed: number, n: number): Seed[] => {
  const rnd = mulberry32(seed);
  return Array.from({ length: n }, () => ({ x: rnd() * 2 - 1, z: rnd() * 2 - 1, y: rnd() * 1.5, size: 0.55 + rnd() * 0.5 }));
};

/** Grey smog clouds low over the city; a few white ones high up on a clear day. */
export function Clouds({ scene, radius, reduced }: EffectProps): ReactElement {
  const smog = useMemo(() => seedsFor(31, MAX_SMOG_CLOUDS), []);
  const fair = useMemo(() => seedsFor(77, MAX_FAIR_CLOUDS), []);
  return (
    <>
      <Layer seeds={smog} count={smogClouds(scene.smog)} color="#6f767e" opacity={0.5} height={4} speed={0.3} radius={radius} reduced={reduced} />
      <Layer seeds={fair} count={fairClouds(scene.smog, scene.beauty)} color="#ffffff" opacity={0.85} height={7} speed={0.18} radius={radius} reduced={reduced} />
    </>
  );
}
