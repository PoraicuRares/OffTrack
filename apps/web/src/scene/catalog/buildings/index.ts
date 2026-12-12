import { ringOf } from "../../core/hex";
import { pick, pickWeighted, rndFor } from "../../core/random";
import { SKINS, type Skin } from "../skins";
import type { BuildingType } from "../types";
import { CIVIC } from "./civic";
import { HOMES } from "./homes";
import { landmark } from "./landmark";
import { RURAL } from "./rural";
import { SHOPS } from "./shops";

/** Every building type the city can grow. Add a type here to make it appear. */
export const BUILDING_TYPES: readonly BuildingType[] = [...HOMES, ...SHOPS, ...CIVIC, ...RURAL];
export { landmark };

/** The type standing on a slot: fixed by the slot's seed, limited to the types allowed on its ring. */
export function typeFor(seed: number, ring: number): BuildingType {
  if (ring === 0) return landmark;
  const allowed = BUILDING_TYPES.filter((t) => ring >= t.rings[0] && ring <= t.rings[1]);
  return pickWeighted(allowed, rndFor(seed, "type"));
}

/** Which building type stands on a slot (`landmark`, `bakery`, …): for naming it in the UI. */
export const buildingKind = (slot: { seed: number; q: number; r: number }): string =>
  typeFor(slot.seed, ringOf(slot)).key;

export const skinFor = (seed: number): Skin => pick(SKINS, rndFor(seed, "skin"));
