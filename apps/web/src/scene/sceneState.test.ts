import { describe, expect, it } from "vitest";
import { City, CityConfig, CityViewFactory } from "@busola/engine";
import { sceneStateFrom } from "./sceneState";

const config = new CityConfig();
const viewOf = (buildings: number, points: number) =>
  new CityViewFactory(config).create(
    City.fromState({ ...City.create("u", config).toState(), buildings_total: buildings, points }, config),
  );

describe("sceneStateFrom", () => {
  it("a clean new city is happy, clear and somewhat pretty", () => {
    expect(sceneStateFrom(viewOf(6, 0))).toEqual({ smog: 0, beauty: 65, mood: "happy" });
  });

  it("drift brings smog and a sadder light", () => {
    const s = sceneStateFrom(viewOf(10, 70));
    expect(s.smog).toBe(70);
    expect(s.mood).toBe("tired");
  });

  it("a big healthy city is at its prettiest", () => {
    expect(sceneStateFrom(viewOf(61, 0)).beauty).toBe(100);
  });
});
