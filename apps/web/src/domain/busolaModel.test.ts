import { describe, expect, it } from "vitest";
import { busolaModel } from "./busolaModel";

const at = (h: number, min = 0) => Date.UTC(2026, 11, 12, h - 2, min); // Bucharest winter time

describe("busolaModel", () => {
  it("brings the city, its next slot and today's numbers together", () => {
    const now = at(15);
    const model = busolaModel(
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
    const model = busolaModel("u", [{ start: at(13), end: at(13, 3) }], [], at(15), () => 10);
    expect(model.view.ruins).toBe(1);
    expect(model.today.reelsSec).toBe(180);
  });
});
