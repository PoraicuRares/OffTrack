import { useMemo, useRef, type ReactElement } from "react";
import type * as THREE from "three";
import { makeScaffolding } from "../geometry/buildings";
import { GROW_SEC, SCAFFOLD_SEC, growScale } from "./timing";
import { useElapsed } from "./useElapsed";

type Props = { building: THREE.Object3D; reduced: boolean; onDone: () => void };

/** Scaffolding first, then the building grows out of it. */
export function ScaffoldThenGrow({ building, reduced, onDone }: Props): ReactElement {
  const body = useRef<THREE.Group>(null);
  const scaffolding = useMemo(makeScaffolding, []);
  useElapsed((t) => {
    const scale = growScale(t, reduced);
    if (body.current) {
      body.current.visible = scale > 0;
      body.current.scale.setScalar(Math.max(scale, 0.001));
    }
    if (t >= SCAFFOLD_SEC + GROW_SEC) onDone();
  });
  return (
    <group>
      <primitive object={scaffolding} />
      <group ref={body} visible={false}>
        <primitive object={building} />
      </group>
    </group>
  );
}
