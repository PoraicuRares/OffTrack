import { HEX_SIZE } from "../config";

/** Axial hex math (Red Blob Games, pointy-top). */
export type Axial = { q: number; r: number };
export type Point = { x: number; z: number };

const DIRS = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
] as const;

export const ringOf = ({ q, r }: Axial) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
export const hexKey = ({ q, r }: Axial) => `${q},${r}`;

export function hexToWorld({ q, r }: Axial): Point {
  return { x: HEX_SIZE * Math.sqrt(3) * (q + r / 2), z: HEX_SIZE * 1.5 * r };
}

/** The hex a world point falls in. */
export function worldToHex({ x, z }: Point): Axial {
  const fq = ((Math.sqrt(3) / 3) * x - z / 3) / HEX_SIZE;
  const fr = ((2 / 3) * z) / HEX_SIZE;
  const fs = -fq - fr;
  let q = Math.round(fq);
  let r = Math.round(fr);
  const s = Math.round(fs);
  const dq = Math.abs(q - fq);
  const dr = Math.abs(r - fr);
  if (dq > dr && dq > Math.abs(s - fs)) q = -r - s;
  else if (dr > Math.abs(s - fs)) r = -q - s;
  return { q: q + 0, r: r + 0 };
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

export function hexesWithin(maxRing: number): Axial[] {
  const out: Axial[] = [];
  for (let k = 0; k <= maxRing; k++) out.push(...hexRing(k));
  return out;
}

/** The 6 corners of a hex in world space, starting at the right-hand upper one. */
export function hexCorners(h: Axial): Point[] {
  const c = hexToWorld(h);
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i - Math.PI / 6;
    return { x: c.x + HEX_SIZE * Math.cos(a), z: c.z + HEX_SIZE * Math.sin(a) };
  });
}

export const pointKey = (p: Point) => `${Math.round(p.x * 100)},${Math.round(p.z * 100)}`;
