import { DECISIONS_PER_BUILDING, MAX_SLOTS, type CityView } from "@busola/engine";
import type { DemoProgress } from "../state/useCity";

/** Romanian texts of the HUD (ARCHITECTURE §8 Pages, §16 microcopy). Numbers always come with words. */
export const healthText = (view: CityView): string => `Sănătatea orașului ${view.health}`;

export const buildingsText = (view: CityView): string =>
  `${view.buildings_total - view.ruins}/${view.buildings_total} clădiri`;

export const nextBuildingText = (view: CityView): string =>
  view.buildings_total >= MAX_SLOTS
    ? "Orașul e complet"
    : `Clădirea următoare: ${view.decisions_progress}/${DECISIONS_PER_BUILDING} decizii`;

const PROFILE_NAMES: Record<string, string> = { doomscroll: "doomscroll", recovery: "recuperare" };

export const progressText = ({ day, days, profile }: DemoProgress): string =>
  `Ziua ${day} din ${days} · ${PROFILE_NAMES[profile] ?? profile}`;
