import { describe, expect, it } from "vitest";
import { City, CityConfig, CityViewFactory, MAX_SLOTS } from "@busola/engine";
import { buildingsText, healthText, nextBuildingText, progressText } from "./viewModels";

const config = new CityConfig();
const viewOf = (overrides: object) =>
  new CityViewFactory(config).create(City.fromState({ ...City.create("u", config).toState(), ...overrides }, config));

describe("viewModels", () => {
  it("describes a fresh city", () => {
    const view = viewOf({});
    expect(healthText(view)).toBe("Sănătatea orașului 100");
    expect(buildingsText(view)).toBe("6/6 clădiri");
    expect(nextBuildingText(view)).toBe("Clădirea următoare: 0/3 decizii");
  });

  it("counts standing buildings, not ruins", () => {
    const view = viewOf({ points: 20 });
    expect(buildingsText(view)).toBe("4/6 clădiri");
    expect(healthText(view)).toBe("Sănătatea orașului 67");
  });

  it("shows decision progress and a complete city", () => {
    expect(nextBuildingText(viewOf({ decisions_progress: 2 }))).toBe("Clădirea următoare: 2/3 decizii");
    expect(nextBuildingText(viewOf({ buildings_total: MAX_SLOTS }))).toBe("Orașul e complet");
  });

  it("names the demo progress", () => {
    expect(progressText({ day: 12, days: 30, profile: "doomscroll" })).toBe("Ziua 12 din 30 · doomscroll");
    expect(progressText({ day: 3, days: 7, profile: "recovery" })).toBe("Ziua 3 din 7 · recuperare");
  });
});
