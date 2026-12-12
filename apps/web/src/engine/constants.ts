// FROZEN CONTRACT (ARCHITECTURE.md §5). Change only via the `lead` lane, see AGENTS.md §3.2.

export const START_BUILDINGS = 6;
export const MAX_SLOTS = 19; // center hex + 2 rings
export const MIN_PER_POINT_DAY = 2; // 2 aimless minutes = 1 point
export const MIN_PER_POINT_NIGHT = 1; // 23:00–05:00: 1 aimless minute = 1 point
export const LEAVE_BONUS = 5; // "Gata, ies" removes 5 points
export const POINTS_PER_RUIN = 10;
export const DECISIONS_PER_BUILDING = 3;
export const DAY_START_HOUR = 5; // rollover at 05:00 Europe/Bucharest
export const TZ = "Europe/Bucharest";
