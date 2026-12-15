import type { CityView, WsMessage } from "@offtrack/engine";

export type CityEvent = Extract<WsMessage, { type: "event" }>["data"];

/** The toast worth showing when the city went from `prev` to `next` (null = nothing happened). */
export function eventFor(prev: CityView, next: CityView): CityEvent | null {
  if (next.buildings_total > prev.buildings_total) return { kind: "built", text: "New building in the city!" };
  if (next.ruins > prev.ruins) return { kind: "ruin", text: "A building collapsed" };
  if (next.ruins < prev.ruins) return { kind: "rebuilt", text: "The city is rebuilding" };
  return null;
}
