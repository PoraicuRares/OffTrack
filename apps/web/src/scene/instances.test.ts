import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { batch } from "./instances";

describe("batch", () => {
  it("groups meshes that share geometry and material, keeping their world transforms", () => {
    const geometry = new THREE.BoxGeometry();
    const material = new THREE.MeshBasicMaterial();
    const prop = (x: number) => {
      const group = new THREE.Group();
      group.position.x = x;
      group.add(new THREE.Mesh(geometry, material));
      group.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial()));
      return group;
    };
    const batches = batch([prop(1), prop(5)]);
    expect(batches).toHaveLength(3);
    const shared = batches.find((b) => b.material === material)!;
    expect(shared.matrices.map((m) => m.elements[12])).toEqual([1, 5]);
  });
});
