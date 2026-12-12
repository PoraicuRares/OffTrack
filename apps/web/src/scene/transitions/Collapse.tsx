import { useMemo, useRef, type ReactElement } from "react";
import * as THREE from "three";
import { geo, mat } from "../geometry/materials";
import { palette } from "../geometry/palette";
import { collapsePose } from "./timing";
import { useElapsed } from "./useElapsed";

const PUFFS = 7;
const puffGeo = () => geo("dust", () => new THREE.IcosahedronGeometry(0.28, 0));

type Props = { building: THREE.Object3D; reduced: boolean; onDone: () => void };

/** The building shakes and sinks while a dust puff swells and settles. */
export function Collapse({ building, reduced, onDone }: Props): ReactElement {
  const body = useRef<THREE.Group>(null);
  const dust = useRef<THREE.Group>(null);
  const angles = useMemo(() => Array.from({ length: PUFFS }, (_, i) => (i / PUFFS) * Math.PI * 2), []);
  useElapsed((t) => {
    const pose = collapsePose(t, reduced);
    body.current?.position.set(pose.shake, -pose.sink * 0.9, 0);
    body.current?.scale.set(1, 1 - pose.sink * 0.6, 1);
    dust.current?.children.forEach((puff, i) => {
      const a = angles[i]!;
      puff.position.set(Math.cos(a) * (0.4 + pose.sink * 0.6), 0.2, Math.sin(a) * (0.4 + pose.sink * 0.6));
      puff.scale.setScalar(pose.dust);
    });
    if (pose.done) onDone();
  });
  return (
    <group>
      <group ref={body}>
        <primitive object={building} />
      </group>
      <group ref={dust}>
        {angles.map((a) => (
          <mesh key={a} geometry={puffGeo()} material={mat(palette.sand)} scale={0} />
        ))}
      </group>
    </group>
  );
}
