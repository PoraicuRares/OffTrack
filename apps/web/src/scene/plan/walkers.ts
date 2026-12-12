import type { CityView } from "@offtrack/engine";
import type { Point } from "../core/hex";
import type { Rnd } from "../core/random";
import type { Segment } from "./streets";

export const MAX_WALKERS = 14;

/**
 * How many people walk the streets: about one per two standing buildings (a little random), fewer in smog,
 * and at night only 1–2 if the city is healthy (none if it is not).
 */
export function walkerCount(view: CityView, smog: number, night: number, rnd: Rnd): number {
  if (night > 0.5) return view.health >= 60 ? 1 + Math.floor(rnd() * 2) : 0;
  const standing = view.slots.filter((s) => s.state === "intact").length;
  const base = standing / 2 + rnd() * 2 - 0.5;
  return Math.max(standing ? 1 : 0, Math.min(MAX_WALKERS, Math.round(base * (1 - smog / 150))));
}

const key = (p: Point) => `${p.x.toFixed(2)},${p.z.toFixed(2)}`;

/** Street corners and which corners each one reaches: the graph people walk on. */
export function streetGraph(segments: readonly Segment[]): { nodes: Point[]; next: number[][] } {
  const ids = new Map<string, number>();
  const nodes: Point[] = [];
  const next: number[][] = [];
  const id = (p: Point) => {
    let i = ids.get(key(p));
    if (i === undefined) {
      ids.set(key(p), (i = nodes.length));
      nodes.push(p);
      next.push([]);
    }
    return i;
  };
  for (const { a, b } of segments) {
    const i = id(a);
    const j = id(b);
    if (i !== j) {
      next[i]!.push(j);
      next[j]!.push(i);
    }
  }
  return { nodes, next };
}

/** The next corner: any neighbour, but going back only at a dead end. */
export function nextCorner(next: readonly number[][], at: number, from: number, rnd: Rnd): number {
  const options = next[at] ?? [];
  const forward = options.filter((n) => n !== from);
  const pool = forward.length ? forward : options;
  return pool.length ? pool[Math.floor(rnd() * pool.length)]! : at;
}
