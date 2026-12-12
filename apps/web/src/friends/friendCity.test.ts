import { describe, expect, it } from "vitest";
import { friendView, parseFriend } from "./friendCity";

const row = { user_id: "a1", name: "  Andrei ", seed: "andrei", points: 20, buildings_total: 9, decisions_progress: 2, streak: 3, updated_at: "x" };

describe("parseFriend", () => {
  it("keeps a good row and trims the name", () => {
    expect(parseFriend(row)).toMatchObject({ id: "a1", name: "Andrei", seed: "andrei", points: 20, buildings_total: 9 });
  });
  it("drops rows a broken or hostile server could send", () => {
    expect(parseFriend(null)).toBeNull();
    expect(parseFriend({ ...row, buildings_total: 999 })).toBeNull();
    expect(parseFriend({ ...row, points: 9 * 15 + 1 })).toBeNull();
    expect(parseFriend({ ...row, decisions_progress: 3 })).toBeNull();
    expect(parseFriend({ ...row, points: 1.5 })).toBeNull();
  });
  it("gives every friend their own island, even with the default city id", () => {
    expect(parseFriend({ ...row, seed: "demo" })!.seed).toBe("a1");
    expect(parseFriend({ ...row, name: "" })!.name).toBe("Prieten");
  });
});

describe("friendView", () => {
  it("draws the friend's numbers with the engine", () => {
    expect(friendView(parseFriend(row)!)).toMatchObject({ buildings_total: 9, ruins: 1, decisions_progress: 2 });
  });
});
