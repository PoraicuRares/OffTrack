import type { SessionSummary } from "@busola/engine";
import { randomUUID } from "node:crypto";

const DRIFT_SEC = 20 * 60;

export type DecisionKind = "drift20" | "leave" | "calm";

/** The synthetic session behind a stage button, for when the phone fails. */
export function demoSession(userId: string, kind: DecisionKind, now: number): SessionSummary {
  const aimlessSec = kind === "drift20" ? DRIFT_SEC : 0;
  return {
    session_id: randomUUID(),
    user_id: userId,
    app: "instagram",
    started_at: now,
    updated_at: now,
    ended: true,
    entry_source: "launcher",
    intent: "none",
    on_purpose_sec: 0,
    aimless_sec: aimlessSec,
    night_aimless_sec: 0,
    drifted: aimlessSec > 0,
    response: kind === "drift20" ? null : kind,
  };
}
