import { expect, test } from "vitest";
import { formatDuration } from "./sessionFormat";

test("formats session durations", () => {
  expect(formatDuration(-500)).toBe("0s");
  expect(formatDuration(0)).toBe("0s");
  expect(formatDuration(65_000)).toBe("1m 5s");
  expect(formatDuration(3_600_000)).toBe("1h 0m");
});
