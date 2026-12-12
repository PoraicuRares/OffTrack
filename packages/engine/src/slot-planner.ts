import type { City } from "./city";
import type { CityConfig } from "./city-config";
import { HexLayout } from "./hex-layout";
import { SeededRandom } from "./seeded-random";
import type { SlotState, SlotView } from "./types";

/** Procedural building variants the web knows how to draw (§8). */
export const BUILDING_MODELS = [
  "house_coral",
  "house_blue",
  "house_yellow",
  "house_tall",
  "market",
  "windmill",
  "tower",
] as const;

/** Decides which slots are built, ruined or empty, and what stands on each. */
export class SlotPlanner {
  private readonly layout = new HexLayout();

  constructor(private readonly config: CityConfig) {}

  plan(city: City, seed: string): SlotView[] {
    const rng = new SeededRandom(seed);
    const slots = this.layout.slotCoords(this.config.maxSlots).map((coord, index) => ({
      index,
      ...coord,
      model: BUILDING_MODELS[Math.floor(rng.next() * BUILDING_MODELS.length)]!,
    }));
    // Shuffled inside each ring only: the city grows outwards and the newest buildings are at the edge.
    const buildOrder = slots
      .map((slot) => ({ index: slot.index, ring: this.layout.ringOf(slot), key: rng.next() }))
      .sort((a, b) => a.ring - b.ring || a.key - b.key)
      .map((slot) => slot.index);
    const built = buildOrder.slice(0, city.toState().buildings_total);
    const ruined = new Set(built.slice(built.length - city.ruins));
    const stateOf = (index: number): SlotState => {
      if (ruined.has(index)) return "ruin";
      return built.includes(index) ? "intact" : "empty";
    };
    return slots.map((slot) => ({ ...slot, state: stateOf(slot.index) }));
  }
}
