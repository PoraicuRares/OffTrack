import type { ReactElement } from "react";
import type { SceneState } from "../sceneState";

/** What every effect gets. Effects ease towards the new values on their own. */
export type EffectProps = { scene: SceneState; radius: number; reduced: boolean };
export type Effect = (props: EffectProps) => ReactElement | null;
