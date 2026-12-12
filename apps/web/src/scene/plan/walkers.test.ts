import { describe, expect, it } from "vitest";
import { City, CityConfig, CityViewFactory } from "@offtrack/engine";
import { mulberry32 } from "../core/random";
import { nextCorner, streetGraph, walkerCount } from "./walkers";

describe("walkers", () => {
  const config = new CityConfig();
  const view = new CityViewFactory(config).create(City.create("u", config));
  it("about one person per two standing buildings, fewer in smog, 1–2 at night when healthy", () => {
    const n = walkerCount(view, 0, 0, mulberry32(1));
    expect(n).toBeGreaterThanOrEqual(2);
    expect(n).toBeLessThanOrEqual(5);
    expect(walkerCount(view, 0, 1, mulberry32(1))).toBeGreaterThanOrEqual(1);
    expect(walkerCount(view, 0, 1, mulberry32(1))).toBeLessThanOrEqual(2);
    expect(walkerCount({ ...view, health: 40 }, 0, 1, mulberry32(1))).toBe(0);
  });
  it("walks forward along streets and turns back only at a dead end", () => {
    const o = { x: 0, z: 0 };
    const g = streetGraph([{ a: o, b: { x: 1, z: 0 } }, { a: o, b: { x: 0, z: 1 } }]);
    expect(g.nodes).toHaveLength(3);
    expect(nextCorner(g.next, 0, 1, mulberry32(3))).toBe(2);
    expect(nextCorner(g.next, 1, 0, mulberry32(3))).toBe(0);
  });
});
