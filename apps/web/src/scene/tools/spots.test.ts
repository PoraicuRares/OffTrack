import { describe, expect, it } from "vitest";
import { ringOf } from "../layout/hex";
import { toolHex } from "./spots";

describe("tool spots", () => {
  it.each([1, 2])("puts the three tools on different decor hexes (rings %i)", (rings) => {
    const hexes = (["posta", "paza", "santier"] as const).map((name) => toolHex(rings, name));
    expect(hexes.every((h) => ringOf(h.q, h.r) === rings + 1)).toBe(true);
    expect(new Set(hexes.map((h) => `${h.q},${h.r}`)).size).toBe(3);
  });
});
