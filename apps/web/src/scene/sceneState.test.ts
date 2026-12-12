import { describe, expect, it } from "vitest";
import { City, CityConfig, CityViewFactory } from "@offtrack/engine";
import { nightAt, sceneStateFrom } from "./sceneState";

const config = new CityConfig();
const viewOf = (buildings: number, points: number) =>
  new CityViewFactory(config).create(
    City.fromState({ ...City.create("u", config).toState(), buildings_total: buildings, points }, config),
  );

describe("sceneStateFrom", () => {
  it("a clean new city is happy and clear, with little decor yet", () => {
    expect(sceneStateFrom(viewOf(6, 0))).toEqual({ smog: 0, beauty: 35, mood: "happy", night: 0 });
  });

  it("every new building adds decor until it is complete", () => {
    expect(sceneStateFrom(viewOf(12, 0)).beauty).toBe(68);
    expect(sceneStateFrom(viewOf(18, 0)).beauty).toBe(100);
  });

  it("drift brings smog and a sadder light", () => {
    const s = sceneStateFrom(viewOf(10, 105));
    expect(s.smog).toBe(70);
    expect(s.mood).toBe("tired");
  });

  it("a big healthy city is at its prettiest", () => {
    expect(sceneStateFrom(viewOf(61, 0)).beauty).toBe(100);
  });

  it("night follows the Bucharest clock", () => {
    // 2026-06-15: Bucharest is UTC+3.
    expect(nightAt(Date.UTC(2026, 5, 15, 9))).toBe(0); // 12:00
    expect(nightAt(Date.UTC(2026, 5, 15, 18, 30))).toBe(0.5); // 21:30
    expect(nightAt(Date.UTC(2026, 5, 15, 21))).toBe(1); // 00:00
    expect(nightAt(Date.UTC(2026, 5, 15, 3))).toBe(0.5); // 06:00
    expect(sceneStateFrom(viewOf(6, 0), Date.UTC(2026, 5, 15, 21)).night).toBe(1);
  });
});
