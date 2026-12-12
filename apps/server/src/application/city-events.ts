import type { CityView, SessionSummary } from "@busola/engine";
import type { CityEvent } from "../ports/city-event-publisher";

const TEXTS: Record<CityEvent["kind"], string> = {
  ruin: "O clădire s-a prăbușit",
  rebuilt: "Orașul se reconstruiește",
  built: "Clădire nouă în oraș!",
  drift: "Ai luat-o puțin pe alături",
  leave: "Ai ieșit la timp. +1 spre o clădire nouă",
  calm: "Mod calm activat. +1 spre o clădire nouă",
};

const event = (kind: CityEvent["kind"]): CityEvent => ({ kind, text: TEXTS[kind] });

/** What changed in the buildings between two views. */
export function viewEvents(before: CityView, after: CityView): CityEvent[] {
  const events: CityEvent[] = [];
  if (after.ruins > before.ruins) events.push(event("ruin"));
  if (after.ruins < before.ruins) events.push(event("rebuilt"));
  if (after.buildings_total > before.buildings_total) events.push(event("built"));
  return events;
}

/** What a session snapshot says for the first time: drifting, or a good decision. */
export function sessionEvents(
  s: SessionSummary,
  previous: SessionSummary | undefined,
  decisionCounted: boolean,
): CityEvent[] {
  const events: CityEvent[] = [];
  if (s.drifted && !previous?.drifted) events.push(event("drift"));
  if (decisionCounted && (s.response === "leave" || s.response === "calm")) events.push(event(s.response));
  return events;
}
