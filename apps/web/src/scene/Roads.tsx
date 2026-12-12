import { useMemo, type ReactElement } from "react";
import { cylGeo, boxGeo, mat } from "./geometry/materials";
import { palette } from "./geometry/palette";
import { hexToWorld } from "./layout/hex";
import type { RoadEdge } from "./layout/roads";

const WIDTH = 0.45;

/** Smooth strips between slot centres (flat boxes + round joints); never hexagons. */
export function Roads({ edges }: { edges: RoadEdge[] }): ReactElement {
  const items = useMemo(() => {
    const joints = new Map<string, { x: number; z: number }>();
    const strips = edges.map(([a, b]) => {
      const pa = hexToWorld(a.q, a.r);
      const pb = hexToWorld(b.q, b.r);
      joints.set(`${a.q},${a.r}`, pa);
      joints.set(`${b.q},${b.r}`, pb);
      return {
        x: (pa.x + pb.x) / 2,
        z: (pa.z + pb.z) / 2,
        len: Math.hypot(pb.x - pa.x, pb.z - pa.z),
        ry: Math.atan2(pa.x - pb.x, pa.z - pb.z),
      };
    });
    return { strips, joints: [...joints.values()] };
  }, [edges]);
  const road = mat(palette.road);
  return (
    <group position={[0, 0.02, 0]}>
      {items.strips.map((s, i) => (
        <mesh
          key={i}
          geometry={boxGeo(WIDTH, 0.04, s.len)}
          material={road}
          position={[s.x, 0, s.z]}
          rotation={[0, s.ry, 0]}
          receiveShadow
        />
      ))}
      {items.joints.map((j, i) => (
        <mesh
          key={i}
          geometry={cylGeo(WIDTH / 2, WIDTH / 2, 0.04, 12)}
          material={road}
          position={[j.x, 0, j.z]}
          receiveShadow
        />
      ))}
    </group>
  );
}
