import { DECISIONS_PER_BUILDING, MAX_SLOTS, MIN_PER_POINT_DAY, MIN_PER_POINT_NIGHT, POINTS_PER_RUIN, TZ, type CityView } from "@offtrack/engine";
import type { SlotStory } from "./cityFromReels";

/** English UI strings (ARCHITECTURE §16 microcopy style). Numbers always come with words. */

export const standing = (view: CityView): number => view.buildings_total - view.ruins;

export const buildingsText = (view: CityView): string => `${standing(view)}/${view.buildings_total} buildings`;

/** "45 s", "12 min", "1 h 5 min". */
export function durationText(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  if (s < 60) return `${s} s`;
  const min = Math.round(s / 60);
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ""}`;
}

export function nextBuildingText(view: CityView): string {
  if (view.buildings_total >= MAX_SLOTS) return "The city is complete";
  const left = DECISIONS_PER_BUILDING - view.decisions_progress;
  return left === 1 ? "1 more good decision for a new building" : `${left} more good decisions for a new building`;
}

/** Reels minutes until the next building falls (`speed` = demo mode, `night` = 2× rate), or null when none can fall. */
export function minutesToNextRuin(view: CityView, speed = 1, night = false): number | null {
  if (standing(view) <= 0) return null;
  const pointsLeft = POINTS_PER_RUIN - (view.points % POINTS_PER_RUIN);
  const minPerPoint = night ? MIN_PER_POINT_NIGHT : MIN_PER_POINT_DAY;
  return Math.max(1, Math.ceil((pointsLeft * minPerPoint) / speed));
}

export function dangerText(view: CityView, speed = 1, night = false): string {
  const minutes = minutesToNextRuin(view, speed, night);
  if (minutes === null) return "All buildings are in ruins. Good decisions and mornings rebuild them.";
  if (view.points === 0) return "The city is intact. Every minute on Reels wears it down.";
  return `Next building falls in ~${minutes} min of Reels`;
}

/** Share 0..1 of the way to the next ruin: the cracks the next building already has. */
export const ruinProgress = (view: CityView): number => (view.points % POINTS_PER_RUIN) / POINTS_PER_RUIN;

const NAMES: Record<string, string> = {
  landmark: "Central Plaza",
  chapel: "Chapel",
  tower: "Tower",
  hall: "Town Hall",
  school: "School",
  bakery: "Bakery",
  market: "Market",
  tavern: "Tavern",
  workshop: "Workshop",
  cottage: "Cottage",
  townhouse: "Townhouse",
  villa: "Villa",
  rowhouses: "Rowhouses",
  cabin: "Cabin",
  farmhouse: "Farmhouse",
  windmill: "Windmill",
  barn: "Barn",
  granary: "Granary",
  greenhouse: "Greenhouse",
};
export const buildingName = (kind: string): string => NAMES[kind] ?? "Building";

const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
const clock = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const date = new Intl.DateTimeFormat("en-US", { timeZone: TZ, day: "numeric", month: "short" });

/** "today at 14:02", "yesterday at 01:13", "on Dec 10 at 09:00" (Bucharest calendar days). */
export function whenText(at: number, now: number): string {
  const day = dayKey.format(at);
  if (day === dayKey.format(now)) return `today at ${clock.format(at)}`;
  if (day === dayKey.format(now - 86_400_000)) return `yesterday at ${clock.format(at)}`;
  return `on ${date.format(at)} at ${clock.format(at)}`;
}

/** The story card line of a building. */
export function storyText(story: SlotStory | undefined, now: number): string {
  if (!story) return "One of the city's first buildings. It has been here from the start.";
  const when = whenText(story.at, now);
  switch (story.kind) {
    case "built":
      return story.by === "leave"
        ? `Built ${when}, after choosing “Done, I'm out”.`
        : `Built ${when}, after starting Calm mode.`;
    case "fell":
      return `Collapsed ${when}, after ${durationText(story.reelsSec)} of Reels${story.night ? " at night" : ""}.`;
    case "rebuilt":
      return story.by === "morning"
        ? `Repaired ${when}, when the city recovered overnight.`
        : `Repaired ${when}, after a good decision.`;
  }
}

const weekday = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short" });
/** "Mon", "Tue" … for a city day starting at `dayStart` (05:00). */
export const weekdayText = (dayStart: number): string => weekday.format(dayStart + 12 * 3_600_000);

export const healthColor = (health: number): string => (health >= 80 ? "#1D9E75" : health >= 50 ? "#E09A2D" : "#D85A30");

/** Why a good decision would not count right now (one per 30 min), or null when it would. */
export function decisionWaitText(nextGoodAt: number, nowMs: number): string | null {
  const min = Math.ceil((nextGoodAt - nowMs) / 60_000);
  return min > 0 ? `Next good decision counts in ${min} min.` : null;
}
