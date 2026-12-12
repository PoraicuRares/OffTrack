import { describe, expect, it } from "vitest";
import { HEX_W, hexRing, hexSpiral, hexToWorld, unlockedRings } from "./hex";
import { roadEdges } from "./roads";
import { hashInts, mulberry32 } from "./random";

describe("hex layout", () => {
  it("rings have 1, 6, 12, 18 hexes and the spiral has 19 up to ring 2", () => {
    expect([0, 1, 2, 3].map((k) => hexRing(k).length)).toEqual([1, 6, 12, 18]);
    expect(hexSpiral(2)).toHaveLength(19);
  });

  it("neighbouring hexes are HEX_W apart", () => {
    const a = hexToWorld(0, 0);
    const b = hexToWorld(1, -1);
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeCloseTo(HEX_W);
  });

  it("island covers the outermost occupied slot, at least ring 1", () => {
    expect(unlockedRings([{ q: 0, r: 0, state: "intact" }])).toBe(1);
    expect(
      unlockedRings([
        { q: 2, r: 0, state: "ruin" },
        { q: 3, r: 0, state: "empty" },
      ]),
    ).toBe(2);
  });

  it("every occupied slot is connected to the centre by roads", () => {
    const occupied = [
      { q: 2, r: -1 },
      { q: -1, r: 2 },
    ];
    const edges = roadEdges(occupied, 2);
    const touched = new Set(edges.flatMap(([a, b]) => [`${a.q},${a.r}`, `${b.q},${b.r}`]));
    expect(touched.has("0,0") && touched.has("2,-1") && touched.has("-1,2")).toBe(true);
  });
});

describe("random", () => {
  it("is deterministic per seed", () => {
    expect(mulberry32(hashInts(1, 2))()).toBe(mulberry32(hashInts(1, 2))());
    expect(mulberry32(1)()).not.toBe(mulberry32(2)());
  });
});
