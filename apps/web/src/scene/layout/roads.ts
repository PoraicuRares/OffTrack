import { hexNeighbors, ringOf, type Axial } from "./hex";

export type RoadEdge = [Axial, Axial];

const key = (h: Axial) => `${h.q},${h.r}`;

/** Roads from the centre to every occupied slot, as shortest paths on the hex grid inside `maxRing`. */
export function roadEdges(occupied: Axial[], maxRing: number): RoadEdge[] {
  const parent = new Map<string, Axial>();
  const queue: Axial[] = [{ q: 0, r: 0 }];
  const seen = new Set<string>([key(queue[0]!)]);
  for (let i = 0; i < queue.length; i++) {
    const cur = queue[i]!;
    for (const n of hexNeighbors(cur.q, cur.r)) {
      if (ringOf(n.q, n.r) > maxRing || seen.has(key(n))) continue;
      seen.add(key(n));
      parent.set(key(n), cur);
      queue.push(n);
    }
  }
  const edges = new Map<string, RoadEdge>();
  for (const target of occupied) {
    let cur = target;
    for (let p = parent.get(key(cur)); p; p = parent.get(key(cur))) {
      edges.set(`${key(cur)}>${key(p)}`, [cur, p]);
      cur = p;
    }
  }
  return [...edges.values()];
}
