import { describe, expect, it } from "vitest";
import { pickLine, TOWN_LINES, type TownMood } from "./townMessages";

const mood: TownMood = { reelsMin: 125, night: false, hour: 14, streak: 0, good: 0, health: 100, ruins: 0 };

describe("pickLine", () => {
  it("has many lines and fills in the numbers", () => {
    expect(TOWN_LINES.length).toBeGreaterThan(60);
    const all = Array.from({ length: 200 }, () => pickLine(mood, []));
    expect(all.some((l) => l?.includes("2 h 5 min"))).toBe(true);
    expect(all.every((l) => l && !l.includes("{"))).toBe(true);
  });
  it("at night only says night-friendly lines", () => {
    const night = { ...mood, night: true, hour: 1, reelsMin: 0 };
    for (let i = 0; i < 100; i++) expect(pickLine(night, [])).not.toMatch(/soare|Bună dimineața|plimbare!/);
  });
  it("does not repeat one of the last 10", () => {
    const recent: string[] = [];
    const said = Array.from({ length: 10 }, () => pickLine(mood, recent));
    expect(new Set(said).size).toBe(10);
  });
});
