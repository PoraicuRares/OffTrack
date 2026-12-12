import { useMemo, useState, type ReactElement } from "react";
import { useFrame } from "@react-three/fiber";
import type { SlotView } from "@busola/engine";
import { makeBuilding, makeRubble } from "./geometry/buildings";
import { hashInts, mulberry32 } from "./layout/random";
import { hexToWorld } from "./layout/hex";
import { Collapse } from "./transitions/Collapse";
import { ScaffoldThenGrow } from "./transitions/ScaffoldThenGrow";
import { transitionFor, type Transition } from "./transitions/timing";

/** Remembers the previous state of a slot to know which animation the new one needs. */
function useTransition(state: SlotView["state"]) {
  const [track, setTrack] = useState<{ state: SlotView["state"]; kind: Transition | null; id: number }>({
    state,
    kind: null,
    id: 0,
  });
  if (track.state !== state) {
    setTrack({ state, kind: transitionFor(track.state, state), id: track.id + 1 });
  }
  return { ...track, done: () => setTrack((t) => ({ ...t, kind: null })) };
}

/** Renders one slot (building, ruin or nothing) with a small seeded offset, and animates its changes. */
export function BuildingSlot({ slot, reduced }: { slot: SlotView; reduced: boolean }): ReactElement | null {
  const { index, q, r, state, model } = slot;
  const { kind, id, done } = useTransition(state);
  const building = useMemo(() => makeBuilding(model), [model]);
  const rubble = useMemo(() => makeRubble(hashInts(index, 7)), [index]);
  const place = useMemo(() => {
    const rnd = mulberry32(hashInts(index, 3));
    const c = hexToWorld(q, r);
    return {
      x: c.x + (rnd() - 0.5) * 0.3,
      z: c.z + (rnd() - 0.5) * 0.3,
      ry: Math.floor(rnd() * 4) * (Math.PI / 2) + (rnd() - 0.5) * 0.3,
    };
  }, [index, q, r]);
  useFrame((_, dt) => {
    const blades = building.getObjectByName("blades");
    if (blades && !reduced) blades.rotation.z += dt;
  });
  if (state === "empty") return null;
  return (
    <group position={[place.x, 0.02, place.z]} rotation={[0, place.ry, 0]}>
      {kind === "collapse" && <Collapse key={id} building={building} reduced={reduced} onDone={done} />}
      {kind === "rebuild" && (
        <ScaffoldThenGrow key={id} building={building} reduced={reduced} onDone={done} />
      )}
      {kind === null && <primitive object={state === "ruin" ? rubble : building} />}
    </group>
  );
}
