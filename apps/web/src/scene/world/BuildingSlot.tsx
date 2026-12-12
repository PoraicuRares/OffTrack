import { useMemo, useRef, useState, type ReactElement } from "react";
import { useFrame } from "@react-three/fiber";
import type * as THREE from "three";
import type { SlotView } from "@offtrack/engine";
import { CITY_MATERIALS } from "../core/material";
import { hexToWorld, ringOf } from "../core/hex";
import { range, rndFor } from "../core/random";
import { frontAngle } from "../plan/streets";
import {
  SCAFFOLD_SEC,
  changeFor,
  changeSeconds,
  collapsePose,
  crackPose,
  growScale,
  upgradeScale,
  type Change,
  type Look,
} from "../transitions/timing";
import { buildingGeometry, dustPuff, scaffolding } from "./buildingGeometry";

type Play = { change: Change; id: number; from: Look };

/** Remembers the last look of the slot and which animation the new one needs. */
function useChange(look: Look) {
  const [track, setTrack] = useState<{ look: Look; play: Play | null }>({ look, play: null });
  const same = track.look.state === look.state && track.look.damage === look.damage && track.look.level === look.level;
  if (!same) {
    const change = changeFor(track.look, look);
    setTrack({ look, play: change ? { change, id: (track.play?.id ?? 0) + 1, from: track.look } : null });
  }
  return { play: track.play, done: () => setTrack((t) => ({ ...t, play: null })) };
}

/** One built slot: the building (or its ruin), facing its street, with its change animated. */
export function BuildingSlot({
  slot,
  reduced,
  onSelect,
}: {
  slot: SlotView;
  reduced: boolean;
  onSelect?: (slot: SlotView) => void;
}): ReactElement | null {
  const { seed, q, r, state, level, damage } = slot;
  const { play, done } = useChange({ state, level, damage });
  const look = play?.change === "collapse" ? play.from : { level, damage };
  const merged = useMemo(
    () => (state === "empty" ? null : buildingGeometry({ seed, q, r, level: look.level, damage: look.damage })),
    [state, seed, q, r, look.level, look.damage],
  );
  const place = useMemo(() => {
    const rnd = rndFor(seed, "place");
    const c = hexToWorld({ q, r });
    const centre = ringOf({ q, r }) === 0;
    return {
      x: c.x + (centre ? 0 : range(rnd, -0.06, 0.06)),
      z: c.z + (centre ? 0 : range(rnd, -0.06, 0.06)),
      ry: frontAngle({ q, r }) + (centre ? 0 : range(rnd, -0.08, 0.08)),
    };
  }, [seed, q, r]);

  const body = useRef<THREE.Group>(null);
  const dust = useRef<THREE.Mesh>(null);
  const frame = useRef<THREE.Mesh>(null);
  const spinners = useRef<(THREE.Group | null)[]>([]);
  const t = useRef(0);
  const playing = useRef<number | null>(null);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    if (!reduced && damage === 0) for (const s of spinners.current) if (s) s.rotation.z += dt * 0.9;
    const g = body.current;
    if (!g) return;
    if (!play) {
      g.position.set(0, 0, 0);
      g.scale.setScalar(1);
      if (dust.current) dust.current.visible = false;
      if (frame.current) frame.current.visible = false;
      return;
    }
    if (playing.current !== play.id) [playing.current, t.current] = [play.id, 0];
    t.current += dt;
    const time = t.current;
    let [x, y, s, puff, scaffold] = [0, 0, 1, 0, false];
    if (play.change === "collapse") {
      const pose = collapsePose(time, reduced);
      [x, y, puff] = [pose.shake, -pose.sink * 0.25, pose.dust];
    } else if (play.change === "crack") {
      const pose = crackPose(time, reduced);
      [x, puff] = [pose.shake, pose.dust];
    } else if (play.change === "upgrade") s = upgradeScale(time, reduced);
    else if (play.change === "appear") s = growScale(time, reduced, 0);
    else [s, scaffold] = [growScale(time, reduced), time < SCAFFOLD_SEC + 0.2];
    g.position.set(x, y, 0);
    g.scale.set(s || 0.001, s || 0.001, s || 0.001);
    if (dust.current) {
      dust.current.visible = puff > 0.01;
      dust.current.scale.setScalar(0.6 + puff);
    }
    if (frame.current) frame.current.visible = scaffold;
    if (time >= changeSeconds(play.change)) done();
  });

  if (!merged) return null;
  return (
    <group
      position={[place.x, 0.02, place.z]}
      rotation={[0, place.ry, 0]}
      onClick={
        onSelect &&
        ((e) => {
          e.stopPropagation();
          onSelect(slot);
        })
      }
    >
      <group ref={body}>
        <mesh geometry={merged.geometry} material={CITY_MATERIALS} castShadow receiveShadow />
        {merged.anims.map((a, i) => (
          <group
            key={a.name}
            matrixAutoUpdate={false}
            matrix={a.pivot}
          >
            <group ref={(el) => void (spinners.current[i] = el)}>
              <mesh geometry={a.geometry} material={CITY_MATERIALS} castShadow />
            </group>
          </group>
        ))}
      </group>
      <mesh ref={frame} geometry={scaffolding()} material={CITY_MATERIALS} visible={false} castShadow />
      <mesh ref={dust} geometry={dustPuff()} material={CITY_MATERIALS} visible={false} />
    </group>
  );
}
