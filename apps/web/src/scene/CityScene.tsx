import { useMemo, type ReactElement } from "react";
import { Canvas } from "@react-three/fiber";
import type { CityView, SlotView } from "@offtrack/engine";
import { islandRadius } from "./config";
import { EFFECTS } from "./effects";
import { planDecor } from "./plan/decorPlan";
import { ringOf } from "./core/hex";
import { islandShape, ringsInUse } from "./plan/island";
import { planStreets } from "./plan/streets";
import { Rig } from "./Rig";
import { sceneStateFrom, type SceneState } from "./sceneState";
import { useReducedMotion } from "./transitions/useReducedMotion";
import { BuildingSlot } from "./world/BuildingSlot";
import { ConstructionSite } from "./world/ConstructionSite";
import { Decor } from "./world/Decor";
import { LampGlow } from "./world/LampGlow";
import { Townsfolk } from "./world/Townsfolk";
import { Streets } from "./world/Streets";
import { Terrain } from "./world/Terrain";
import { FriendIsland, InviteSpot } from "./world/FriendIsland";
import { archipelago } from "./plan/archipelago";

export type CityProps = {
  view: CityView;
  /** Visual knobs; derived from `view` when left out. */
  scene?: SceneState;
  /** Called with the building the user tapped. */
  onSelect?: (slot: SlotView) => void;
  /** The empty slot of the next building and how far it is (good decisions 1..2): scaffolding stands there. */
  construction?: { index: number; progress: number } | null;
  /** A line for one of the townsfolk to say, or null; leave out for silent people. */
  say?: () => string | null;
  /** Bump to make someone talk now. */
  talkNow?: number;
  /** Friends' islands around ours (multiplayer); they show when zooming out. */
  friends?: readonly { id: string; name: string; view: CityView }[];
  /** What the camera frames: our island (null), everyone ("world") or one friend's id. */
  focus?: string | null;
  onFriend?: (id: string) => void;
  onInvite?: () => void;
};

/** Streets change only when a slot gets built, not on every city update. */
function useStreets(view: CityView, rings: number) {
  const built = view.slots
    .filter((s) => s.state !== "empty")
    .map((s) => `${s.q},${s.r}`)
    .join(";");
  return useMemo(() => {
    const hexes = built ? built.split(";").map((k) => k.split(",").map(Number) as [number, number]) : [];
    return planStreets(hexes.map(([q, r]) => ({ q, r })), rings);
  }, [built, rings]);
}

/** Half a name pill, in pixels: kept free at the screen edge when all islands are in view. */
const LABEL_PAD = 64;

/** Frames every island (ours, friends', the invite spot): centred on all of them, not on ours. */
function overview(radius: number, map: ReturnType<typeof archipelago>, radii: readonly number[]) {
  const spots = [{ x: 0, z: 0, r: radius }, ...map.islands.map((p, i) => ({ ...p, r: radii[i]! })), ...(map.free ? [{ ...map.free, r: 3 }] : [])];
  const x = spots.reduce((s, p) => s + p.x, 0) / spots.length;
  const z = spots.reduce((s, p) => s + p.z, 0) / spots.length;
  // `pad`: the name pills are wider than the islands under them, so the edge of the screen must leave room for them.
  return { x, z, radius: Math.max(...spots.map((p) => Math.hypot(p.x - x, p.z - z) + p.r)), pad: LABEL_PAD };
}

/** The 3D city: a procedural low-poly island seen from an isometric camera. Pure display, no data access. */
export function CityScene({ view, scene, onSelect, construction, say, talkNow, friends = [], focus = null, onFriend, onInvite }: CityProps): ReactElement {
  const knobs = scene ?? sceneStateFrom(view);
  const site = construction ? view.slots[construction.index] : undefined;
  const reduced = useReducedMotion();
  // The island already reaches the slot being built, so the scaffolding never stands in the sea.
  const rings = Math.max(ringsInUse(view.slots), site ? ringOf(site) : 0);
  const radius = islandRadius(rings);
  const shape = useMemo(() => islandShape(view.user_id), [view.user_id]);
  const streets = useStreets(view, rings);
  const beauty = Math.round(knobs.beauty / 4) * 4; // fewer decor rebuilds while a slider moves
  const looks = view.slots.map((s) => `${s.state}${s.level}${s.damage}`).join("");
  const decor = useMemo(
    () => planDecor({ view, rings, radius, shape, beauty, streets }),
    // `view` is read through `looks`, which changes whenever a slot's look does.
    [looks, view.user_id, rings, radius, shape, beauty, streets],
  );
  const friendRadii = friends.map((f) => islandRadius(ringsInUse(f.view.slots)));
  const map = friends.length ? archipelago(radius, friendRadii) : null;
  // Only the first friends fit on the ring; the others live in the list. Asking for one of them shows everyone.
  const shown = map ? friends.slice(0, map.islands.length) : [];
  const focused = shown.findIndex((f) => f.id === focus);
  const offMap = focus !== null && focus !== "world" && focused < 0 && friends.some((f) => f.id === focus);
  const target =
    (focus === "world" || offMap) && map
      ? overview(radius, map, friendRadii)
      : focused >= 0 && map
        ? { ...map.islands[focused]!, radius: friendRadii[focused]! }
        : undefined;
  return (
    <Canvas dpr={[1, 2]} shadows flat style={{ width: "100%", height: "100%", touchAction: "none" }}>
      {EFFECTS.map((Effect, i) => (
        <Effect key={i} scene={knobs} radius={radius} world={map ? map.worldRadius : radius} reduced={reduced} />
      ))}
      <Rig radius={radius} world={map?.worldRadius} focus={target} />
      {/* The sea must outrun the screen at the furthest zoom, or its edge shows as a grey band (tall phones, labels' padding). */}
      <Terrain radius={radius} shape={shape} seed={view.user_id} reach={map ? Math.max(7, (map.worldRadius * 9) / radius) : 7} />
      {map &&
        shown.map((f, i) => (
          <FriendIsland key={f.id} view={f.view} name={f.name} at={map.islands[i]!} order={i} night={knobs.night} detailed={i === focused} reduced={reduced} onSelect={() => onFriend?.(f.id)} />
        ))}
      {map?.free && onInvite && <InviteSpot at={map.free} onInvite={onInvite} />}
      <Streets segments={streets} />
      <Decor items={decor} />
      <LampGlow items={decor} scene={knobs} />
      <Townsfolk view={view} segments={streets} scene={knobs} reduced={reduced} say={say} talkNow={talkNow} />
      {view.slots.map((s) => (
        <BuildingSlot key={s.index} slot={s} reduced={reduced} onSelect={onSelect} />
      ))}
      {site && site.state === "empty" && construction!.progress > 0 && (
        <ConstructionSite q={site.q} r={site.r} progress={construction!.progress} reduced={reduced} />
      )}
    </Canvas>
  );
}
