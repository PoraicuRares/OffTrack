import { City, CityConfig, CityViewFactory, DayBoundary, type SessionSummary, type SlotState } from "@offtrack/engine";
import { cityDayAt, cityDayStart } from "./cityDay";
import type { ReelsSession } from "../hooks/useReelsSessions";

/** A decision made on the phone ("Ai terminat?" / "Mod calm"); `at` is epoch ms. */
export type Decision = { at: number; kind: "leave" | "calm" };

/** A day under this much Reels time is a good day: the next morning the city is fully repaired. */
export const GOOD_DAY_SEC = 15 * 60;

/** Good decisions count at most once per this gap, so short visits cannot farm buildings. */
export const DECISION_GAP_MS = 30 * 60_000;

/** The decisions that count: the first one, then only those at least [DECISION_GAP_MS] after the last counted. */
export function countedDecisions(decisions: readonly Decision[]): Decision[] {
  const counted: Decision[] = [];
  const valid = decisions.filter((d) => Number.isFinite(d.at));
  const ordered = [...valid].sort((a, b) => a.at - b.at || (a.kind === b.kind ? 0 : a.kind === "leave" ? -1 : 1));
  for (const d of ordered) {
    const last = counted[counted.length - 1];
    if (!last || d.at - last.at >= DECISION_GAP_MS) counted.push(d);
  }
  return counted;
}

/** When the next good decision will count again (0 = now). */
export function nextDecisionAt(decisions: readonly Decision[]): number {
  const last = countedDecisions(decisions).pop();
  return last ? last.at + DECISION_GAP_MS : 0;
}

/** Visits shorter than this are a glance, not Reels time. */
export const MIN_SESSION_SEC = 10;

/** A forgotten, never-closed session must not count for days. */
export const MAX_SESSION_SEC = 4 * 3600;

const HOUR_MS = 3_600_000;

/** Seconds of [startMs, endMs) between 23:00 and 05:00 Bucharest time (exact across boundaries and DST). */
export function nightSeconds(startMs: number, endMs: number): number {
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) return 0;
  let nightMs = 0;
  for (let dStart = cityDayStart(startMs); dStart < endMs; ) {
    const dEnd = cityDayStart(dStart + 26 * HOUR_MS);
    const nStart = cityDayAt(dStart, 23, 0);
    nightMs += Math.max(0, Math.min(endMs, dEnd) - Math.max(startMs, nStart));
    dStart = dEnd;
  }
  return Math.round(nightMs / 1000);
}

const base = (userId: string, id: string, at: number): SessionSummary => ({
  session_id: id,
  user_id: userId,
  app: "instagram",
  started_at: at,
  updated_at: at,
  ended: true,
  entry_source: "launcher",
  intent: "none",
  on_purpose_sec: 0,
  aimless_sec: 0,
  night_aimless_sec: 0,
  drifted: false,
  response: null,
});

/**
 * One Reels visit as a session. Until the phone tells entry source and intent, all Reels time counts as
 * aimless. Too short a visit is null. `speed` > 1 is the demo mode: every second weighs that much more.
 */
export function reelsSummary(userId: string, session: ReelsSession, nowMs: number, speed = 1): SessionSummary | null {
  const end = session.end ?? nowMs;
  const seconds = Math.min((end - session.start) / 1000, MAX_SESSION_SEC);
  if (!Number.isFinite(seconds) || seconds < MIN_SESSION_SEC) return null;
  const stop = session.start + seconds * 1000;
  return {
    ...base(userId, `reels-${session.start}`, session.start),
    updated_at: stop,
    ended: session.end !== null,
    aimless_sec: seconds * speed,
    night_aimless_sec: nightSeconds(session.start, stop) * speed,
    drifted: true,
  };
}

/** A button pressed on the phone as a session with no aimless time and that response. */
export const decisionSummary = (userId: string, decision: Decision): SessionSummary => ({
  ...base(userId, `decision-${decision.at}-${decision.kind}`, decision.at),
  response: decision.kind,
});

const byTimeAndId = (a: SessionSummary, b: SessionSummary) =>
  a.started_at - b.started_at || a.session_id.localeCompare(b.session_id);

/**
 * The city as the engine rules make it from what happened, in order: points per session, the morning
 * halving at 05:00, good decisions building new houses. The same input always gives the same city.
 */
export function replay(userId: string, sessions: SessionSummary[], nowMs: number, config = new CityConfig()): City {
  const ordered = [...sessions].sort(byTimeAndId);
  const morning = mornings(ordered, config);
  const city = ordered.reduce((c, s) => morning(c, s.started_at).applySession(s), City.create(userId, config));
  return morning(city, nowMs);
}

/** Share of the city repaired at 05:00 after a good day (under [GOOD_DAY_SEC] of Reels, or a day with none)… */
export const REPAIR_AFTER_GOOD_DAY = 1 / 3;
/** …and after a heavier day. A city in ruins takes days to recover, not one night, however big it is. */
export const REPAIR_AFTER_BAD_DAY = 1 / 6;

/** Whole buildings repaired: a share of the city, at least one. 6 buildings → 2 / 1, 30 → 10 / 5. */
const repairs = (share: number, total: number) => Math.max(1, Math.round(share * total));

