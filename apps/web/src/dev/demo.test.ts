import { describe, expect, it } from "vitest";
import { offTrackModel } from "../domain/offTrackModel";
import { DEMO } from "./demo";
import { devNow, EMPTY_DEV, speedAt, type DevState } from "./devStore";

describe("demo story", () => {
  it("grows the city, knocks it down, then brings it back", () => {
    let s: DevState = { ...EMPTY_DEV, decisions: [{ at: 1, kind: "leave" }] };
    const seen: { say: string; health: number; total: number }[] = [];
    for (const beat of DEMO) {
      s = beat.step(s);
      const { view } = offTrackModel("u", s.sessions, [], devNow(s), (start) => speedAt(s, start), s.decisions);
      seen.push({ say: beat.say, health: view.health, total: view.buildings_total });
    }
    const at = (say: string) => seen.find((x) => x.say.startsWith(say))!;
    expect(seen[0]!.total).toBe(6); // a clean slate
    expect(at("Ziua 3").total).toBe(8);
    expect(Math.min(...seen.map((x) => x.health))).toBeLessThan(50); // the fall
    expect(seen[seen.length - 2]!.health).toBe(100); // back on its feet
    expect(seen[seen.length - 1]!.total).toBeGreaterThan(9); // and growing
  });
});
