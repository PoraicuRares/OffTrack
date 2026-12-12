import type { CityView, WsMessage } from "@offtrack/engine";

export type CityEvent = Extract<WsMessage, { type: "event" }>["data"];

/** The toast worth showing when the city went from `prev` to `next` (null = nothing happened). */
export function eventFor(prev: CityView, next: CityView): CityEvent | null {
  if (next.buildings_total > prev.buildings_total) return { kind: "built", text: "Clădire nouă în oraș!" };
  if (next.ruins > prev.ruins) return { kind: "ruin", text: "O clădire s-a prăbușit" };
  if (next.ruins < prev.ruins) return { kind: "rebuilt", text: "Orașul se reconstruiește" };
  return null;
}
