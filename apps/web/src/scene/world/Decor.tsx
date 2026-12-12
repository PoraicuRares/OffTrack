import { useLayoutEffect, useMemo, useRef, type ReactElement } from "react";
import * as THREE from "three";
import { DECOR } from "../catalog/decor";
import { CITY_MATERIALS } from "../core/material";
import { mergeGeometry } from "../core/merge";
import { Builder, placeMatrix } from "../core/parts";
import type { DecorItem } from "../plan/decorPlan";

const shapes = new Map<string, THREE.BufferGeometry>();
function shapeOf(kind: string, variant: number): THREE.BufferGeometry {
  const key = `${kind}:${variant}`;
  let g = shapes.get(key);
  if (!g) {
    const b = new Builder();
    DECOR.get(kind)?.build(b, variant);
    shapes.set(key, (g = mergeGeometry(b.parts)));
  }
  return g;
}

function Batch({ geometry, items }: { geometry: THREE.BufferGeometry; items: DecorItem[] }): ReactElement {
  const mesh = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    items.forEach((it, i) => mesh.current?.setMatrixAt(i, placeMatrix({ x: it.x, y: it.y, z: it.z, ry: it.ry, s: it.s })));
    if (mesh.current) {
      mesh.current.instanceMatrix.needsUpdate = true;
      mesh.current.computeBoundingSphere();
    }
  }, [items]);
  return <instancedMesh ref={mesh} args={[geometry, CITY_MATERIALS, items.length]} castShadow receiveShadow />;
}

/** All props, one instanced draw per kind and variant. */
export function Decor({ items }: { items: readonly DecorItem[] }): ReactElement {
  const batches = useMemo(() => {
    const groups = new Map<string, DecorItem[]>();
    for (const it of items) {
      const key = `${it.kind}:${it.variant}`;
      const list = groups.get(key);
      if (list) list.push(it);
      else groups.set(key, [it]);
    }
    return [...groups].map(([key, list]) => {
      const [kind, variant] = key.split(":") as [string, string];
      return { key: `${key}:${list.length}`, geometry: shapeOf(kind, Number(variant)), items: list };
    });
  }, [items]);
  return (
    <>
      {batches.map((b) => (
        <Batch key={b.key} geometry={b.geometry} items={b.items} />
      ))}
    </>
  );
}
