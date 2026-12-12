import { useMemo, type ReactElement } from "react";
import type * as THREE from "three";
import type { SlotView } from "@busola/engine";
import { makeBench, makeFlowers, makeLamp, makeTree } from "./geometry/props";
import { hexRing, hexToWorld, ringOf, type Axial } from "./layout/hex";
import { hashInts, mulberry32 } from "./layout/random";

type Item = { key: string; object: THREE.Object3D; x: number; z: number; ry: number };

type Props = { slots: SlotView[]; rings: number; taken: Axial[] };

/** Empty slots become flower patches; the outer decor ring gets trees, lamps and benches. */
export function Decor({ slots, rings, taken }: Props): ReactElement {
  const items = useMemo(() => {
    const out: Item[] = [];
    for (const s of slots) {
      if (s.state !== "empty" || ringOf(s.q, s.r) > rings) continue;
      const c = hexToWorld(s.q, s.r);
      out.push({ key: `f${s.index}`, object: makeFlowers(hashInts(s.index, 11)), x: c.x, z: c.z, ry: 0 });
    }
    hexRing(rings + 1).forEach((h, i) => {
      const rnd = mulberry32(hashInts(h.q, h.r, 5));
      const c = hexToWorld(h.q, h.r);
      const pick = rnd();
      const object =
        pick < 0.6
          ? makeTree(hashInts(i, 9))
          : pick < 0.8
            ? makeFlowers(i)
            : pick < 0.92
              ? makeLamp()
              : makeBench();
      out.push({
        key: `d${i}`,
        object,
        x: c.x + (rnd() - 0.5) * 0.8,
        z: c.z + (rnd() - 0.5) * 0.8,
        ry: rnd() * Math.PI * 2,
      });
    });
    return out;
  }, [slots, rings]);
  // Tool buildings stand on decor hexes; hide what was there.
  const blocked = taken.map((h) => hexToWorld(h.q, h.r));
  const free = items.filter((it) => blocked.every((b) => Math.hypot(it.x - b.x, it.z - b.z) > 1));
  return (
    <group>
      {free.map((it) => (
        <primitive key={it.key} object={it.object} position={[it.x, 0.02, it.z]} rotation={[0, it.ry, 0]} />
      ))}
    </group>
  );
}
