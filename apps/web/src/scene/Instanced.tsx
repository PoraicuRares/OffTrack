import { useLayoutEffect, useMemo, useRef, type ReactElement } from "react";
import type * as THREE from "three";
import { batch, type Batch } from "./instances";

function InstancedBatch({ geometry, material, matrices }: Batch): ReactElement {
  const mesh = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    matrices.forEach((m, i) => mesh.current?.setMatrixAt(i, m));
    if (mesh.current) mesh.current.instanceMatrix.needsUpdate = true;
  }, [matrices]);
  return (
    <instancedMesh
      ref={mesh}
      args={[geometry, material, matrices.length]}
      castShadow
      receiveShadow
      frustumCulled={false}
    />
  );
}

/** Draws static props with instancing. */
export function Instanced({ objects }: { objects: THREE.Object3D[] }): ReactElement {
  const batches = useMemo(() => batch(objects), [objects]);
  return (
    <>
      {batches.map((b) => (
        <InstancedBatch key={`${b.id}|${b.matrices.length}`} {...b} />
      ))}
    </>
  );
}
