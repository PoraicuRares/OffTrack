import * as THREE from "three";

export type Batch = {
  id: string;
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  matrices: THREE.Matrix4[];
};

/** Turns many small objects into one batch per (geometry, material), to draw each with a single call. */
export function batch(objects: THREE.Object3D[]): Batch[] {
  const batches = new Map<string, Batch>();
  for (const object of objects) {
    object.updateMatrixWorld(true);
    object.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const material = child.material as THREE.Material;
      const id = `${child.geometry.uuid}|${material.uuid}`;
      const entry: Batch = batches.get(id) ?? { id, geometry: child.geometry, material, matrices: [] };
      entry.matrices.push(child.matrixWorld.clone());
      batches.set(id, entry);
    });
  }
  return [...batches.values()];
}
