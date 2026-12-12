import { describe, expect, it } from "vitest";
import { parseSceneOverrides } from "./androidBridge";

describe("parseSceneOverrides", () => {
  it("keeps valid fields and clamps levels", () => {
    expect(parseSceneOverrides({ smog: 150, beauty: 40.4, mood: "sad" })).toEqual({ smog: 100, beauty: 40, mood: "sad" });
    expect(parseSceneOverrides({ smog: -5 })).toEqual({ smog: 0 });
  });

  it("ignores bad input", () => {
    expect(parseSceneOverrides({ smog: "70", beauty: NaN, mood: "angry", tools: { paza: true } })).toEqual({});
    for (const bad of [null, undefined, 5, "smog", []]) expect(parseSceneOverrides(bad)).toEqual({});
  });
});
