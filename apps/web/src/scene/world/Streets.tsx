import { useEffect, useMemo, type ReactElement } from "react";
import { PLAZA_RADIUS, STREET_WIDTH } from "../config";
import { CITY_MATERIALS } from "../core/material";
import { mergeGeometry } from "../core/merge";
import { Builder } from "../core/parts";
import { nature } from "../catalog/palette";
import type { Segment } from "../plan/streets";

/** Plaza and streets as one mesh: smooth strips with round joints and a slightly darker kerb. */
export function Streets({ segments }: { segments: readonly Segment[] }): ReactElement {
  const geometry = useMemo(() => {
    const b = new Builder();
    b.cyl(PLAZA_RADIUS + 0.08, PLAZA_RADIUS + 0.08, 0.03, nature.plazaTrim, {}, 36);
    b.cyl(PLAZA_RADIUS, PLAZA_RADIUS, 0.045, nature.plaza, {}, 36);
    const joints = new Map<string, { x: number; z: number }>();
    for (const { a, b: e } of segments) {
      const len = Math.hypot(e.x - a.x, e.z - a.z);
      const at = { x: (a.x + e.x) / 2, z: (a.z + e.z) / 2, ry: Math.atan2(e.x - a.x, e.z - a.z) };
      b.box(STREET_WIDTH + 0.08, 0.025, len, nature.roadEdge, at);
      b.box(STREET_WIDTH, 0.04, len, nature.road, at);
      joints.set(`${a.x.toFixed(2)},${a.z.toFixed(2)}`, a);
      joints.set(`${e.x.toFixed(2)},${e.z.toFixed(2)}`, e);
    }
    for (const j of joints.values()) {
      b.cyl(STREET_WIDTH / 2 + 0.04, STREET_WIDTH / 2 + 0.04, 0.025, nature.roadEdge, { x: j.x, z: j.z }, 10);
      b.cyl(STREET_WIDTH / 2, STREET_WIDTH / 2, 0.04, nature.road, { x: j.x, z: j.z }, 10);
    }
    return mergeGeometry(b.parts);
  }, [segments]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} material={CITY_MATERIALS} receiveShadow />;
}
