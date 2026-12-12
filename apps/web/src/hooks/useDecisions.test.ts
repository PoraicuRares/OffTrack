import { describe, expect, it } from "vitest";
import { parseDecisions } from "./useDecisions";

describe("parseDecisions", () => {
  it("keeps well-formed decisions only", () => {
    const ok = { at: 1_797_085_000_000, kind: "leave" };
    expect(parseDecisions([ok, { at: 5, kind: "calm" }, { at: "x", kind: "leave" }, { at: 5, kind: "snooze10" }, null, 7])).toEqual([
      ok,
      { at: 5, kind: "calm" },
    ]);
    for (const bad of [null, undefined, {}, "leave"]) expect(parseDecisions(bad)).toEqual([]);
  });
});
