import { describe, expect, it } from "vitest";
import { EMPTY_DEV, parseDev, speedAt } from "./devStore";

describe("parseDev", () => {
  it("falls back to empty test data on anything broken", () => {
    expect(parseDev(null)).toEqual(EMPTY_DEV);
    expect(parseDev("{nope")).toEqual(EMPTY_DEV);
    expect(parseDev("42")).toEqual(EMPTY_DEV);
  });

  it("keeps only valid entries", () => {
    const parsed = parseDev(
      JSON.stringify({
        sessions: [{ start: 1, end: 2 }, { start: "x" }, { start: 3, end: null }],
        decisions: [{ at: 5, kind: "leave" }, { at: 6, kind: "snooze" }],
        clockOffsetMs: 3600,
        speeds: [{ from: 10, speed: 10 }, { from: 20, speed: 0 }],
        sky: "night",
        testFriends: "yes",
        guardUntil: "soon",
      }),
    );
    expect(parsed).toEqual({
      sessions: [{ start: 1, end: 2 }, { start: 3, end: null }],
      decisions: [{ at: 5, kind: "leave" }],
      clockOffsetMs: 3600,
      speeds: [{ from: 10, speed: 10 }],
      sky: "night",
      testFriends: false,
      guardUntil: 0,
    });
  });

  it("speeds up only the visits started after the speed was set", () => {
    const dev = { ...EMPTY_DEV, speeds: [{ from: 100, speed: 10 }, { from: 200, speed: 1 }] };
    expect([speedAt(dev, 50), speedAt(dev, 100), speedAt(dev, 150), speedAt(dev, 250)]).toEqual([1, 10, 10, 1]);
  });
});
