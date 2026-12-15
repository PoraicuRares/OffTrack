import { expect, test } from "vitest";
import { formatSession } from "./sessionFormat";

const at = (h: number, min = 0) => Date.UTC(2026, 11, 12, h - 2, min); // Bucharest winter time

test("formats a Reels visit in English", () => {
  expect(formatSession({ start: at(14, 2), end: at(14, 20) }, at(15))).toBe("today at 14:02 · 18 min");
  expect(formatSession({ start: at(14, 50), end: null }, at(15))).toBe("today at 14:50 · now");
});
