import { useMemo, useRef, type ReactElement, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mulberry32 } from "../layout/random";
import { damp } from "../transitions/timing";
import { MAX_CLOUDS, cloudCount } from "./smog";

const PUFFS = 3;
const SPAN = 9;

type Props = { level: RefObject<number>; paza: boolean; reduced: boolean };

/** Grey smog clouds drifting over the city; the lighthouse pushes them outwards. */
export function Clouds({ level, paza, reduced }: Props): ReactElement {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const push = useRef(0);
  const time = useRef(0);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const seeds = useMemo(() => {
    const rnd = mulberry32(31);
    return Array.from({ length: MAX_CLOUDS }, () => ({
      x: (rnd() - 0.5) * SPAN * 2,
      z: (rnd() - 0.5) * SPAN * 2,
      y: 4 + rnd() * 1.5,
      size: 0.5 + rnd() * 0.4,
    }));
  }, []);
  useFrame((_, dt) => {
    const m = mesh.current;
    if (!m) return;
    if (!reduced) time.current += Math.min(dt, 0.1) * 0.25;
    push.current = damp(push.current, paza ? 1 : 0, Math.min(dt, 0.1), 1.5);
    const count = cloudCount(level.current) * PUFFS;
    const away = 1 + push.current * 1.4;
    for (let i = 0; i < count; i++) {
      const c = seeds[Math.floor(i / PUFFS)]!;
      const side = (i % PUFFS) - 1;
      const x = ((c.x + time.current + SPAN * 3) % (SPAN * 2)) - SPAN;
      dummy.position.set(x * away + side * c.size * 0.8, c.y - Math.abs(side) * 0.15, c.z * away);
      dummy.scale.setScalar(c.size * (side ? 0.7 : 1));
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.count = count;
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, MAX_CLOUDS * PUFFS]} frustumCulled={false}>
      <icosahedronGeometry args={[1, 0]} />
      <meshLambertMaterial color="#6f767e" transparent opacity={0.45} depthWrite={false} fog={false} />
    </instancedMesh>
  );
}
