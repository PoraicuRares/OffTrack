import type { ReelsSession } from "../hooks/useReelsSessions";

export type { ReelsSession };

export const INITIAL_SCORE = 100;
export const SECONDS_PER_POINT = 90;
export const MIN_SESSION_SEC = 10;

// Session times are epoch milliseconds (System.currentTimeMillis() in ReelsEventStore.kt).
const MS_PER_SEC = 1000;

/** Total Reels time in seconds; an open session counts up to `nowMs`. */
export function totalReelsSeconds(sessions: ReelsSession[], nowMs: number): number {
  return sessions.reduce((total, { start, end }) => {
    const seconds = ((end ?? nowMs) - start) / MS_PER_SEC;
    // Also drops negative (end < start) and non-finite durations.
    return Number.isFinite(seconds) && seconds >= MIN_SESSION_SEC ? total + seconds : total;
  }, 0);
}

export function computeScore(sessions: ReelsSession[], nowMs: number): number {
  return Math.max(0, INITIAL_SCORE - totalReelsSeconds(sessions, nowMs) / SECONDS_PER_POINT);
}
