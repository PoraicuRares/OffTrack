import type { Builder, Part } from "../core/parts";
import type { Rnd } from "../core/random";
import type { Skin } from "./skins";

/** What a building type gets when it draws itself. Front of the building = +z (faces the street). */
export interface BuildContext {
  b: Builder;
  skin: Skin;
  level: number; // 0..MAX_LEVEL: draw more (floors, porches, flowers, flags) as it grows
  rnd: Rnd; // seeded per slot: small variations stay the same on every load
}

/** A kind of building. Add one by writing a file in buildings/ and listing it in buildings/index.ts. */
export interface BuildingType {
  key: string;
  weight: number; // relative chance among the types allowed on a ring
  rings: readonly [min: number, max: number]; // inner rings = town, outer rings = countryside
  build(ctx: BuildContext): void;
}

export interface RuinContext {
  parts: Part[]; // the standing building
  t: number; // 0..1, how broken it looks: light for cracks, heavy for ruins
  /** Random streams fixed by the slot seed and `keys` (not by the damage), so stage n+1 continues stage n. */
  rand: (...keys: (string | number)[]) => Rnd;
  /** Stable number of a part in the undamaged building, to give each part its own random values. */
  id: (part: Part) => number;
  debris: Builder; // add rubble, beams, plants here
}

/** A way a building breaks. It returns the parts that still stand (it may move or recolour them). */
export interface RuinStyle {
  key: string;
  weight: number;
  apply(ctx: RuinContext): Part[];
}

/** A small prop drawn many times (trees, flowers, lamps …). */
export interface DecorKind {
  key: string;
  variants: number;
  build(b: Builder, variant: number): void;
}
