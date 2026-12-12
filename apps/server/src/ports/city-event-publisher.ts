import type { CityView, WsMessage } from "@busola/engine";

export type CityEvent = Extract<WsMessage, { type: "event" }>["data"];
export type DemoProgress = Extract<WsMessage, { type: "demo_progress" }>["data"];

export interface CityEventPublisher {
  publishCity(view: CityView): void;
  publishEvent(userId: string, event: CityEvent): void;
  publishProgress(userId: string, progress: DemoProgress): void;
}
