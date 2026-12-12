/** Deterministic randomness: the same city always looks the same. */
export type Rnd = () => number;

/** mulberry32 */
export function mulberry32(seed: number): Rnd {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Mixes numbers and strings into one 32-bit seed (FNV-1a). */
export function hashSeed(...parts: (number | string)[]): number {
  let h = 2166136261;
  for (const p of parts) {
    const s = String(p);
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    h = Math.imul(h ^ 124, 16777619);
  }
  return h >>> 0;
}

export const rndFor = (...parts: (number | string)[]): Rnd => mulberry32(hashSeed(...parts));

export const pick = <T>(items: readonly T[], rnd: Rnd): T => items[Math.floor(rnd() * items.length)]!;

export const range = (rnd: Rnd, min: number, max: number) => min + rnd() * (max - min);

/** Weighted pick; items with weight 0 never come out. */
export function pickWeighted<T extends { weight: number }>(items: readonly T[], rnd: Rnd): T {
  const total = items.reduce((sum, i) => sum + i.weight, 0);
  let roll = rnd() * total;
  for (const item of items) {
    roll -= item.weight;
    if (roll < 0) return item;
  }
  return items[items.length - 1]!;
}
