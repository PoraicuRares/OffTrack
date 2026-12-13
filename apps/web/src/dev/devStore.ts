import { useSyncExternalStore } from "react";
import type { Decision } from "../domain/cityFromReels";
import type { ReelsSession } from "../hooks/useReelsSessions";

/**
 * Test data from the Dev tab, added to what the phone sends and kept across reloads (localStorage).
 * Remove this folder and the Dev tab before the launch.
 */
export type DevState = {
  sessions: ReelsSession[];
  decisions: Decision[];
  clockOffsetMs: number; // the app's clock runs this far ahead of the real one
  /** Demo mode changes: a visit that starts at or after `from` costs `speed` times more points. */
  speeds: { from: number; speed: number }[];
  sky: "auto" | "day" | "night";
  /** Four made-up friends on the map, to try the archipelago without a second phone. */
  testFriends: boolean;
  /** "Mod calm" in a browser, where no phone can block anything: when it ends, real time (epoch ms); 0 = none. */
  guardUntil: number;
};

const KEY = "offtrack.dev";
export const EMPTY_DEV: DevState = { sessions: [], decisions: [], clockOffsetMs: 0, speeds: [], sky: "auto", testFriends: false, guardUntil: 0 };

/** Keeps only valid fields, so a broken or old saved value can never break the app. */
export function parseDev(raw: string | null): DevState {
  try {
    const v = JSON.parse(raw ?? "null") as Partial<DevState> | null;
    if (!v || typeof v !== "object") return EMPTY_DEV;
    const num = (x: unknown, d: number) => (typeof x === "number" && Number.isFinite(x) ? x : d);
    return {
      sessions: Array.isArray(v.sessions)
        ? v.sessions.filter((s) => typeof s?.start === "number" && (typeof s.end === "number" || s.end === null))
        : [],
      decisions: Array.isArray(v.decisions)
        ? v.decisions.filter((d) => typeof d?.at === "number" && (d.kind === "leave" || d.kind === "calm"))
        : [],
      clockOffsetMs: num(v.clockOffsetMs, 0),
      speeds: Array.isArray(v.speeds)
        ? v.speeds.filter((x) => typeof x?.from === "number" && typeof x.speed === "number" && x.speed >= 1)
        : [],
      sky: v.sky === "day" || v.sky === "night" ? v.sky : "auto",
      testFriends: v.testFriends === true,
      guardUntil: num(v.guardUntil, 0),
    };
  } catch {
    return EMPTY_DEV;
  }
}

const read = (): string | null => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null; // storage off: test data lives until the page closes
  }
};

let raw = read();
let state = parseDev(raw);
const listeners = new Set<() => void>();

export function setDev(change: (s: DevState) => DevState): void {
  state = change(state);
  raw = JSON.stringify(state);
  try {
    localStorage.setItem(KEY, raw);
  } catch {
    /* storage off */
  }
  listeners.forEach((l) => l());
}

export function useDev(): DevState {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => void listeners.delete(l)),
    () => state,
  );
}

/** The demo speed for a visit that started at `start` (1 = real rules). */
export const speedAt = (s: DevState, start: number): number =>
  [...s.speeds].reverse().find((x) => x.from <= start)?.speed ?? 1;

/** The current demo speed. */
export const currentSpeed = (s: DevState): number => s.speeds.at(-1)?.speed ?? 1;

/** The app's clock: real time plus the Dev tab's offset. */
export const devNow = (s: DevState) => Date.now() + s.clockOffsetMs;
