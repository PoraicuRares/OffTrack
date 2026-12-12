import { Clouds } from "./Clouds";
import { Colour } from "./Colour";
import { Lights } from "./Lights";
import { Sky } from "./Sky";
import { Stars } from "./Stars";
import type { Effect } from "./types";

/** Everything that reacts to SceneState. Add an effect component here to make it part of the city. */
export const EFFECTS: readonly Effect[] = [Sky, Lights, Colour, Clouds, Stars];
export type { Effect, EffectProps } from "./types";
