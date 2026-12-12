import type { SlotView } from "@offtrack/engine";
import { ISLAND_FLAT, WATER_LEVEL } from "../config";
import { ringOf } from "../core/hex";
import { hashSeed, mulberry32 } from "../core/random";

/** Rings the island must hold: the outermost built slot, at least ring 1. */
export function ringsInUse(slots: readonly SlotView[]): number {
  let max = 1;
  for (const s of slots) if (s.state !== "empty") max = Math.max(max, ringOf(s));
  return max;
}

/** Organic outline: radius factor (≈0.93..1.07) for an angle, fixed per city. */
export function islandShape(seed: string): (angle: number) => number {
  const rnd = mulberry32(hashSeed(seed, "island"));
  const [a, b, c] = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28];
  return (t) => 1 + 0.035 * Math.sin(3 * t + a) + 0.025 * Math.sin(5 * t + b) + 0.012 * Math.sin(9 * t + c);
}

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/** Ground height at `u` = distance / local island radius: flat grass, then a beach down to the water. */
export function groundY(u: number): number {
  return -0.12 * smooth(ISLAND_FLAT, 0.96, u) + (WATER_LEVEL + 0.02 + 0.12) * smooth(0.96, 1.0, u);
}

/** 0 = grass, 1 = sand, for colouring the ground. */
export const sandAt = (u: number) => smooth(ISLAND_FLAT + 0.03, 0.95, u);
