import type { SeededRandom } from "./seeded-random";
import { between, pick, simulatedSession } from "./simulated-session";
import type { SimulationProfile } from "./simulation-profile";
import type { SessionSummary } from "./types";

/** Heavy reflex use: long drifts, often snoozed, sometimes at night. */
export class DoomscrollProfile implements SimulationProfile {
  /** `firstDayStart` is 05:00 of day 1 (unix ms); it also keeps session ids of separate runs apart. */
  constructor(
    private readonly userId: string,
    private readonly firstDayStart: number,
  ) {}

  sessionsForDay(day: number, rng: SeededRandom): SessionSummary[] {
    const count = between(rng, 8, 12);
    const drifts = Array.from({ length: count }, (_, i) => i === 0 || rng.next() < 0.8);
    const aimless = this.split(rng, between(rng, 60 * 60, 150 * 60), drifts);
    return aimless
      .map((aimlessSec, i) =>
        simulatedSession(rng, day, {
          id: `sim-doomscroll-${this.firstDayStart}-${day}-${i}`,
          user_id: this.userId,
          dayStart: this.firstDayStart,
          entry_source: pick(rng, [
            ["launcher", 0.7],
            ["notification", 0.2],
            ["link", 0.1],
          ]),
          atNight: rng.next() < 0.2,
          aimlessSec,
          response: aimlessSec
            ? pick(rng, [
                ["snooze10", 0.8],
                [null, 0.15],
                ["leave", 0.05],
              ])
            : null,
        }),
      )
      .sort((a, b) => a.started_at - b.started_at);
  }

  /** Shares `totalSec` unevenly between the sessions that drift. */
  private split(rng: SeededRandom, totalSec: number, drifts: boolean[]): number[] {
    const weights = drifts.map((drifted) => (drifted ? 1 + rng.next() : 0));
    const sum = weights.reduce((a, b) => a + b, 0);
    const shares = weights.map((weight) => Math.floor((totalSec * weight) / sum));
    // The first session always drifts, so it takes what rounding left over.
    shares[0]! += totalSec - shares.reduce((a, b) => a + b, 0);
    return shares;
  }
}
