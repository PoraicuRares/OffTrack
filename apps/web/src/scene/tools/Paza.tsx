import { useMemo, type ReactElement } from "react";
import { makeLighthouse } from "../geometry/tools";
import { useElapsed } from "../transitions/useElapsed";
import { ToolSpot, type ToolProps } from "./ToolSpot";

/** Lighthouse with a turning beam (the clouds react in `atmosphere/Clouds`). */
export function Paza(props: ToolProps): ReactElement {
  const building = useMemo(makeLighthouse, []);
  useElapsed((t) => {
    const beam = building.getObjectByName("beam");
    if (beam && !props.reduced) beam.rotation.y = t * 1.2;
  });
  return (
    <ToolSpot name="paza" {...props}>
      <primitive object={building} />
    </ToolSpot>
  );
}
