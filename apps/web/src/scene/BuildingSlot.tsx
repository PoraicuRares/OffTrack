import { useMemo, type ReactElement } from "react";
import type { SlotView } from "@busola/engine";
import { makeBuilding, makeRubble } from "./geometry/buildings";
import { hashInts, mulberry32 } from "./layout/random";
import { hexToWorld } from "./layout/hex";

/** Renders one slot: standing building or ruin, with a small seeded offset and rotation. */
export function BuildingSlot({ slot }: { slot: SlotView }): ReactElement | null {
  const { index, q, r, state, model } = slot;
  const object = useMemo(() => {
    const seed = hashInts(index, 7);
    if (state === "intact") return makeBuilding(model);
    if (state === "ruin") return makeRubble(seed);
    return null;
  }, [index, state, model]);
  const place = useMemo(() => {
    const rnd = mulberry32(hashInts(index, 3));
    const c = hexToWorld(q, r);
    return {
      x: c.x + (rnd() - 0.5) * 0.3,
      z: c.z + (rnd() - 0.5) * 0.3,
      ry: Math.floor(rnd() * 4) * (Math.PI / 2) + (rnd() - 0.5) * 0.3,
    };
  }, [index, q, r]);
  if (!object) return null;
  return <primitive object={object} position={[place.x, 0.02, place.z]} rotation={[0, place.ry, 0]} />;
}
