import type { SessionSummary } from "@busola/engine";

export interface SessionRepository {
  upsert(summary: SessionSummary): void;
  /** Sessions that started on the city day `dayKey`, oldest first. */
  listByDay(userId: string, dayKey: string): SessionSummary[];
}
