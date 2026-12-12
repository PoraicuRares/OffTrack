import { MAX_SLOTS, POINTS_PER_RUIN, START_BUILDINGS } from "@offtrack/engine";

/** Sandbox numbers the stories move. */
export type Values = { buildings: number; points: number };

/** Where each demo story takes the city, from where it is now. */
export const STORIES: Record<string, (now: Values) => Values> = {
  "Oraș nou": () => ({ buildings: START_BUILDINGS, points: 0 }),
  "O zi bună": (now) => ({ buildings: Math.min(MAX_SLOTS, now.buildings + 3), points: Math.floor(now.points / 2) }),
  "Orașul crește": () => ({ buildings: MAX_SLOTS, points: 0 }),
  "O săptămână de scroll": (now) => ({ buildings: now.buildings, points: Math.round(now.buildings * POINTS_PER_RUIN * 0.45) }),
  "O lună de doomscroll": (now) => ({ buildings: now.buildings, points: now.buildings * POINTS_PER_RUIN }),
  Recuperare: (now) => ({ buildings: now.buildings, points: 0 }),
};

/** Values `step` of `steps` of the way from `from` to `to`, rounded to whole units. */
export function between(from: Values, to: Values, step: number, steps: number): Values {
  const mix = (a: number, b: number) => Math.round(a + ((b - a) * step) / steps);
  return { buildings: mix(from.buildings, to.buildings), points: mix(from.points, to.points) };
}
