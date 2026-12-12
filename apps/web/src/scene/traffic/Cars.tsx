import { useEffect, useMemo, useRef, type ReactElement } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { boxGeo, geo, mat } from "../geometry/materials";
import { palette } from "../geometry/palette";
import type { RoadEdge } from "../layout/roads";
import { damp } from "../transitions/timing";
import { MAX_CARS, carCount, carSpacing, carSpeed, loopPath, pointAt, type Path } from "./path";

const COLORS = [palette.coral, palette.blue, palette.yellow, palette.wallPink, palette.stone];
const LANE = 0.12;
const cabinGeo = () =>
  geo("car-cabin", () => new THREE.BoxGeometry(0.14, 0.08, 0.15).translate(0, 0.14, -0.02));

type Meshes = (THREE.InstancedMesh | null)[];

/** Writes the matrices of `count` cars into both meshes. */
function place(meshes: Meshes, path: Path, count: number, travelled: number, traffic: number): void {
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const p = pointAt(path, travelled + carSpacing(i, count, path.length, traffic));
    dummy.position.set(p.x - p.dz * LANE, 0.06, p.z + p.dx * LANE);
    dummy.rotation.y = Math.atan2(p.dx, p.dz);
    dummy.updateMatrix();
    for (const mesh of meshes) mesh?.setMatrixAt(i, dummy.matrix);
  }
  for (const mesh of meshes) {
    if (!mesh) continue;
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
  }
}

type Props = { edges: RoadEdge[]; traffic: number; posta: boolean };

/** Instanced cars looping on the roads; an open post office takes most of them off the street. */
export function Cars({ edges, traffic, posta }: Props): ReactElement {
  const bodies = useRef<THREE.InstancedMesh>(null);
  const cabins = useRef<THREE.InstancedMesh>(null);
  const travelled = useRef(0);
  const shown = useRef(traffic);
  const path = useMemo(() => loopPath(edges), [edges]);
  useEffect(() => {
    const color = new THREE.Color();
    for (let i = 0; i < MAX_CARS; i++) bodies.current?.setColorAt(i, color.set(COLORS[i % COLORS.length]!));
    if (bodies.current?.instanceColor) bodies.current.instanceColor.needsUpdate = true;
  }, []);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    shown.current = damp(shown.current, posta ? traffic * 0.4 : traffic, dt, 1);
    travelled.current += dt * carSpeed(shown.current);
    const count = path.length ? carCount(shown.current) : 0;
    place([bodies.current, cabins.current], path, count, travelled.current, shown.current);
  });
  return (
    <>
      <instancedMesh
        ref={bodies}
        args={[boxGeo(0.17, 0.1, 0.32), mat("#fefefe"), MAX_CARS]}
        castShadow
        frustumCulled={false}
      />
      <instancedMesh ref={cabins} args={[cabinGeo(), mat(palette.window), MAX_CARS]} frustumCulled={false} />
    </>
  );
}
