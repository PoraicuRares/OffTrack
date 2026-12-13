import { describe, expect, it } from "vitest";
import { CityConfig, CityViewFactory } from "@offtrack/engine";
import { cityHistory, countedDecisions, decisionSummary, nextBuildSlot, nextDecisionAt, nightSeconds, reelsSummary, replay } from "./cityFromReels";

const config = new CityConfig();
const views = new CityViewFactory(config);
const MIN = 60_000;
const at = (y: number, m: number, d: number, h: number, min = 0) => Date.UTC(y, m - 1, d, h - 2, min); // Bucharest winter time
const view = (city: ReturnType<typeof replay>) => views.create(city);

describe("nightSeconds", () => {
  it("splits a session across 23:00", () => {
    const start = at(2026, 12, 10, 22, 50);
    expect(nightSeconds(start, start + 30 * MIN)).toBe(20 * 60);
  });

  it("is zero by day and full by night", () => {
    expect(nightSeconds(at(2026, 12, 10, 14), at(2026, 12, 10, 14) + 30 * MIN)).toBe(0);
    expect(nightSeconds(at(2026, 12, 11, 1), at(2026, 12, 11, 1) + 30 * MIN)).toBe(30 * 60);
  });
});

describe("reelsSummary", () => {
  const now = at(2026, 12, 10, 12);
  it("turns a visit into an aimless session", () => {
    const s = reelsSummary("u", { start: now - 40 * MIN, end: now }, now)!;
    expect(s).toMatchObject({ session_id: `reels-${now - 40 * MIN}`, aimless_sec: 2400, night_aimless_sec: 0, ended: true });
  });

  it("counts an open visit up to now, capped, and drops very short ones", () => {
    expect(reelsSummary("u", { start: now - 10 * MIN, end: null }, now)).toMatchObject({ aimless_sec: 600, ended: false });
    expect(reelsSummary("u", { start: now - 48 * 3600_000, end: null }, now)!.aimless_sec).toBe(4 * 3600);
    expect(reelsSummary("u", { start: now - 5000, end: now }, now)).toBeNull();
  });
});

describe("replay", () => {
  const noon = at(2026, 12, 10, 12);
  const reels = (start: number, minutes: number) =>
    reelsSummary("u", { start, end: start + minutes * MIN }, start + minutes * MIN)!;

  it("is a clean city without anything", () => {
    expect(view(replay("u", [], noon))).toMatchObject({ points: 0, ruins: 0, buildings_total: 6 });
  });

  it("gives 1 point per 2 aimless minutes and ruins a building per 15 (30 min)", () => {
    expect(view(replay("u", [reels(noon - 60 * MIN, 40)], noon))).toMatchObject({ points: 20, ruins: 1 });
    // Short visits add up: 20 + 5 + 5 minutes weigh as much as one visit of 30.
    const split = [reels(noon - 30 * MIN, 20), reels(noon - 10 * MIN, 5), reels(noon - 5 * MIN, 5)];
    expect(view(replay("u", split, noon))).toMatchObject({ points: 15, ruins: 1 });
    expect(view(replay("u", [reels(noon - 70 * MIN, 60)], noon))).toMatchObject({ points: 30, ruins: 2 });
  });

  it("night minutes count double", () => {
    const night = at(2026, 12, 11, 0);
    expect(view(replay("u", [reels(night, 40)], night + 40 * MIN)).points).toBe(40);
  });

  it("at 05:00 a sixth of the city stands up again after a heavy day, a third after a good day (or a day with none)", () => {
    const day1 = reels(at(2026, 12, 10, 12), 120); // 60 points = 4 ruins
    expect(view(replay("u", [day1], at(2026, 12, 10, 20))).points).toBe(60);
    expect(view(replay("u", [day1], at(2026, 12, 11, 9))).points).toBe(45); // heavy day: one building
    expect(view(replay("u", [day1], at(2026, 12, 12, 9))).points).toBe(15); // the 11th had no Reels: two more
    const heavy2 = reels(at(2026, 12, 11, 12), 40);
    expect(view(replay("u", [day1, heavy2], at(2026, 12, 12, 9))).points).toBe(50); // 45 + 20 − 15
    const good2 = reels(at(2026, 12, 11, 12), 14);
    expect(view(replay("u", [day1, good2], at(2026, 12, 12, 9))).points).toBe(22); // 45 + 7 − 30
  });

  it("a city in ruins takes days to recover, not one night", () => {
    const wrecked = reels(at(2026, 12, 10, 9), 240); // everything falls: 6 of 6
    expect(view(replay("u", [wrecked], at(2026, 12, 10, 20))).health).toBe(0);
    expect(view(replay("u", [wrecked], at(2026, 12, 11, 9))).health).toBe(17); // 1 of 6 back
    expect(view(replay("u", [wrecked], at(2026, 12, 12, 9))).health).toBe(50); // + 2 after a quiet day
    expect(view(replay("u", [wrecked], at(2026, 12, 13, 9))).health).toBe(83);
    expect(view(replay("u", [wrecked], at(2026, 12, 14, 9))).health).toBe(100);
  });

  it("counts a good decision at most once per 30 minutes", () => {
    const d = (min: number) => ({ at: noon + min * MIN, kind: "leave" as const });
    expect(countedDecisions([d(0), d(1), d(2), d(29), d(30), d(45), d(61)]).map((x) => (x.at - noon) / MIN)).toEqual([0, 30, 61]);
    expect(nextDecisionAt([d(0), d(10)])).toBe(noon + 30 * MIN);
    expect(nextDecisionAt([])).toBe(0);
  });

  it("three good decisions build a house, and leaving takes 5 points off", () => {
    const decisions = [1, 2, 3].map((n) => decisionSummary("u", { at: noon + n * MIN, kind: n === 2 ? "calm" : "leave" }));
    expect(view(replay("u", decisions, noon + 10 * MIN))).toMatchObject({ buildings_total: 7, decisions_progress: 0 });
    const withDrift = [reels(noon - 60 * MIN, 40), decisionSummary("u", { at: noon, kind: "leave" })];
    expect(view(replay("u", withDrift, noon + MIN)).points).toBe(15);
  });

  it("does not depend on the order or on repeats", () => {
    const a = reels(noon - 100 * MIN, 20);
    const b = reels(noon - 60 * MIN, 30);
    expect(replay("u", [b, a, a], noon).toState().points).toBe(replay("u", [a, b], noon).toState().points);
  });
});

