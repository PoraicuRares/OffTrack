// FROZEN CONTRACT (ARCHITECTURE.md §4). Change only via the `lead` lane, see AGENTS.md §3.2.

export type AppId = "instagram"; // MVP: Instagram only
export type EntrySource = "notification" | "link" | "launcher";
export type Intent = "message" | "link" | "none";
export type Response = "leave" | "snooze10" | "calm" | null;

/** Sent by the phone. Upserted by session_id: the phone re-sends the running totals
 *  every 30 s while the session is drifted, and once more at the end. */
export interface SessionSummary {
  session_id: string; // uuid generated on the phone
  user_id: string;
  app: AppId;
  started_at: number; // unix ms
  updated_at: number; // unix ms
  ended: boolean;
  entry_source: EntrySource;
  intent: Intent;
  on_purpose_sec: number;
  aimless_sec: number; // total aimless seconds (day + night)
  night_aimless_sec: number; // part of aimless_sec that happened 23:00–05:00 local
  drifted: boolean;
  response: Response; // button pressed on "Ai terminat?" (null if none / not shown)
}

export interface CityState {
  user_id: string;
  points: number; // 0 .. buildings_total * POINTS_PER_RUIN
  buildings_total: number; // START_BUILDINGS .. MAX_SLOTS, never decreases
  decisions_progress: number; // 0 .. DECISIONS_PER_BUILDING - 1
  last_rollover_day: string; // "YYYY-MM-DD" (Europe/Bucharest, day starts at 05:00)
  applied: Record<string, { points: number; decision_counted: boolean }>; // per session_id, for idempotent upserts
}

export type SlotState = "empty" | "intact" | "ruin";

export interface SlotView {
  index: number; // 0 .. MAX_SLOTS - 1
  q: number;
  r: number; // axial hex coordinates
  state: SlotState;
  seed: number; // stable per user + slot: the web picks building type, skin and ruin look from it
  level: number; // 0 .. MAX_LEVEL: older buildings develop as more are built after them
  damage: number; // 0 .. MAX_DAMAGE: the next building to fall cracks first; ruins sit at RUIN_DAMAGE..MAX_DAMAGE
}

/** What the web renders. Derived from CityState, never stored. */
export interface CityView {
  user_id: string;
  points: number;
  buildings_total: number;
  ruins: number;
  decisions_progress: number; // show as "Clădirea următoare: {n}/3 decizii"
  health: number; // 0..100 = round(100 * (1 - ruins / buildings_total))
  slots: SlotView[];
}

export type WsMessage =
  | { type: "city"; data: CityView }
  | { type: "event"; data: { kind: "ruin" | "rebuilt" | "built" | "drift" | "leave" | "calm"; text: string } }
  | { type: "demo_progress"; data: { day: number; days: number; profile: string } };
