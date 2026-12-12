import type { SlotView } from "@offtrack/engine";
import { typeFor, skinFor } from "../catalog/buildings";
import { applyDamage } from "../catalog/ruins";
import { ringOf } from "../core/hex";
import { mergeGeometry, mergeParts, type Merged } from "../core/merge";
import { Builder } from "../core/parts";
import { rndFor } from "../core/random";
import { nature } from "../catalog/palette";

const cache = new Map<string, Merged>();

/** The mesh data of a built slot: its type and skin from the seed, developed to its level, broken to its damage. */
export function buildingGeometry(slot: Pick<SlotView, "seed" | "q" | "r" | "level" | "damage">): Merged {
  const ring = ringOf(slot);
  const key = `${slot.seed}|${ring}|${slot.level}|${slot.damage}`;
  let merged = cache.get(key);
  if (!merged) {
    const b = new Builder();
    typeFor(slot.seed, ring).build({ b, skin: skinFor(slot.seed), level: slot.level, rnd: rndFor(slot.seed, "build") });
    const { parts, debris } = applyDamage(b.parts, slot.damage, slot.seed);
    merged = mergeParts([...parts, ...debris.parts], b.pivots);
    if (cache.size > 400) cache.clear(); // shortcut: whole-cache reset, fine for one city on screen
    cache.set(key, merged);
  }
  return merged;
}

/** Wooden frame shown while a ruin is rebuilt. */
export const scaffolding = (() => {
  let geometry: ReturnType<typeof mergeGeometry> | undefined;
  return () => {
    if (geometry) return geometry;
    const b = new Builder();
    for (const x of [-0.5, 0.5]) for (const z of [-0.45, 0.45]) b.box(0.06, 1.2, 0.06, nature.wood, { x, z });
    for (const y of [0.4, 0.8, 1.15]) {
      for (const s of [-0.45, 0.45]) b.box(1.06, 0.05, 0.05, nature.wood, { y, z: s });
      for (const s of [-0.5, 0.5]) b.box(0.05, 0.05, 0.96, nature.wood, { x: s, y });
    }
    b.box(1.0, 0.04, 0.3, nature.woodDark, { y: 0.8, z: 0.3 });
    return (geometry = mergeGeometry(b.parts));
  };
})();

/** A dust puff (a few soft balls). */
export const dustPuff = (() => {
  let geometry: ReturnType<typeof mergeGeometry> | undefined;
  return () => {
    if (geometry) return geometry;
    const b = new Builder();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      b.ico(0.2, "#e8dcc4", { x: Math.cos(a) * 0.5, y: 0.15, z: Math.sin(a) * 0.5 });
    }
    return (geometry = mergeGeometry(b.parts));
  };
})();