/**
 * The 05:00 repair: every morning a share of the city stands up again (a third after a good day, a sixth after a heavy one;
 * days with no data at all count as good). Repair takes whole buildings' worth of points off.
 */
function mornings(sessions: readonly SessionSummary[], config: CityConfig) {
  const days = new DayBoundary(config);
  const reelsSec = new Map<string, number>();
  for (const s of sessions) {
    const startKey = days.dayKey(s.started_at, config.tz);
    const totalMs = s.updated_at - s.started_at;
    if (totalMs <= 0 || days.dayKey(s.updated_at, config.tz) === startKey) {
      reelsSec.set(startKey, (reelsSec.get(startKey) ?? 0) + s.aimless_sec);
      continue;
    }
    // Session crosses 05:00: split aimless seconds proportionally across the city days it spans.
    for (let dStart = cityDayStart(s.started_at); dStart < s.updated_at; ) {
      const dEnd = cityDayStart(dStart + 26 * HOUR_MS);
      const overlap = Math.max(0, Math.min(s.updated_at, dEnd) - Math.max(s.started_at, dStart));
      if (overlap > 0) {
        const key = days.dayKey(Math.max(s.started_at, dStart), config.tz);
        reelsSec.set(key, (reelsSec.get(key) ?? 0) + s.aimless_sec * (overlap / totalMs));
      }
      dStart = dEnd;
    }
  }
  return (city: City, at: number): City => {
    const state = city.summary();
    const last = state.last_rollover_day;
    const next = city.rollover(at, config.tz); // only for its day bookkeeping; the points are ours
    if (!last || last >= days.dayKey(at, config.tz)) return next;
    const crossed = days.boundariesCrossed(last, at, config.tz);
    const total = state.buildings_total;
    const lastDay = repairs((reelsSec.get(last) ?? 0) < GOOD_DAY_SEC ? REPAIR_AFTER_GOOD_DAY : REPAIR_AFTER_BAD_DAY, total);
    const repaired = lastDay + (crossed - 1) * repairs(REPAIR_AFTER_GOOD_DAY, total);
    return next.withPoints(state.points - repaired * config.pointsPerRuin);
  };
}

/** What last happened to a building, for its story card. */
export type SlotStory =
  | { kind: "built"; at: number; by: "leave" | "calm" }
  | { kind: "fell"; at: number; reelsSec: number; night: boolean }
  | { kind: "rebuilt"; at: number; by: "morning" | "decision" };

type Change = { index: number; from: SlotState; to: SlotState };

/**
 * [replay], remembering for every slot the last time it was built, fell or was rebuilt and why.
 * A slot with no story is one of the first buildings of the city.
 */
export function cityHistory(
  userId: string,
  sessions: SessionSummary[],
  nowMs: number,
  config = new CityConfig(),
): { city: City; stories: Map<number, SlotStory> } {
  const views = new CityViewFactory(config);
  const stories = new Map<number, SlotStory>();
  let city = City.create(userId, config);
  const ordered = [...sessions].sort(byTimeAndId);
  const repair = mornings(ordered, config);
  let prevTotal = city.summary().buildings_total;
  let prevRuins = city.ruins;
  let states: SlotState[] = views.create(city).slots.map((s) => s.state);
  const step = (next: City, tell: (changes: Change[]) => void) => {
    const nextTotal = next.summary().buildings_total;
    const nextRuins = next.ruins;
    if (nextTotal === prevTotal && nextRuins === prevRuins) {
      city = next;
      return;
    }
    const after = views.create(next).slots.map((s) => s.state);
    tell(after.flatMap((to, index) => (states[index] === to ? [] : [{ index, from: states[index]!, to }])));
    [city, prevTotal, prevRuins, states] = [next, nextTotal, nextRuins, after];
  };
  const morning = (at: number) => (changes: Change[]) => {
    for (const c of changes) if (c.from === "ruin" && c.to === "intact") stories.set(c.index, { kind: "rebuilt", at, by: "morning" });
  };

  for (const s of ordered) {
    step(repair(city, s.started_at), morning(s.started_at));
    step(city.applySession(s), (changes) => {
      for (const c of changes) {
        if (c.from === "empty" && (s.response === "leave" || s.response === "calm")) {
          stories.set(c.index, { kind: "built", at: s.started_at, by: s.response });
        } else if (c.to === "ruin") {
          stories.set(c.index, { kind: "fell", at: s.updated_at, reelsSec: s.aimless_sec, night: s.night_aimless_sec > 0 });
        } else if (c.from === "ruin" && c.to === "intact") {
          stories.set(c.index, { kind: "rebuilt", at: s.started_at, by: "decision" });
        }
      }
    });
  }
  step(repair(city, nowMs), morning(nowMs));
  return { city, stories };
}

/** The slot the next building will take (where its scaffolding stands), or null when the city is full. */
export function nextBuildSlot(city: City, config = new CityConfig()): number | null {
  const state = city.toState();
  if (state.buildings_total >= config.maxSlots) return null;
  const views = new CityViewFactory(config);
  const now = views.create(city).slots;
  const grown = views.create(City.fromState({ ...state, buildings_total: state.buildings_total + 1 }, config)).slots;
  return grown.find((s, i) => s.state !== "empty" && now[i]!.state === "empty")?.index ?? null;
}
