import { useEffect, useState } from "react";
import { computeScore, type ReelsSession } from "../score/score";

/** Score derived from the sessions; ticks every second while one is open. */
export default function useScore(sessions: ReelsSession[]): number {
  const [now, setNow] = useState(Date.now);
  const hasOpen = sessions.some((session) => session.end === null);

  useEffect(() => {
    if (!hasOpen) return;
    setNow(Date.now()); // `now` is stale if nothing was ticking until here.
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [hasOpen]);

  return computeScore(sessions, now);
}
