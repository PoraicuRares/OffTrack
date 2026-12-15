import { useMemo, type ReactElement } from "react";
import { WorldHtml } from "../core/WorldHtml";
import type { CityView } from "@offtrack/engine";
import { islandRadius } from "../config";
import { islandShape, ringsInUse } from "../plan/island";
import { planDecor } from "../plan/decorPlan";
import { LAGOON } from "../plan/archipelago";
import { sceneStateFrom, type SceneState } from "../sceneState";
import { Decor } from "./Decor";
import { LampGlow } from "./LampGlow";
import { Townsfolk } from "./Townsfolk";
import { planStreets } from "../plan/streets";
import { BuildingSlot } from "./BuildingSlot";
import { Streets } from "./Streets";
import { Terrain } from "./Terrain";

const healthColour = (h: number) => (h >= 80 ? "#1D9E75" : h >= 50 ? "#C98A1B" : "#D85A30");

/**
 * A friend's island out on the sea, with its trees, flowers and lamps. Only when it is the one we look at
 * (`detailed`) do its people walk and its lamps glow: with many friends that is the costly part.
 */
export function FriendIsland({ view, name, at, order, night, detailed, reduced, onSelect }: { view: CityView; name: string; at: { x: number; z: number }; order: number; night: number; detailed: boolean; reduced: boolean; onSelect: () => void }): ReactElement {
  const rings = ringsInUse(view.slots);
  const radius = islandRadius(rings);
  const shape = useMemo(() => islandShape(view.user_id), [view.user_id]);
  const built = view.slots.filter((s) => s.state !== "empty").map((s) => `${s.q},${s.r}`).join(";");
  const streets = useMemo(
    () => planStreets(built ? built.split(";").map((k) => { const [q, r] = k.split(",").map(Number); return { q: q!, r: r! }; }) : [], rings),
    [built, rings],
  );
  const scene: SceneState = useMemo(() => ({ ...sceneStateFrom(view), night }), [view, night]);
  const looks = view.slots.map((s) => `${s.state}${s.level}${s.damage}`).join("");
  const decor = useMemo(
    () => planDecor({ view, rings, radius, shape, beauty: Math.round(scene.beauty / 4) * 4, streets }),
    // `view` is read through `looks`, which changes whenever a slot's look does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [looks, view.user_id, rings, radius, shape, scene.beauty, streets],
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
      <Terrain radius={radius} shape={shape} seed={view.user_id} reach={LAGOON} lift={0.03 + order * 0.012} />
      <Streets segments={streets} />
      <Decor items={decor} />
      {detailed && <LampGlow items={decor} scene={scene} />}
      {detailed && <Townsfolk view={view} segments={streets} scene={scene} reduced={reduced} />}
      {view.slots.map((s) => (
        <BuildingSlot key={s.index} slot={s} reduced={reduced} />
      ))}
      {/* Up close the card below names the island; the label would only cover the houses. */}
      {!detailed && (
        <WorldHtml position={[0, 2.2, 0]} center zIndex={15}>
          <button type="button" onClick={onSelect} className="friend-label">
            <span style={{ background: healthColour(view.health) }} />
            {name} · {view.health}%
          </button>
        </WorldHtml>
      )}
    </group>
  );
}

/** The free place on the ring: a "+" that invites a friend. */
export function InviteSpot({ at, onInvite }: { at: { x: number; z: number }; onInvite: () => void }): ReactElement {
  return (
    <WorldHtml position={[at.x, 0.5, at.z]} center zIndex={15}>
      <button type="button" onClick={onInvite} className="friend-label friend-invite">
        + Invită un prieten
      </button>
    </WorldHtml>
  );
}
