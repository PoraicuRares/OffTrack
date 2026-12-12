import { describe, expect, it } from "vitest";
import { COLLAPSE_SEC, GROW_SEC, SCAFFOLD_SEC, changeFor, collapsePose, crackPose, damp, growScale, upgradeScale } from "./timing";

const look = (state: "empty" | "intact" | "ruin", damage = 0, level = 0) => ({ state, damage, level });

describe("transitions", () => {
  it("picks the animation from how the slot changed", () => {
    expect(changeFor(look("empty"), look("intact"))).toBe("appear");
    expect(changeFor(look("ruin", 12), look("intact"))).toBe("rebuild");
    expect(changeFor(look("intact", 9), look("ruin", 13))).toBe("collapse");
    expect(changeFor(look("intact", 2), look("intact", 5))).toBe("crack");
    expect(changeFor(look("ruin", 11), look("ruin", 14))).toBe("crack");
    expect(changeFor(look("intact", 0, 1), look("intact", 0, 2))).toBe("upgrade");
    expect(changeFor(look("intact", 5), look("intact", 0))).toBeNull();
    expect(changeFor(look("empty"), look("ruin", 12))).toBeNull();
    expect(changeFor(look("ruin", 12), look("empty"))).toBeNull();
  });

  it("cracks with a short shiver and grows a level with a small breath", () => {
    expect(Math.abs(crackPose(0.05, false).shake)).toBeGreaterThan(0);
    expect(crackPose(0.05, true)).toMatchObject({ shake: 0, dust: 0 });
    expect(upgradeScale(0.25, false)).toBeGreaterThan(1);
    expect(upgradeScale(0.25, true)).toBe(1);
  });

  it("a new building grows at once, a rebuilt one waits for the scaffolding", () => {
    expect(growScale(GROW_SEC, false, 0)).toBeCloseTo(1);
    expect(growScale(GROW_SEC, false)).toBe(0);
  });

  it("sinks over 0.6 s, with shake and dust", () => {
    const mid = collapsePose(COLLAPSE_SEC / 2, false);
    expect(mid.sink).toBeGreaterThan(0);
    expect(mid.dust).toBeCloseTo(1);
    expect(collapsePose(COLLAPSE_SEC, false)).toMatchObject({ sink: 1, done: true });
  });

  it("skips shake and dust with reduced motion", () => {
    expect(collapsePose(0.1, true)).toMatchObject({ shake: 0, dust: 0 });
  });

  it("waits behind the scaffolding, then grows with a bounce unless motion is reduced", () => {
    expect(growScale(SCAFFOLD_SEC - 0.1, false)).toBe(0);
    const late = SCAFFOLD_SEC + GROW_SEC * 0.7;
    expect(growScale(late, false)).toBeGreaterThan(1);
    expect(growScale(late, true)).toBeLessThanOrEqual(1);
    expect(growScale(SCAFFOLD_SEC + GROW_SEC, false)).toBeCloseTo(1);
  });

  it("damps towards the target and lands on it", () => {
    expect(damp(0, 100, 0.1)).toBeGreaterThan(0);
    expect(damp(0, 100, 0.1)).toBeLessThan(100);
    expect(damp(99.99, 100, 0.1)).toBe(100);
  });
});
