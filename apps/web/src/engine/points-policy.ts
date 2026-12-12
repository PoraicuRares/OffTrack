import type { CityConfig } from "./city-config";
import type { SessionSummary } from "./types";

/** Turns the aimless time of a session into points; night minutes weigh more. */
export class PointsPolicy {
  constructor(private readonly config: CityConfig) {}

  pointsFor(s: SessionSummary): number {
    const dayMin = (s.aimless_sec - s.night_aimless_sec) / 60;
    const nightMin = s.night_aimless_sec / 60;
    return (
      Math.floor(dayMin / this.config.minPerPointDay) + Math.floor(nightMin / this.config.minPerPointNight)
    );
  }
}
