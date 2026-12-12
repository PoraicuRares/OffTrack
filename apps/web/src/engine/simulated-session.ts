import type { SeededRandom } from "./seeded-random";
import type { EntrySource, Intent, SessionSummary } from "./types";

const HOUR_SEC = 3600;
const DAY_MS = 24 * HOUR_SEC * 1000;

const INTENTS: Record<EntrySource, Intent> = { notification: "message", link: "link", launcher: "none" };

/** Random integer in [min, max]. */
export const between = (rng: SeededRandom, min: number, max: number): number =>
  min + Math.floor(rng.next() * (max - min + 1));

/** Picks a value by weight; the weights add up to 1. */
export function pick<T>(rng: SeededRandom, options: readonly (readonly [T, number])[]): T {
  let left = rng.next();
  const found = options.find(([, weight]) => (left -= weight) < 0) ?? options[options.length - 1]!;
  return found[0];
}

interface SimulatedSession extends Pick<SessionSummary, "user_id" | "entry_source" | "response"> {
  id: string;
  dayStart: number; // unix ms of 05:00 local
  atNight: boolean;
  aimlessSec: number;
}

/** A finished session at a random time of its city day: 08:00–22:00, or 23:00–04:00 at night. */
export function simulatedSession(rng: SeededRandom, day: number, s: SimulatedSession): SessionSummary {
  const offsetSec = s.atNight
    ? between(rng, 18 * HOUR_SEC, 23 * HOUR_SEC)
    : between(rng, 3 * HOUR_SEC, 17 * HOUR_SEC);
  const startedAt = s.dayStart + (day - 1) * DAY_MS + offsetSec * 1000;
  const onPurposeSec = between(rng, 30, 300);
  return {
    session_id: s.id,
    user_id: s.user_id,
    app: "instagram",
    started_at: startedAt,
    updated_at: startedAt + (onPurposeSec + s.aimlessSec) * 1000,
    ended: true,
    entry_source: s.entry_source,
    intent: INTENTS[s.entry_source],
    on_purpose_sec: onPurposeSec,
    aimless_sec: s.aimlessSec,
    night_aimless_sec: s.atNight ? s.aimlessSec : 0,
    drifted: s.aimlessSec > 0,
    response: s.response,
  };
}
