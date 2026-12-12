import { durationText, whenText } from "./domain/viewModels";
import type { ReelsSession } from "./hooks/useReelsSessions";

/** One line of the Reels history: "azi la 14:02 · 18 min", or "… · acum" for the visit still running. */
export function formatSession(session: ReelsSession, nowMs: number): string {
  const length = session.end === null ? "acum" : durationText((session.end - session.start) / 1000);
  return `${whenText(session.start, nowMs)} · ${length}`;
}
