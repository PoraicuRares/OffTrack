import { useMemo, type ReactElement } from "react";
import { Html } from "@react-three/drei";
import type { CityView } from "@busola/engine";
import { islandRadius } from "../config";
import { islandShape, ringsInUse } from "../plan/island";
import { planStreets } from "../plan/streets";
import { BuildingSlot } from "./BuildingSlot";
import { Streets } from "./Streets";
import { Terrain } from "./Terrain";

const healthColour = (h: number) => (h >= 80 ? "#1D9E75" : h >= 50 ? "#C98A1B" : "#D85A30");

/** A friend's island out on the sea: island, streets and buildings (no decor or people: it is seen from afar). */
export function FriendIsland({ view, name, at, order, reduced, onSelect }: { view: CityView; name: string; at: { x: number; z: number }; order: number; reduced: boolean; onSelect: () => void }): ReactElement {
  const rings = ringsInUse(view.slots);
  const radius = islandRadius(rings);
  const shape = useMemo(() => islandShape(view.user_id), [view.user_id]);
  const built = view.slots.filter((s) => s.state !== "empty").map((s) => `${s.q},${s.r}`).join(";");
  const streets = useMemo(
    () => planStreets(built ? built.split(";").map((k) => { const [q, r] = k.split(",").map(Number); return { q: q!, r: r! }; }) : [], rings),
    [built, rings],
  );
  return (
    <group
      position={[at.x, 0, at.z]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Each lagoon a hair higher than the last, so overlapping lagoons never flicker. */}
      <Terrain radius={radius} shape={shape} seed={view.user_id} reach={1.8} lift={0.03 + order * 0.012} />
      <Streets segments={streets} />
      {view.slots.map((s) => (
        <BuildingSlot key={s.index} slot={s} reduced={reduced} />
      ))}
      <Html position={[0, 2.2, 0]} center zIndexRange={[15, 0]}>
        <button type="button" onClick={onSelect} className="friend-label">
          <span style={{ background: healthColour(view.health) }} />
          {name} · {view.health}%
        </button>
      </Html>
    </group>
  );
}

/** The free place on the ring: a "+" that invites a friend. */
export function InviteSpot({ at, onInvite }: { at: { x: number; z: number }; onInvite: () => void }): ReactElement {
  return (
    <Html position={[at.x, 0.5, at.z]} center zIndexRange={[15, 0]}>
      <button type="button" onClick={onInvite} className="friend-label friend-invite">
        + Invită un prieten
      </button>
    </Html>
  );
}
