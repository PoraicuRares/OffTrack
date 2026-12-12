import { describe, expect, it } from "vitest";
import { countdownText, guardMinutes } from "./useGuard";

describe("guard", () => {
  it("accepts whole minutes up to four hours", () => {
    expect(guardMinutes("45")).toBe(45);
    expect(guardMinutes(1000)).toBe(240);
    for (const bad of ["", "0", "-5", "1.5", "abc"]) expect(guardMinutes(bad)).toBeNull();
  });

  it("writes the time left", () => {
    expect(countdownText(65_000)).toBe("1:05");
    expect(countdownText(3_600_000 + 61_000)).toBe("1:01:01");
    expect(countdownText(-1)).toBe("0:00");
  });
});
