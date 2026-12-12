import { describe, expect, it } from "vitest";
import { COLLAPSE_SEC, GROW_SEC, SCAFFOLD_SEC, collapsePose, damp, growScale, transitionFor } from "./timing";

describe("transitions", () => {
  it("collapses a standing building and rebuilds through scaffolding", () => {
    expect(transitionFor("intact", "ruin")).toBe("collapse");
    expect(transitionFor("ruin", "intact")).toBe("rebuild");
    expect(transitionFor("empty", "intact")).toBe("rebuild");
    expect(transitionFor("empty", "ruin")).toBeNull();
    expect(transitionFor("ruin", "empty")).toBeNull();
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
