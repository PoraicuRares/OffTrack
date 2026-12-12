import { describe, expect, it } from "vitest";
import { City, CityConfig, CityViewFactory, MAX_SLOTS } from "@offtrack/engine";
import {
  buildingName,
  buildingsText,
  dangerText,
  decisionWaitText,
  durationText,
  minutesToNextRuin,
  nextBuildingText,
  storyText,
  whenText,
} from "./viewModels";

const config = new CityConfig();
const viewOf = (overrides: object) =>
  new CityViewFactory(config).create(City.fromState({ ...City.create("u", config).toState(), ...overrides }, config));
const at = (d: number, h: number, min = 0) => Date.UTC(2026, 11, d, h - 2, min); // Bucharest winter time

describe("viewModels", () => {
  it("counts standing buildings, not ruins", () => {
    expect(buildingsText(viewOf({}))).toBe("6/6 clădiri");
    expect(buildingsText(viewOf({ points: 30 }))).toBe("4/6 clădiri");
  });

  it("says how many good decisions are left", () => {
    expect(nextBuildingText(viewOf({}))).toBe("Încă 3 decizii bune și apare o clădire nouă");
    expect(nextBuildingText(viewOf({ decisions_progress: 2 }))).toBe("Încă o decizie bună și apare o clădire nouă");
    expect(nextBuildingText(viewOf({ buildings_total: MAX_SLOTS }))).toBe("Orașul e complet");
  });

  it("counts down to the next ruin, faster in demo mode", () => {
    expect(minutesToNextRuin(viewOf({ points: 6 }))).toBe(18);
    expect(minutesToNextRuin(viewOf({ points: 6 }), 10)).toBe(2);
    expect(minutesToNextRuin(viewOf({ points: 90 }))).toBeNull();
    expect(dangerText(viewOf({}))).toBe("Orașul e întreg. Fiecare minut pe Reels îl macină.");
    expect(dangerText(viewOf({ points: 15 }))).toBe("Următoarea clădire cade după încă ~30 min de Reels");
  });

  it("formats durations", () => {
    expect(durationText(45)).toBe("45 s");
    expect(durationText(12 * 60)).toBe("12 min");
    expect(durationText(65 * 60)).toBe("1 h 5 min");
    expect(durationText(120 * 60)).toBe("2 h");
  });

  it("tells a building's story", () => {
    const now = at(12, 15);
    expect(whenText(at(12, 14, 2), now)).toBe("azi la 14:02");
    expect(whenText(at(11, 1, 13), now)).toBe("ieri la 01:13");
    expect(storyText(undefined, now)).toContain("primele clădiri");
    expect(storyText({ kind: "built", at: at(12, 14, 2), by: "leave" }, now)).toBe(
      "Construită azi la 14:02, după ce ai ales „Gata, ies”.",
    );
    expect(storyText({ kind: "fell", at: at(11, 1, 13), reelsSec: 1200, night: true }, now)).toBe(
      "S-a prăbușit ieri la 01:13, după 20 min de Reels, noaptea.",
    );
    expect(buildingName("bakery")).toBe("Brutăria");
    expect(buildingName("???")).toBe("Clădirea");
  });
});

describe("decisionWaitText", () => {
  it("says when the next good decision counts", () => {
    expect(decisionWaitText(0, 1000)).toBeNull();
    expect(decisionWaitText(10 * 60_000 + 1, 0)).toBe("Următoarea decizie bună contează peste 11 min.");
  });
});
