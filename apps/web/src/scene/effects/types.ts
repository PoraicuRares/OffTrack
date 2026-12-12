import type { ReactElement } from "react";
import type { SceneState } from "../sceneState";

/** What every effect gets. Effects ease towards the new values on their own. */
/** `radius` is our island; `world` reaches past friends' islands (= radius without friends). */
export type EffectProps = { scene: SceneState; radius: number; world: number; reduced: boolean };
export type Effect = (props: EffectProps) => ReactElement | null;
