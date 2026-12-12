import { hexCorners, hexesWithin, hexToWorld, pointKey, ringOf, type Axial, type Point } from "../core/hex";

export type Segment = { a: Point; b: Point };

type Node = { p: Point; next: Set<string> };

/** Graph of hex corners joined along hex edges (streets run between buildings, never across them). */
function cornerGraph(rings: number): Map<string, Node> {
  const nodes = new Map<string, Node>();
  for (const h of hexesWithin(rings)) {
    const corners = hexCorners(h);
    corners.forEach((p, i) => {
      const q = corners[(i + 1) % 6]!;
      const [kp, kq] = [pointKey(p), pointKey(q)];
      if (!nodes.has(kp)) nodes.set(kp, { p, next: new Set() });
      if (!nodes.has(kq)) nodes.set(kq, { p: q, next: new Set() });
      nodes.get(kp)!.next.add(kq);
      nodes.get(kq)!.next.add(kp);
    });
  }
  return nodes;
}

/** The edge of a hex that faces the plaza: where its door is. */
export function doorEdge(h: Axial): [Point, Point] {
  const corners = hexCorners(h);
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < 6; i++) {
    const a = corners[i]!;
    const b = corners[(i + 1) % 6]!;
    const d = Math.hypot((a.x + b.x) / 2, (a.z + b.z) / 2);
    if (d < bestD - 1e-6) [best, bestD] = [i, d];
  }
  return [corners[best]!, corners[(best + 1) % 6]!];
}

/** Rotation (around y) that turns a building's front (+z) towards its door edge. */
export function frontAngle(h: Axial): number {
  if (ringOf(h) === 0) return 0;
  const c = hexToWorld(h);
  const [a, b] = doorEdge(h);
  return Math.atan2((a.x + b.x) / 2 - c.x, (a.z + b.z) / 2 - c.z);
}

/** Streets from the plaza to the door of every built slot, as shortest paths along hex edges. */
export function planStreets(built: readonly Axial[], rings: number): Segment[] {
  const nodes = cornerGraph(rings);
  const parent = new Map<string, string | null>();
  const queue = hexCorners({ q: 0, r: 0 }).map(pointKey);
  for (const k of queue) parent.set(k, null);
  for (let i = 0; i < queue.length; i++) {
    for (const n of [...nodes.get(queue[i]!)!.next].sort()) {
      if (parent.has(n)) continue;
      parent.set(n, queue[i]!);
      queue.push(n);
    }
  }
  const out = new Map<string, Segment>();
  const add = (k1: string, k2: string) => {
    const id = k1 < k2 ? `${k1}|${k2}` : `${k2}|${k1}`;
    if (!out.has(id)) out.set(id, { a: nodes.get(k1)!.p, b: nodes.get(k2)!.p });
  };
  for (const h of built) {
    if (ringOf(h) === 0) continue;
    const [a, b] = doorEdge(h).map(pointKey) as [string, string];
    add(a, b);
    for (let k: string | null = a; k !== null && parent.get(k) !== null; k = parent.get(k) ?? null) {
      add(k, parent.get(k)!);
    }
  }
  return [...out.values()];
}
