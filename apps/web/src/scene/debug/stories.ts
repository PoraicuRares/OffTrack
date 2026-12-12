/** The three demo stories of the sandbox: where each one takes the city, step by step. */
export type Values = { buildings: number; ruins: number; smog: number; traffic: number };

export const STORIES: Record<string, Values> = {
  "O zi bună": { buildings: 10, ruins: 0, smog: 0, traffic: 10 },
  "O săptămână de scroll": { buildings: 10, ruins: 4, smog: 55, traffic: 55 },
  "O lună de doomscroll": { buildings: 10, ruins: 10, smog: 100, traffic: 100 },
};

/** Values `step` of `steps` of the way from `from` to `to`, rounded to whole units. */
export function between(from: Values, to: Values, step: number, steps: number): Values {
  const mix = (a: number, b: number) => Math.round(a + ((b - a) * step) / steps);
  return {
    buildings: mix(from.buildings, to.buildings),
    ruins: mix(from.ruins, to.ruins),
    smog: mix(from.smog, to.smog),
    traffic: mix(from.traffic, to.traffic),
  };
}
