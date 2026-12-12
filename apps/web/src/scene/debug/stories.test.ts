import { describe, expect, it } from "vitest";
import { STORIES, between } from "./stories";

describe("demo stories", () => {
  it("moves gradually and ends exactly on the target", () => {
    const from = STORIES["O zi bună"]!;
    const to = STORIES["O lună de doomscroll"]!;
    expect(between(from, to, 5, 10)).toEqual({ buildings: 10, ruins: 5, smog: 50, traffic: 55 });
    expect(between(from, to, 10, 10)).toEqual(to);
  });
});
