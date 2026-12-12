import { describe, expect, it } from "vitest";
import { roadEdges } from "../layout/roads";
import { MAX_CARS, carCount, carSpacing, carSpeed, loopPath, pointAt } from "./path";

const edges = roadEdges(
  [
    { q: 2, r: -1 },
    { q: -1, r: 2 },
  ],
  2,
);

describe("traffic path", () => {
  it("is a closed loop that drives every road in both directions", () => {
    const path = loopPath(edges);
    expect(path.points).toHaveLength(edges.length * 2 + 1);
    expect(path.points.at(-1)).toEqual(path.points[0]);
    const start = pointAt(path, 0);
    expect(pointAt(path, path.length)).toMatchObject({ x: start.x, z: start.z });
    expect(Math.hypot(start.dx, start.dz)).toBeCloseTo(1);
  });

  it("is empty without roads", () => {
    expect(loopPath([]).length).toBe(0);
  });

  it("has more, slower and bunched cars as traffic rises", () => {
    expect([carCount(0), carCount(100)]).toEqual([0, MAX_CARS]);
    expect(carSpeed(100)).toBeLessThan(carSpeed(10));
    const gap = (traffic: number) => carSpacing(1, 20, 100, traffic) - carSpacing(0, 20, 100, traffic);
    expect(gap(100)).toBeLessThan(gap(0));
  });
});
