import type { SeededRandom } from "./seeded-random";
import { between, pick, simulatedSession } from "./simulated-session";
import type { SimulationProfile } from "./simulation-profile";
import type { SessionSummary } from "./types";

/** Use with a purpose: mostly messages, rare short drifts, mostly good decisions. */
export class RecoveryProfile implements SimulationProfile {
  /** `firstDayStart` is 05:00 of day 1 (unix ms); it also keeps session ids of separate runs apart. */
  constructor(
    private readonly userId: string,
    private readonly firstDayStart: number,
  ) {}

  sessionsForDay(day: number, rng: SeededRandom): SessionSummary[] {
    return Array.from({ length: between(rng, 6, 8) }, (_, i) =>
      simulatedSession(rng, day, {
        id: `sim-recovery-${this.firstDayStart}-${day}-${i}`,
        user_id: this.userId,
        dayStart: this.firstDayStart,
        entry_source: pick(rng, [
          ["notification", 0.75],
          ["launcher", 0.15],
          ["link", 0.1],
        ]),
        atNight: false,
        aimlessSec: rng.next() < 0.1 ? between(rng, 2 * 60, 6 * 60) : 0,
        response: pick(rng, [
          ["leave", 0.5],
          ["calm", 0.35],
          [null, 0.15],
        ]),
      }),
    ).sort((a, b) => a.started_at - b.started_at);
  }
}
