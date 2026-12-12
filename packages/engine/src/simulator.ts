import { SeededRandom } from "./seeded-random";
import type { SimDay, SimulationProfile } from "./simulation-profile";

/** Produces days of fake sessions, the same ones for the same profile and seed. */
export class Simulator {
  run(profile: SimulationProfile, days: number, seed: number): SimDay[] {
    const rng = new SeededRandom(seed);
    return Array.from({ length: days }, (_, i) => ({
      day: i + 1,
      sessions: profile.sessionsForDay(i + 1, rng),
    }));
  }
}
