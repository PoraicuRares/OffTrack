import { describe, expect, it } from "vitest";
import { DayBoundary, TZ } from "..";
import { cityWith, config, session } from "./fixtures";

const at = (iso: string) => Date.parse(iso);
const boundary = new DayBoundary(config);
const keyOf = (iso: string) => boundary.dayKey(at(iso), TZ, 5);

describe("Engine — City", () => {
  it("10. Morning halves", () => {
    const night = cityWith({ points: 60, last_rollover_day: keyOf("2026-12-01T23:00:00+02:00") });
    const morning = night.rollover(at("2026-12-02T05:01:00+02:00"), TZ);
    expect(morning.toState()).toMatchObject({ points: 30, last_rollover_day: "2026-12-02" });
    expect(morning.rollover(at("2026-12-02T22:00:00+02:00"), TZ).toState().points).toBe(30);
  });

  it("11. Several days", () => {
    const city = cityWith({ points: 80, buildings_total: 8, last_rollover_day: "2026-12-01" });
    expect(city.rollover(at("2026-12-04T12:00:00+02:00"), TZ).toState().points).toBe(10);
  });

  it("Scenario: 2 h aimless ruins 4 of 6, the next morning half of them is rebuilt", () => {
    const day1 = cityWith()
      .rollover(at("2026-12-01T12:00:00+02:00"), TZ)
      .applySession(session({ aimless_sec: 2 * 3600 }));
    expect([day1.toState().points, day1.ruins]).toEqual([60, 4]);
    const day2 = day1.rollover(at("2026-12-02T08:00:00+02:00"), TZ);
    expect([day2.toState().points, day2.ruins]).toEqual([30, 2]);
  });

  it("only remembers the day on the first rollover of a new city", () => {
    const city = cityWith({ points: 40 }).rollover(at("2026-12-01T12:00:00+02:00"), TZ);
    expect(city.toState()).toMatchObject({ points: 40, last_rollover_day: "2026-12-01" });
  });

  it("does not go back in time when the clock does", () => {
    const city = cityWith({ points: 40, last_rollover_day: "2026-12-05" });
    const earlier = city.rollover(at("2026-12-03T12:00:00+02:00"), TZ);
    expect(earlier.toState()).toMatchObject({ points: 40, last_rollover_day: "2026-12-05" });
  });
});

describe("DayBoundary", () => {
  it("starts the day at 05:00 local time", () => {
    expect(keyOf("2026-12-02T04:59:59+02:00")).toBe("2026-12-01");
    expect(keyOf("2026-12-02T05:00:00+02:00")).toBe("2026-12-02");
    expect(keyOf("2027-01-01T00:30:00+02:00")).toBe("2026-12-31");
  });

  it("follows summer time on both DST changes", () => {
    expect(keyOf("2027-03-28T04:59:00+03:00")).toBe("2027-03-27");
    expect(keyOf("2027-03-28T05:00:00+03:00")).toBe("2027-03-28");
    expect(keyOf("2027-10-31T04:59:00+02:00")).toBe("2027-10-30");
    expect(keyOf("2027-10-31T05:00:00+02:00")).toBe("2027-10-31");
  });

  it("counts the boundaries crossed since a day key", () => {
    expect(boundary.boundariesCrossed("2027-03-27", at("2027-03-29T05:00:00+03:00"))).toBe(2);
    expect(boundary.boundariesCrossed("2026-12-02", at("2026-12-01T12:00:00+02:00"))).toBe(0);
  });
});
