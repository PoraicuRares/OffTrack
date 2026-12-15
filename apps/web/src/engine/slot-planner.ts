import type { City } from "./city";
import type { CityConfig } from "./city-config";
import { HexLayout } from "./hex-layout";
import { SeededRandom } from "./seeded-random";
import type { SlotView } from "./types";

/**
 * Decides, for every slot, whether it is built, ruined or empty, how developed it is and how damaged.
 * Everything random comes from the user's seed, so a city never changes unless its numbers do.
 */
export class SlotPlanner {
  private readonly layout = new HexLayout();

  constructor(private readonly config: CityConfig) {}

  plan(city: City, seed: string): SlotView[] {
    const { buildings_total, points } = city.summary();
    const rng = new SeededRandom(seed);
    const coords = this.layout.slotCoords(this.config.maxSlots);
    const seeds = coords.map(() => Math.floor(rng.next() * 2 ** 31));
    // Shuffled inside each ring only: the city grows outwards and the newest buildings are at the edge.
    const buildOrder = coords
      .map((coord, index) => ({ index, ring: this.layout.ringOf(coord), key: rng.next() }))
      .sort((a, b) => a.ring - b.ring || a.key - b.key)
      .map((slot) => slot.index);
    const built = buildOrder.slice(0, buildings_total);
    const order = new Map(built.map((index, n) => [index, n]));
    return coords.map((coord, index) => {
      const n = order.get(index);
      const slotSeed = seeds[index]!;
      if (n === undefined) return { index, ...coord, state: "empty", seed: slotSeed, level: 0, damage: 0 };
      const level = Math.min(this.config.maxLevel, Math.floor((built.length - 1 - n) / this.config.levelEvery));
      // The oldest houses fall first and the plaza at the centre last: it is low, so its fall would hardly show.
      // A new house never takes a ruin's place, so ruins stay put as the city grows.
      const fall = (n + built.length - 1) % built.length;
      if (fall < city.ruins) {
        return { index, ...coord, state: "ruin", seed: slotSeed, level, damage: this.ruinDamage(slotSeed) };
      }
      const damage = fall === city.ruins ? this.crackDamage(points) : 0;
      return { index, ...coord, state: "intact", seed: slotSeed, level, damage };
    });
  }

  /** The next building to fall cracks a little with every point towards the next ruin. */
  private crackDamage(points: number): number {
    const { pointsPerRuin, ruinDamage } = this.config;
    return Math.floor(((points % pointsPerRuin) / pointsPerRuin) * ruinDamage);
  }

  /** Each ruin has its own stage (some barely standing, some flattened), fixed by its seed. */
  private ruinDamage(slotSeed: number): number {
    const { ruinDamage, maxDamage } = this.config;
    return ruinDamage + Math.floor(new SeededRandom(slotSeed).next() * (maxDamage - ruinDamage + 1));
  }
}
