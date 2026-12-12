import { describe, expect, it, vi } from "vitest";
import type { CityClient } from "../services/CityClient";
import { DEMO_ACTIONS } from "./demoActions";

describe("DEMO_ACTIONS", () => {
  it("has the six stage buttons, each calling the matching client method", async () => {
    const client = {
      simulate: vi.fn(),
      decision: vi.fn(),
      reset: vi.fn(),
    } as unknown as CityClient;
    expect(DEMO_ACTIONS.map((a) => a.label)).toEqual([
      "Derulează o lună de doomscroll",
      "Recuperare",
      "+20 min fără scop",
      "Gata, ies",
      "Mod calm",
      "Reset",
    ]);
    for (const action of DEMO_ACTIONS) await action.run(client, "demo");
    expect(client.simulate).toHaveBeenNthCalledWith(1, "demo", "doomscroll", 30, 15);
    expect(client.simulate).toHaveBeenNthCalledWith(2, "demo", "recovery", 7, 8);
    expect(client.decision).toHaveBeenCalledWith("demo", "drift20");
    expect(client.decision).toHaveBeenCalledWith("demo", "leave");
    expect(client.decision).toHaveBeenCalledWith("demo", "calm");
    expect(client.reset).toHaveBeenCalledWith("demo");
  });
});