describe("cityHistory", () => {
  const now = at(2026, 12, 12, 15);
  const reels = (start: number, minutes: number) => reelsSummary("u", { start, end: start + minutes * MIN }, now)!;
  const decide = (t: number, kind: "leave" | "calm") => decisionSummary("u", { at: t, kind });

  it("gives the same city as replay and tells what happened to each building", () => {
    const sessions = [
      reels(at(2026, 12, 12, 9), 30),
      decide(at(2026, 12, 12, 10), "calm"),
      decide(at(2026, 12, 12, 11), "calm"),
      decide(at(2026, 12, 12, 12), "calm"),
    ];
    const { city, stories } = cityHistory("u", sessions, now, config);
    expect(view(city)).toEqual(view(replay("u", sessions, now, config)));
    const told = [...stories.values()];
    expect(told).toContainEqual({ kind: "fell", at: at(2026, 12, 12, 9, 30), reelsSec: 1800, night: false });
    // The third decision builds a house where the scaffolding was; the ruin stays a ruin.
    expect(told).toContainEqual({ kind: "built", at: at(2026, 12, 12, 12), by: "calm" });
    expect(view(city).ruins).toBe(1);
  });

  it("tells who built a house", () => {
    const sessions = [9, 10, 11].map((h) => decide(at(2026, 12, 12, h), "leave"));
    const { stories } = cityHistory("u", sessions, now, config);
    expect([...stories.values()]).toEqual([{ kind: "built", at: at(2026, 12, 12, 11), by: "leave" }]);
  });

  it("tells a morning repair", () => {
    const { stories } = cityHistory("u", [reels(at(2026, 12, 11, 14), 40)], now, config);
    expect([...stories.values()]).toContainEqual({ kind: "rebuilt", at: now, by: "morning" });
  });
});

describe("nextBuildSlot", () => {
  it("is an empty slot that the next building takes", () => {
    const city = replay("u", [], at(2026, 12, 12, 15), config);
    const slot = nextBuildSlot(city, config)!;
    expect(view(city).slots[slot]!.state).toBe("empty");
    const sessions = [1, 2, 3].map((h) => decisionSummary("u", { at: at(2026, 12, 12, h + 8), kind: "leave" }));
    expect(view(replay("u", sessions, at(2026, 12, 12, 15), config)).slots[slot]!.state).not.toBe("empty");
  });
});

describe("demo speed", () => {
  it("makes Reels time cost more points", () => {
    const now = at(2026, 12, 12, 15);
    const s = reelsSummary("u", { start: now - 3 * MIN, end: now }, now, 10)!;
    expect(s.aimless_sec).toBe(1800);
    expect(view(replay("u", [s], now, config)).ruins).toBe(1);
  });
});
