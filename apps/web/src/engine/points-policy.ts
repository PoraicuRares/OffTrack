import type { CityConfig } from "./city-config";
import type { SessionSummary } from "./types";

/** Turns the aimless time of a session into points; night minutes weigh more. */
export class PointsPolicy {
  constructor(private readonly config: CityConfig) {}

  pointsFor(s: SessionSummary): number {
    const dayMin = (s.aimless_sec - s.night_aimless_sec) / 60;
    const nightMin = s.night_aimless_sec / 60;
    // Not rounded per visit: three 5-minute visits must weigh as much as one of 15 minutes.
    return dayMin / this.config.minPerPointDay + nightMin / this.config.minPerPointNight;
  }
}
