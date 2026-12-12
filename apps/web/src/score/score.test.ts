import { describe, expect, it } from "vitest";
import { computeScore, lostPoints } from "./score";

const NOW = 1_797_085_000_000;
const closed = (seconds: number) => ({ start: NOW - seconds * 1000, end: NOW });
const open = (seconds: number) => ({ start: NOW - seconds * 1000, end: null });

describe("computeScore", () => {
  it("is 100 with no sessions", () => {
    expect(computeScore([], NOW)).toBe(100);
  });

  it("takes 1 point per 90 s", () => {
    expect(computeScore([closed(90)], NOW)).toBe(99);
    expect(computeScore([closed(60)], NOW)).toBeCloseTo(99.333, 3);
  });

  it("ignores sessions under 10 s", () => {
    expect(computeScore([closed(9)], NOW)).toBe(100);
    expect(computeScore([closed(10)], NOW)).toBeCloseTo(100 - 10 / 90, 10);
  });

  it("adds up several sessions", () => {
    expect(computeScore([closed(90), closed(180), closed(9)], NOW)).toBe(97);
  });

  it("counts an open session up to now, once it reaches 10 s", () => {
    expect(computeScore([open(180)], NOW)).toBe(98);
    expect(computeScore([open(9)], NOW)).toBe(100);
  });

  it("clamps at 0", () => {
    expect(computeScore([closed(10_000)], NOW)).toBe(0);
  });

  it("ignores reversed and non-finite sessions", () => {
    const bad = [
      { start: NOW, end: NOW - 60_000 },
      { start: NaN, end: NOW },
      { start: NOW, end: Infinity },
      { start: -Infinity, end: null },
    ];
    expect(computeScore(bad, NOW)).toBe(100);
  });
});

describe("lostPoints", () => {
  it("counts whole points lost from 100", () => {
    expect(lostPoints(100)).toBe(0);
    expect(lostPoints(99.5)).toBe(0);
    expect(lostPoints(87.3)).toBe(12);
    expect(lostPoints(0)).toBe(100);
  });
});
