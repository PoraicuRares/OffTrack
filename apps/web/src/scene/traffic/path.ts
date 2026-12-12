/** Pure traffic math: one closed loop over the road tree, and how cars sit on it. */
import { hexToWorld, type Axial } from "../layout/hex";
import type { RoadEdge } from "../layout/roads";

export const MAX_CARS = 40;
const GROUP = 5;
const BUMPER = 0.42;

type Point = { x: number; z: number };
export type Path = { points: Point[]; lengths: number[]; length: number };

const key = (h: Axial) => `${h.q},${h.r}`;

/** Depth-first walk from the centre: every road out and back, so the loop never jumps. */
export function loopPath(edges: RoadEdge[]): Path {
  const next = new Map<string, Axial[]>();
  for (const [a, b] of edges) {
    next.set(key(a), [...(next.get(key(a)) ?? []), b]);
    next.set(key(b), [...(next.get(key(b)) ?? []), a]);
  }
  const points: Point[] = [];
  const walk = (node: Axial, from: string) => {
    points.push(hexToWorld(node.q, node.r));
    for (const n of next.get(key(node)) ?? []) {
      if (key(n) === from) continue;
      walk(n, key(node));
      points.push(hexToWorld(node.q, node.r));
    }
  };
  if (edges.length) walk({ q: 0, r: 0 }, "");
  const lengths = points.slice(1).map((p, i) => Math.hypot(p.x - points[i]!.x, p.z - points[i]!.z));
  return { points, lengths, length: lengths.reduce((a, b) => a + b, 0) };
}

/** Position and unit direction `distance` along a non-empty loop. */
export function pointAt(path: Path, distance: number) {
  let left = ((distance % path.length) + path.length) % path.length;
  let i = 0;
  while (i < path.lengths.length - 1 && left >= path.lengths[i]!) left -= path.lengths[i++]!;
  const a = path.points[i]!;
  const b = path.points[i + 1]!;
  const len = path.lengths[i]!;
  const dx = (b.x - a.x) / len;
  const dz = (b.z - a.z) / len;
  return { x: a.x + dx * left, z: a.z + dz * left, dx, dz };
}

export const carCount = (traffic: number) =>
  Math.round((Math.min(100, Math.max(0, traffic)) / 100) * MAX_CARS);

export const carSpeed = (traffic: number) => 1.6 * (1 - (0.75 * traffic) / 100);

/** Where car `i` sits: spread evenly on a quiet road, packed in queues on a busy one. */
export function carSpacing(i: number, count: number, length: number, traffic: number): number {
  const even = (i / count) * length;
  const queued = Math.floor(i / GROUP) * (length / Math.ceil(count / GROUP)) + (i % GROUP) * BUMPER;
  return even + (queued - even) * (traffic / 100) ** 2;
}
