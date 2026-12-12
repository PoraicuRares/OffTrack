import * as THREE from "three";
import type { Part } from "./parts";

const v = new THREE.Vector3();
const n = new THREE.Vector3();
const normalMatrix = new THREE.Matrix3();
const full = new THREE.Matrix4();

/** One geometry with vertex colours; group 0 = lit parts, group 1 = glowing parts. */
export function mergeGeometry(parts: readonly Part[], pre?: THREE.Matrix4): THREE.BufferGeometry {
  const ordered = [...parts.filter((p) => !p.glow), ...parts.filter((p) => p.glow)];
  const count = ordered.reduce((sum, p) => sum + p.geo.attributes.position!.count, 0);
  const position = new Float32Array(count * 3);
  const normal = new Float32Array(count * 3);
  const color = new Float32Array(count * 3);
  let o = 0;
  let lit = 0;
  for (const p of ordered) {
    full.copy(p.matrix);
    if (pre) full.premultiply(pre);
    normalMatrix.getNormalMatrix(full);
    const pos = p.geo.attributes.position!;
    const nor = p.geo.attributes.normal!;
    for (let i = 0; i < pos.count; i++, o++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(full);
      n.fromBufferAttribute(nor, i).applyMatrix3(normalMatrix).normalize();
      const k = o * 3;
      position[k] = v.x;
      position[k + 1] = v.y;
      position[k + 2] = v.z;
      normal[k] = n.x;
      normal[k + 1] = n.y;
      normal[k + 2] = n.z;
      color[k] = p.color.r;
      color[k + 1] = p.color.g;
      color[k + 2] = p.color.b;
    }
    if (!p.glow) lit = o;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(position, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
  g.setAttribute("color", new THREE.BufferAttribute(color, 3));
  g.addGroup(0, lit, 0);
  if (count > lit) g.addGroup(lit, count - lit, 1);
  g.computeBoundingSphere();
  return g;
}

export type Merged = {
  geometry: THREE.BufferGeometry;
  anims: { name: string; geometry: THREE.BufferGeometry; pivot: THREE.Matrix4 }[];
};

/** Static parts in one geometry; each animated group in its own, expressed around its pivot. */
export function mergeParts(parts: readonly Part[], pivots: ReadonlyMap<string, THREE.Matrix4>): Merged {
  const anims = [...pivots].flatMap(([name, pivot]) => {
    const own = parts.filter((p) => p.anim === name);
    return own.length ? [{ name, pivot, geometry: mergeGeometry(own, pivot.clone().invert()) }] : [];
  });
  return { geometry: mergeGeometry(parts.filter((p) => !p.anim || !pivots.has(p.anim))), anims };
}
