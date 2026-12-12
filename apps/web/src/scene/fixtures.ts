import type { CityView, SlotView } from "@busola/engine";
import { HOUSE_VARIANTS } from "./geometry/buildings";
import { hexSpiral } from "./layout/hex";
import { hashInts, mulberry32 } from "./layout/random";

/** Local stand-in for the engine's CityView (delete once web-app wires real data). */
export function makeFixtureView(buildings: number, ruins: number, seed = 1): CityView {
  const coords = hexSpiral(2);
  const rnd = mulberry32(seed);
  const order = coords.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  const total = Math.min(buildings, coords.length);
  const ruined = Math.min(ruins, total);
  const rank = new Map(order.slice(0, total).map((idx, n) => [idx, n]));
  const slots: SlotView[] = coords.map((c, index) => {
    const n = rank.get(index);
    const state = n === undefined ? "empty" : n >= total - ruined ? "ruin" : "intact";
    const model = HOUSE_VARIANTS[hashInts(index, seed) % HOUSE_VARIANTS.length]!;
    return { index, q: c.q, r: c.r, state, model };
  });
  return {
    user_id: "fixture",
    points: ruined * 10,
    buildings_total: total,
    ruins: ruined,
    decisions_progress: 1,
    health: Math.round(100 * (1 - ruined / total)),
    slots,
  };
}
