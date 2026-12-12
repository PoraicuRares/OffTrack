import { City, CityConfig, TZ, type SessionSummary } from "@busola/engine";
import type { ReelsSession } from "../hooks/useReelsSessions";
import { MIN_SESSION_SEC } from "../score/score";

/** A decision made on the phone ("Ai terminat?" / "Mod calm"); `at` is epoch ms. */
export type Decision = { at: number; kind: "leave" | "calm" };

/** A forgotten, never-closed session must not count for days. */
export const MAX_SESSION_SEC = 4 * 3600;

const MINUTE_MS = 60_000;
const NIGHT_START_HOUR = 23;
const NIGHT_END_HOUR = 5;
const hourFormat = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", hourCycle: "h23" });

const isNight = (ms: number): boolean => {
  const hour = Number(hourFormat.formatToParts(ms).find((p) => p.type === "hour")?.value);
  return hour >= NIGHT_START_HOUR || hour < NIGHT_END_HOUR;
};

/** Seconds of [startMs, endMs) between 23:00 and 05:00 Bucharest time (checked minute by minute). */
export function nightSeconds(startMs: number, endMs: number): number {
  let night = 0;
  for (let t = startMs; t < endMs; t += MINUTE_MS) {
    if (isNight(t)) night += Math.min(MINUTE_MS, endMs - t) / 1000;
  }
  return Math.round(night);
}

const base = (userId: string, id: string, at: number): SessionSummary => ({
  session_id: id,
  user_id: userId,
  app: "instagram",
  started_at: at,
  updated_at: at,
  ended: true,
  entry_source: "launcher",
  intent: "none",
  on_purpose_sec: 0,
  aimless_sec: 0,
  night_aimless_sec: 0,
  drifted: false,
  response: null,
});

/**
 * One Reels visit as a session. Until the phone tells entry source and intent, all Reels time counts as
 * aimless (the same simplification as the score). Too short a visit is null.
 */
export function reelsSummary(userId: string, session: ReelsSession, nowMs: number): SessionSummary | null {
  const end = session.end ?? nowMs;
  const seconds = Math.min((end - session.start) / 1000, MAX_SESSION_SEC);
  if (!Number.isFinite(seconds) || seconds < MIN_SESSION_SEC) return null;
  const stop = session.start + seconds * 1000;
  return {
    ...base(userId, `reels-${session.start}`, session.start),
    updated_at: stop,
    ended: session.end !== null,
    aimless_sec: seconds,
    night_aimless_sec: nightSeconds(session.start, stop),
    drifted: true,
  };
}

/** A button pressed on the phone as a session with no aimless time and that response. */
export const decisionSummary = (userId: string, decision: Decision): SessionSummary => ({
  ...base(userId, `decision-${decision.at}-${decision.kind}`, decision.at),
  response: decision.kind,
});

/**
 * The city as the engine rules make it from what happened, in order: points per session, the morning
 * halving at 05:00, good decisions building new houses. The same input always gives the same city.
 */
export function replay(userId: string, sessions: SessionSummary[], nowMs: number, config = new CityConfig()): City {
  const ordered = [...sessions].sort((a, b) => a.started_at - b.started_at);
  const city = ordered.reduce(
    (c, s) => c.rollover(s.started_at, config.tz).applySession(s),
    City.create(userId, config),
  );
  return city.rollover(nowMs, config.tz);
}
