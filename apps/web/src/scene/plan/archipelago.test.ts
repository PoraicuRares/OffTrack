import { describe, expect, it } from "vitest";
import { archipelago } from "./archipelago";

describe("archipelago", () => {
  it("puts friends on a ring that clears every island, with a free spot after them", () => {
    const { islands, free, worldRadius } = archipelago(10, [8, 12]);
    expect(islands).toHaveLength(2);
    for (const p of islands) expect(Math.hypot(p.x, p.z)).toBeGreaterThan(10 + 12);
    expect(Math.hypot(islands[0]!.x - islands[1]!.x, islands[0]!.z - islands[1]!.z)).toBeGreaterThan(12 + 8);
    expect(free).not.toBeNull();
    expect(worldRadius).toBeGreaterThan(Math.hypot(islands[0]!.x, islands[0]!.z));
    expect(archipelago(10, Array(9).fill(8)).free).toBeNull();
  });
});
