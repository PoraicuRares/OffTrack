import { useEffect, useState } from "react";
import type { Decision } from "../domain/cityFromReels";

/** Only well-formed decisions get through; anything else from the bridge is ignored. */
export function parseDecisions(detail: unknown): Decision[] {
  if (!Array.isArray(detail)) return [];
  return detail.filter(
    (d): d is Decision =>
      typeof d === "object" && d !== null && Number.isFinite((d as Decision).at) && ["leave", "calm"].includes((d as Decision).kind),
  );
}

/**
 * Decisions Kotlin stored ("Gata, ies", "Mod calm"), from the `offtrack-decisions` event. Call it BEFORE
 * useReelsSessions() in the same component: that hook's onAppReady() makes Kotlin send both events.
 */
export default function useDecisions(): Decision[] {
  const [decisions, setDecisions] = useState<Decision[]>([]);
  useEffect(() => {
    const handle = (event: Event) => setDecisions(parseDecisions((event as CustomEvent).detail));
    window.addEventListener("offtrack-decisions", handle);
    return () => window.removeEventListener("offtrack-decisions", handle);
  }, []);
  return decisions;
}
