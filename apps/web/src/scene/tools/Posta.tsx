import { useMemo, useRef, type ReactElement } from "react";
import type * as THREE from "three";
import { boxGeo, mat } from "../geometry/materials";
import { palette } from "../geometry/palette";
import { makePostOffice } from "../geometry/tools";
import { hexToWorld } from "../layout/hex";
import { useElapsed } from "../transitions/useElapsed";
import { toolHex } from "./spots";
import { ToolSpot, type ToolProps } from "./ToolSpot";

const CARS = [palette.coral, palette.blue, palette.wallPink];
const APPROACH = 2.4;
const DOOR = 0.5;

/** Post office; cars drive in from the city side and disappear through its door. */
export function Posta(props: ToolProps): ReactElement {
  const building = useMemo(makePostOffice, []);
  const cars = useRef<THREE.Group>(null);
  const hex = toolHex(props.rings, "posta");
  const { x, z } = hexToWorld(hex.q, hex.r);
  const facing = Math.atan2(-x, -z); // door towards the city
  useElapsed((t) => {
    cars.current?.children.forEach((car, i) => {
      const p = (t * 0.35 + i / CARS.length) % 1;
      car.position.z = APPROACH - p * (APPROACH - DOOR);
      car.scale.setScalar(Math.min(1, (1 - p) * 5, p * 5));
    });
  });
  return (
    <ToolSpot name="posta" {...props}>
      <group rotation={[0, facing, 0]}>
        <primitive object={building} />
        <group ref={cars}>
          {CARS.map((color) => (
            <mesh key={color} geometry={boxGeo(0.17, 0.14, 0.32)} material={mat(color)} castShadow />
          ))}
        </group>
      </group>
    </ToolSpot>
  );
}
