/** Axial hex math (Red Blob Games, pointy-top). Hexes are never drawn: they are logical slots only. */
export type Axial = { q: number; r: number };

/** Circumradius of one slot in world units; buildings are ~1.3 wide. */
export const HEX_SIZE = 1.2;
/** Distance between the centres of two neighbouring slots. */
export const HEX_W = Math.sqrt(3) * HEX_SIZE;

const DIRS = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
] as const;

export function ringOf(q: number, r: number): number {
  return Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
}

export function hexToWorld(q: number, r: number): { x: number; z: number } {
  return { x: HEX_SIZE * Math.sqrt(3) * (q + r / 2), z: HEX_SIZE * 1.5 * r };
}

/** Hexes at exactly distance k from the centre (1, 6, 12, 18 …). */
export function hexRing(k: number): Axial[] {
  if (k === 0) return [{ q: 0, r: 0 }];
  const out: Axial[] = [];
  let q = -k;
  let r = k;
  for (const [dq, dr] of DIRS) {
    for (let i = 0; i < k; i++) {
      out.push({ q, r });
      q += dq;
      r += dr;
    }
  }
  return out;
}

/** Centre, then ring 1, ring 2 … up to maxRing (the order SlotView.index uses). */
export function hexSpiral(maxRing: number): Axial[] {
  const out: Axial[] = [];
  for (let k = 0; k <= maxRing; k++) out.push(...hexRing(k));
  return out;
}

export function hexNeighbors(q: number, r: number): Axial[] {
  return DIRS.map(([dq, dr]) => ({ q: q + dq, r: r + dr }));
}

/** Rings the island must cover: the outermost occupied slot, at least ring 1. */
export function unlockedRings(slots: ReadonlyArray<{ q: number; r: number; state: string }>): number {
  let max = 1;
  for (const s of slots) if (s.state !== "empty") max = Math.max(max, ringOf(s.q, s.r));
  return max;
}
