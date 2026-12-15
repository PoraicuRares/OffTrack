import { CityConfig, CityViewFactory, type CityView } from "@offtrack/engine";
import type { ReelsSession } from "../hooks/useReelsSessions";
import { todayStats, type TodayStats } from "./cityDay";
import { cityHistory, countedDecisions, decisionSummary, nextBuildSlot, nextDecisionAt, reelsSummary, type Decision, type SlotStory } from "./cityFromReels";

const config = new CityConfig();
const views = new CityViewFactory(config);

/** Everything the screens show, computed from what happened. Pure: the same input gives the same model. */
export type OffTrackModel = {
  view: CityView;
  stories: Map<number, SlotStory>;
  /** Where the next building's scaffolding stands, or null when the city is full. */
  nextSlot: number | null;
  today: TodayStats;
  /** When a good decision counts again (0 = now): one per 30 min. */
  nextGoodAt: number;
};

/**
 * The city follows the engine rules over every visit and decision (see `replay`); `speedAt(start)` > 1 is the
 * demo mode, which makes a visit cost more points. The "Azi" numbers always use the real time. `testDecisions`
 * (Dev tab) all count, without the 30-minute gap, so a new building takes three taps when testing.
 */
export function offTrackModel(
  userId: string,
  sessions: ReelsSession[],
  decisions: Decision[],
  nowMs: number,
  speedAt: (start: number) => number = () => 1,
  testDecisions: Decision[] = [],
): OffTrackModel {
  const cleanTest = testDecisions.filter((d) => Number.isFinite(d.at));
  const summaries = [
    ...sessions.flatMap((s) => reelsSummary(userId, s, nowMs, speedAt(s.start)) ?? []),
    ...[...countedDecisions(decisions), ...cleanTest].map((d) => decisionSummary(userId, d)),
  ];
  const { city, stories } = cityHistory(userId, summaries, nowMs, config);
  return { view: views.create(city), stories, nextSlot: nextBuildSlot(city, config), today: todayStats(sessions, [...decisions, ...cleanTest], nowMs), nextGoodAt: nextDecisionAt(decisions) };
}
