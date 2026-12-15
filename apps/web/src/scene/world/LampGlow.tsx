import { useEffect, useLayoutEffect, useMemo, useRef, type ReactElement } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { SceneState } from "../sceneState";
import type { DecorItem } from "../plan/decorPlan";
import { damp } from "../transitions/timing";

const LAMP_TOP = 0.62;
const halo = new THREE.SphereGeometry(0.2, 10, 8);
const pool = new THREE.CircleGeometry(0.55, 20).rotateX(-Math.PI / 2);
const glow = (color: string) =>
  new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });

/**
 * Warm halos on the street lamps and pools of light under them at night: a healthy city looks alive after dark.
 * Smog dims them (a sick city's lamps go out, see `lampGlow`).
 */
export function LampGlow({ items, scene }: { items: readonly DecorItem[]; scene: SceneState }): ReactElement | null {
  const lamps = useMemo(() => items.filter((it) => it.kind === "lamp"), [items]);
  const halos = useRef<THREE.InstancedMesh>(null);
  const pools = useRef<THREE.InstancedMesh>(null);
  const materials = useMemo(() => ({ halo: glow("#ffd27a"), pool: glow("#ffb84d") }), []);
  useEffect(() => () => {
    materials.halo.dispose();
    materials.pool.dispose();
  }, [materials]);
  const level = useRef(0);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    lamps.forEach((it, i) => {
      halos.current?.setMatrixAt(i, m.makeTranslation(it.x, it.y + LAMP_TOP * it.s, it.z));
      pools.current?.setMatrixAt(i, m.makeTranslation(it.x, it.y + 0.05, it.z));
    });
    for (const mesh of [halos.current, pools.current]) {
      if (!mesh) continue;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }, [lamps]);
  useFrame((_, dt) => {
    const alive = Math.max(0, 1 - scene.smog / 70);
    level.current = damp(level.current, scene.night * alive, Math.min(dt, 0.1), 1.5, 0.005);
    materials.halo.opacity = 0.55 * level.current;
    materials.pool.opacity = 0.32 * level.current;
    materials.halo.visible = materials.pool.visible = level.current > 0.01;
  });
  if (!lamps.length) return null;
  return (
    <>
      <instancedMesh key={`h${lamps.length}`} ref={halos} args={[halo, materials.halo, lamps.length]} renderOrder={2} />
      <instancedMesh key={`p${lamps.length}`} ref={pools} args={[pool, materials.pool, lamps.length]} renderOrder={1} />
    </>
  );
}
