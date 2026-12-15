import { describe, expect, it } from "vitest";
import { City, CityConfig, CityViewFactory, MIN_PER_POINT_NIGHT, POINTS_PER_RUIN } from "@offtrack/engine";
import { parseSceneOverrides } from "./androidBridge";
import { parseDecisions } from "../hooks/useDecisions";
import { parseReelsSessions } from "../hooks/useReelsSessions";
import { countdownText, guardMinutes } from "../hooks/useGuard";
import { parsePermissions } from "../hooks/usePermissions";
import { offTrackModel } from "../domain/offTrackModel";
import { minutesToNextRuin } from "../domain/viewModels";
import { nightAt } from "../scene";

const MIN = 60_000;
const roWinter = (h: number, min = 0) => Date.UTC(2026, 11, 10, h - 2, min);

describe("Phase 4 — Bridge parsers & boundary validation", () => {
  it("parseDecisions drops malformed items, unknown fields kept harmless, handles non-arrays", () => {
    expect(parseDecisions(null)).toEqual([]);
    expect(parseDecisions(undefined)).toEqual([]);
    expect(parseDecisions("{}")).toEqual([]);
    expect(parseDecisions([
      { at: 1000, kind: "leave", extra: "ignored" },
      { at: 2000, kind: "calm" },
      { at: NaN, kind: "leave" },
      { at: Infinity, kind: "calm" },
      { at: "1000", kind: "leave" },
      { at: 3000, kind: "snooze10" },
      null,
    ])).toEqual([
      { at: 1000, kind: "leave", extra: "ignored" },
      { at: 2000, kind: "calm" },
    ]);
  });

  it("parseReelsSessions drops malformed items and keeps valid sessions", () => {
    expect(parseReelsSessions(null)).toEqual([]);
    expect(parseReelsSessions("bad")).toEqual([]);
    expect(
      parseReelsSessions([
        { start: 1000, end: 2000 },
        { start: 3000, end: null },
        { start: "1000", end: 2000 },
        { start: NaN, end: 2000 },
        { start: 1000, end: "bad" },
        null,
      ]),
    ).toEqual([
      { start: 1000, end: 2000 },
      { start: 3000, end: null },
    ]);
  });

  it("parsePermissions handles missing bridge, malformed JSON, and partial booleans", () => {
    expect(parsePermissions(undefined)).toBeNull();
    expect(parsePermissions("not-json")).toEqual({ accessibility: false, notifications: false });
    expect(parsePermissions('{"accessibility":1,"notifications":true}')).toEqual({
      accessibility: false,
      notifications: true,
    });
  });

  it("parseSceneOverrides clamps 0..100 and ignores unknown fields", () => {
    expect(parseSceneOverrides({ smog: -10, beauty: 101, mood: "happy", unknown: 123 })).toEqual({
      smog: 0,
      beauty: 100,
      mood: "happy",
    });
    expect(parseSceneOverrides({ smog: NaN, beauty: Infinity, mood: "furious" })).toEqual({});
  });

  it("guardMinutes rejects 0, negative, decimals, text, whitespace and clamps > 240", () => {
    for (const bad of ["", "   ", "0", 0, -1, "-5", "1.5", 1.5, "abc", "1".repeat(500)]) {
      expect(guardMinutes(bad)).toBeNull();
    }
    expect(guardMinutes("1")).toBe(1);
    expect(guardMinutes("240")).toBe(240);
    expect(guardMinutes("241")).toBe(240);
    expect(guardMinutes(999_999)).toBe(240);
    expect(countdownText(0)).toBe("0:00");
  });
});

describe("Phase 4 — Scale, idempotency, and onCardInfo day vs night", () => {
  it("offTrackModel handles 10,000 sessions in < 2 s", () => {
    const start = roWinter(10);
    const sessions = Array.from({ length: 10_000 }, (_, i) => ({
      start: start + i * 20_000,
      end: start + i * 20_000 + 12_000,
    }));
    const t0 = performance.now();
    const m1 = offTrackModel("u", sessions, [], start + 10_000 * 20_000);
    const elapsedMs = performance.now() - t0;
    const m2 = offTrackModel("u", [...sessions], [], start + 10_000 * 20_000);
    expect(m1.view).toEqual(m2.view);
    expect(elapsedMs).toBeLessThan(2_000);
  }, 30_000);

  it("minutesToNextRuin respects both day rate and night 2x rate", () => {
    const config = new CityConfig();
    const view = new CityViewFactory(config).create(City.create("u", config));
    const dayNow = roWinter(14, 0);
    const nightNow = roWinter(23, 30);
    expect(nightAt(dayNow)).toBe(0);
    expect(nightAt(nightNow)).toBe(1);
    expect(minutesToNextRuin(view, 1, nightAt(dayNow) >= 1)).toBe(POINTS_PER_RUIN * 2);
    expect(minutesToNextRuin(view, 1, nightAt(nightNow) >= 1)).toBe(POINTS_PER_RUIN * MIN_PER_POINT_NIGHT);
  });
});
