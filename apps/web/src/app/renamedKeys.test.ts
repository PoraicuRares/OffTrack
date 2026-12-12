import { describe, expect, it } from "vitest";
import { moveOldKeys } from "./renamedKeys";

const memory = (init: Record<string, string>) => {
  const m = new Map(Object.entries(init));
  return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
};

describe("old Busola keys", () => {
  it("move to the new names once and never overwrite newer data", () => {
    const s = memory({ "busola.auth": "A", "busola.name": "Ana", "offtrack.name": "Ioana" });
    moveOldKeys(s);
    expect(Object.fromEntries(s.m)).toEqual({ "offtrack.auth": "A", "offtrack.name": "Ioana" });
  });
});
