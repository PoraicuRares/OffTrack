import { describe, expect, it } from "vitest";
import { CityConfig, CityViewFactory, City } from "@offtrack/engine";
import { islandRadius } from "../config";
import { hexToWorld, pointKey, ringOf } from "../core/hex";
import { planDecor } from "./decorPlan";
import { groundY, islandShape, ringsInUse } from "./island";
import { doorEdge, planStreets } from "./streets";

const config = new CityConfig();
const viewOf = (buildings: number, points = 0, user = "demo") =>
  new CityViewFactory(config).create(
    City.fromState({ ...City.create(user, config).toState(), buildings_total: buildings, points }, config),
  );

describe("island", () => {
  it("grows ring by ring with the city", () => {
    expect([6, 7, 8, 19, 20, 61].map((n) => ringsInUse(viewOf(n).slots))).toEqual([1, 1, 2, 2, 3, 4]);
  });

  it("is flat where buildings stand and slopes down to the water at the edge", () => {
    expect(groundY(0.5)).toBeCloseTo(0);
    expect(groundY(1)).toBeLessThan(-0.25);
    const shape = islandShape("demo");
    for (let rings = 1; rings <= 4; rings++) {
      const outer = rings * Math.sqrt(3) * 1.5 + 1.5;
      for (let a = 0; a < 6.28; a += 0.1) expect(islandRadius(rings) * shape(a) * 0.9).toBeGreaterThan(outer);
    }
  });
});

describe("streets", () => {
  it("connect every building's door to the plaza", () => {
    const view = viewOf(30);
    const built = view.slots.filter((s) => s.state !== "empty");
    const segments = planStreets(built, ringsInUse(view.slots));
    const graph = new Map<string, string[]>();
    for (const { a, b } of segments) {
      graph.set(pointKey(a), [...(graph.get(pointKey(a)) ?? []), pointKey(b)]);
      graph.set(pointKey(b), [...(graph.get(pointKey(b)) ?? []), pointKey(a)]);
    }
    const plaza = [...graph.keys()].filter((k) => {
      const [x, z] = k.split(",").map((n) => Number(n) / 100) as [number, number];
      return Math.hypot(x, z) < 1.6;
    });
    const reached = new Set(plaza);
    const queue = [...plaza];
    while (queue.length) for (const n of graph.get(queue.pop()!) ?? []) if (!reached.has(n)) reached.add(n), queue.push(n);
    for (const s of built.filter((s) => ringOf(s) > 0)) expect(reached.has(pointKey(doorEdge(s)[0]))).toBe(true);
  });
});

describe("decor", () => {
  const ctxFor = (beauty: number, buildings = 20) => {
    const view = viewOf(buildings);
    const rings = ringsInUse(view.slots);
    const streets = planStreets(view.slots.filter((s) => s.state !== "empty"), rings);
    return { view, rings, radius: islandRadius(rings), shape: islandShape("demo"), beauty, streets };
  };
  const keys = (beauty: number) => new Set(planDecor(ctxFor(beauty)).map((d) => `${d.kind}@${d.x.toFixed(3)},${d.z.toFixed(3)}`));

  it("only adds props as beauty rises, never moves them", () => {
    const low = keys(10);
    const high = keys(90);
    expect(high.size).toBeGreaterThan(low.size);
    for (const k of low) expect(high.has(k), k).toBe(true);
  });

  it("is the same on every load", () => {
    expect([...keys(50)]).toEqual([...keys(50)]);
  });

  it("keeps the built slots clear of countryside props", () => {
    const { view } = ctxFor(50);
    const wild = planDecor(ctxFor(50)).filter((d) => ["tree", "pine", "birch"].includes(d.kind));
    for (const s of view.slots.filter((s) => s.state !== "empty")) {
      const c = hexToWorld(s);
      for (const d of wild) expect(Math.hypot(d.x - c.x, d.z - c.z)).toBeGreaterThan(0.6);
    }
  });
});
