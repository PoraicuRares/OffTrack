import { describe, expect, it } from "vitest";
import { offTrackModel } from "./offTrackModel";

const at = (h: number, min = 0) => Date.UTC(2026, 11, 12, h - 2, min); // Bucharest winter time

describe("offTrackModel", () => {
  it("brings the city, its next slot and today's numbers together", () => {
    const now = at(15);
    const model = offTrackModel(
      "u",
      [{ start: at(13), end: at(13, 40) }],
      [{ at: at(14), kind: "leave" }],
      now,
    );
    // 40 min = 20 points, "Gata, ies" takes 5 off: 15 points = one ruin, one decision towards the next house.
    expect(model.view.points).toBe(15);
    expect(model.view.ruins).toBe(1);
    expect(model.view.decisions_progress).toBe(1);
    expect(model.nextSlot).not.toBeNull();
    expect(model.today.reelsSec).toBe(40 * 60);
  });

  it("demo speed changes the city, not the real minutes", () => {
    const model = offTrackModel("u", [{ start: at(13), end: at(13, 3) }], [], at(15), () => 10);
    expect(model.view.ruins).toBe(1);
    expect(model.today.reelsSec).toBe(180);
  });
});

describe("offTrackModel test decisions", () => {
  it("Dev tab decisions all count, so three taps build a house", () => {
    const taps = [1, 2, 3].map((m) => ({ at: at(14, m), kind: "leave" as const }));
    expect(offTrackModel("u", [], taps, at(15)).view.buildings_total).toBe(6); // phone: one per 30 min
    expect(offTrackModel("u", [], [], at(15), () => 1, taps).view.buildings_total).toBe(7);
  });

  it("a big city repairs in proportion: a sixth of 30 buildings after a heavy day", () => {
    const t0 = Date.UTC(2026, 11, 9, 8); // 10:00 Bucharest
    const decisions = Array.from({ length: 72 }, (_, i) => ({ at: t0 + i * 60_000, kind: "leave" as const }));
    const wrecked = [{ start: Date.UTC(2026, 11, 10, 8), end: Date.UTC(2026, 11, 10, 18) }]; // 10 h, capped at 4 h
    const at = (ms: number) => offTrackModel("u", wrecked, [], ms, () => 1, decisions).view;
    const night = at(Date.UTC(2026, 11, 10, 20));
    const morning = at(Date.UTC(2026, 11, 11, 7));
    expect(night.buildings_total).toBe(30);
    expect(night.ruins - morning.ruins).toBe(5);
  });
});
