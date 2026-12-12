import type { SeededRandom } from "./seeded-random";
import type { SessionSummary } from "./types";

/** A kind of user behaviour the simulator can play. */
export interface SimulationProfile {
  sessionsForDay(day: number, rng: SeededRandom): SessionSummary[];
}

export interface SimDay {
  day: number; // 1-based
  sessions: SessionSummary[];
}
