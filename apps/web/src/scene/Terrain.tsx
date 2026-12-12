import { useMemo, useRef, type ReactElement } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { HEX_W } from "./layout/hex";
import { mat } from "./geometry/materials";
import { palette } from "./geometry/palette";
import { damp } from "./transitions/timing";

/** Island radius for `rings` unlocked rings: one decor ring beyond the outermost slot, plus a shore. */
export const islandRadius = (rings: number) => (rings + 1) * HEX_W + 0.9;

function blob(radius: number): THREE.Shape {
  const s = new THREE.Shape();
  const n = 72;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r =
      radius * (1 + 0.05 * Math.sin(3 * a + 1.3) + 0.035 * Math.sin(5 * a + 0.4) + 0.02 * Math.sin(9 * a));
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  return s;
}

/** Slab with its top at y = 0 (shape y → world z). */
function slab(radius: number, depth: number): THREE.ExtrudeGeometry {
  return new THREE.ExtrudeGeometry(blob(radius), { depth, bevelEnabled: false, curveSegments: 1 }).rotateX(
    Math.PI / 2,
  );
}

/** Scale that eases from the previous island size to the new one. */
function useGrowth(radius: number) {
  const group = useRef<THREE.Group>(null);
  const shown = useRef(radius);
  useFrame((_, dt) => {
    shown.current = damp(shown.current, radius, Math.min(dt, 0.1));
    const k = shown.current / radius;
    group.current?.scale.set(k, 1, k);
  });
  return group;
}

/** One continuous grass island with a rounded organic edge, sand rim and water around it. */
export function Terrain({ rings }: { rings: number }): ReactElement {
  const radius = islandRadius(rings);
  const grass = useMemo(() => slab(radius, 0.6), [radius]);
  const rim = useMemo(() => slab(radius + 0.45, 0.5), [radius]);
  const island = useGrowth(radius);
  return (
    <group>
      <group ref={island}>
        <mesh geometry={grass} material={[mat(palette.grass), mat(palette.soil)]} receiveShadow />
        <mesh
          geometry={rim}
          material={[mat(palette.sand), mat(palette.sand)]}
          position={[0, -0.07, 0]}
          receiveShadow
        />
      </group>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.32, 0]}
        material={mat(palette.water)}
        receiveShadow
      >
        <planeGeometry args={[400, 400]} />
      </mesh>
    </group>
  );
}
