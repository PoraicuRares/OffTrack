// FROZEN CONTRACT (ARCHITECTURE.md §5). Change only via the `lead` lane, see AGENTS.md §3.2.

export const START_BUILDINGS = 6;
export const MAX_SLOTS = 61; // center hex + 4 rings; the city grows ring by ring
export const MIN_PER_POINT_DAY = 2; // 2 aimless minutes = 1 point
export const MIN_PER_POINT_NIGHT = 1; // 23:00–05:00: 1 aimless minute = 1 point
export const LEAVE_BONUS = 5; // "Gata, ies" removes 5 points
export const POINTS_PER_RUIN = 15; // 30 aimless minutes by day (15 at night) bring one building down
export const DECISIONS_PER_BUILDING = 3;
export const DAY_START_HOUR = 5; // rollover at 05:00 Europe/Bucharest
export const TZ = "Europe/Bucharest";
export const MAX_DAMAGE = 15; // damage stages per building: 0 = untouched .. 15 = flattened
export const RUIN_DAMAGE = 10; // a ruin sits at RUIN_DAMAGE..MAX_DAMAGE; standing buildings crack 0..RUIN_DAMAGE-1
export const MAX_LEVEL = 3; // buildings develop 0..MAX_LEVEL as the city grows around them
export const LEVEL_EVERY = 4; // +1 level for every 4 buildings built after this one
