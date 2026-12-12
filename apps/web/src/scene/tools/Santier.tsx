import { useMemo, type ReactElement } from "react";
import { makeCrane } from "../geometry/tools";
import { useElapsed } from "../transitions/useElapsed";
import { ToolSpot, type ToolProps } from "./ToolSpot";

/** A working crane: the jib swings and the load goes up and down. */
export function Santier(props: ToolProps): ReactElement {
  const building = useMemo(makeCrane, []);
  useElapsed((t) => {
    if (props.reduced) return;
    const jib = building.getObjectByName("jib");
    const hook = building.getObjectByName("hook");
    if (jib) jib.rotation.y = Math.sin(t * 0.6) * 1.2;
    if (hook) hook.position.y = -0.35 - Math.sin(t * 1.4) * 0.35;
  });
  return (
    <ToolSpot name="santier" {...props}>
      <primitive object={building} />
    </ToolSpot>
  );
}
