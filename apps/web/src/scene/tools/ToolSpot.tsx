import { useRef, type ReactElement, type ReactNode } from "react";
import type * as THREE from "three";
import { hexToWorld } from "../layout/hex";
import type { ToolName } from "../sceneState";
import { useElapsed } from "../transitions/useElapsed";
import { toolHex } from "./spots";

export type ToolProps = { rings: number; reduced: boolean; onClick?: (name: ToolName) => void };

type Props = ToolProps & { name: ToolName; children: ReactNode };

/** Places a tool building, pops it in and reports clicks (a drag that pans the map is not a click). */
export function ToolSpot({ name, rings, onClick, children }: Props): ReactElement {
  const group = useRef<THREE.Group>(null);
  const hex = toolHex(rings, name);
  const { x, z } = hexToWorld(hex.q, hex.r);
  useElapsed((t) => group.current?.scale.setScalar(Math.min(1, t * 2.5)));
  return (
    <group
      ref={group}
      position={[x, 0.02, z]}
      scale={0.001}
      onClick={(e) => {
        e.stopPropagation();
        if (e.delta < 6) onClick?.(name);
      }}
    >
      {children}
    </group>
  );
}
