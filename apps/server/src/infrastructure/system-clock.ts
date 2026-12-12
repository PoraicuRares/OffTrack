import type { Clock } from "@busola/engine";

export class SystemClock implements Clock {
  now(): number {
    return Date.now();
  }
}
