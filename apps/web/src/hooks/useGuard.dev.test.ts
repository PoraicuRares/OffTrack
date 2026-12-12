import { describe, expect, it } from "vitest";
import { parseDev } from "../dev/devStore";

describe("pretend guard", () => {
  it("keeps a saved end time and drops a broken one", () => {
    expect(parseDev(JSON.stringify({ guardUntil: 123 })).guardUntil).toBe(123);
    expect(parseDev(JSON.stringify({ guardUntil: "x" })).guardUntil).toBe(0);
  });
});
