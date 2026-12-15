import { DECISIONS_PER_BUILDING, MAX_SLOTS, MIN_PER_POINT_DAY, MIN_PER_POINT_NIGHT, POINTS_PER_RUIN, TZ, type CityView } from "@offtrack/engine";
import type { SlotStory } from "./cityFromReels";

/** Romanian texts of the screens (ARCHITECTURE §16 microcopy). Numbers always come with words. */

export const standing = (view: CityView): number => view.buildings_total - view.ruins;

export const buildingsText = (view: CityView): string => `${standing(view)}/${view.buildings_total} clădiri`;

/** "45 s", "12 min", "1 h 5 min". */
export function durationText(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  if (s < 60) return `${s} s`;
  const min = Math.round(s / 60);
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ""}`;
}

export function nextBuildingText(view: CityView): string {
  if (view.buildings_total >= MAX_SLOTS) return "Orașul e complet";
  const left = DECISIONS_PER_BUILDING - view.decisions_progress;
  return left === 1 ? "Încă o decizie bună și apare o clădire nouă" : `Încă ${left} decizii bune și apare o clădire nouă`;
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
  if (minutes === null) return "Toate clădirile sunt în ruine. Deciziile bune și diminețile le repară.";
  if (view.points === 0) return "Orașul e întreg. Fiecare minut pe Reels îl macină.";
  return `Următoarea clădire cade după încă ~${minutes} min de Reels`;
}

/** Share 0..1 of the way to the next ruin: the cracks the next building already has. */
export const ruinProgress = (view: CityView): number => (view.points % POINTS_PER_RUIN) / POINTS_PER_RUIN;

const NAMES: Record<string, string> = {
  landmark: "Piața centrală",
  chapel: "Capela",
  tower: "Turnul",
  hall: "Primăria",
  school: "Școala",
  bakery: "Brutăria",
  market: "Piața",
  tavern: "Hanul",
  workshop: "Atelierul",
  cottage: "Căsuța",
  townhouse: "Casa din centru",
  villa: "Vila",
  rowhouses: "Casele înșiruite",
  cabin: "Cabana",
  farmhouse: "Ferma",
  windmill: "Moara de vânt",
  barn: "Hambarul",
  granary: "Grânarul",
  greenhouse: "Sera",
};
export const buildingName = (kind: string): string => NAMES[kind] ?? "Clădirea";

const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
const clock = new Intl.DateTimeFormat("ro-RO", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
const date = new Intl.DateTimeFormat("ro-RO", { timeZone: TZ, day: "numeric", month: "short" });

/** "azi la 14:02", "ieri la 01:13", "pe 10 dec., la 09:00" (Bucharest calendar days). */
export function whenText(at: number, now: number): string {
  const day = dayKey.format(at);
  if (day === dayKey.format(now)) return `azi la ${clock.format(at)}`;
  if (day === dayKey.format(now - 86_400_000)) return `ieri la ${clock.format(at)}`;
  return `pe ${date.format(at)}, la ${clock.format(at)}`;
}

/** The story card line of a building. */
export function storyText(story: SlotStory | undefined, now: number): string {
  if (!story) return "Una dintre primele clădiri ale orașului. E aici de la început.";
  const when = whenText(story.at, now);
  switch (story.kind) {
    case "built":
      return story.by === "leave"
        ? `Construită ${when}, după ce ai ales „Gata, ies”.`
        : `Construită ${when}, după ce ai pornit Modul calm.`;
    case "fell":
      return `S-a prăbușit ${when}, după ${durationText(story.reelsSec)} de Reels${story.night ? ", noaptea" : ""}.`;
    case "rebuilt":
      return story.by === "morning"
        ? `Reparată ${when}, când orașul s-a refăcut peste noapte.`
        : `Reparată ${when}, după o decizie bună.`;
  }
}

const weekday = new Intl.DateTimeFormat("ro-RO", { timeZone: TZ, weekday: "short" });
/** "lun.", "mar." … for a city day starting at `dayStart` (05:00). */
export const weekdayText = (dayStart: number): string => weekday.format(dayStart + 12 * 3_600_000);

export const healthColor = (health: number): string => (health >= 80 ? "#1D9E75" : health >= 50 ? "#E09A2D" : "#D85A30");

/** Why a good decision would not count right now (one per 30 min), or null when it would. */
export function decisionWaitText(nextGoodAt: number, nowMs: number): string | null {
  const min = Math.ceil((nextGoodAt - nowMs) / 60_000);
  return min > 0 ? `Următoarea decizie bună contează peste ${min} min.` : null;
}
