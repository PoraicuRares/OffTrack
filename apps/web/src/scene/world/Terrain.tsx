import { useEffect, useMemo, useRef, type ReactElement } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { WATER_LEVEL } from "../config";
import { CITY_MATERIALS } from "../core/material";
import { colour } from "../core/parts";
import { hashSeed, mulberry32 } from "../core/random";
import { nature } from "../catalog/palette";
import { groundY, sandAt } from "../plan/island";
import { damp } from "../transitions/timing";

const RINGS = 30;
const SEGMENTS = 120;

/** Soft patches of different greens, fixed per city. */
function grassNoise(seed: string): (x: number, z: number) => number {
  const rnd = mulberry32(hashSeed(seed, "grass"));
  const p = Array.from({ length: 6 }, () => rnd() * 6.28);
  return (x, z) =>
    0.5 +
    0.25 * Math.sin(x * 5.1 + p[0]!) * Math.sin(z * 4.3 + p[1]!) +
    0.15 * Math.sin(x * 11.7 + z * 3.1 + p[2]!) +
    0.1 * Math.sin(z * 13.3 - x * 5.9 + p[3]!);
}

/** Island in units of its own radius (scaled in x/z by the component): grass, beach, then a soil skirt. */
function islandGeometry(shape: (a: number) => number, seed: string): THREE.BufferGeometry {
  const noise = grassNoise(seed);
  const grass = nature.grass.map((c) => colour(c));
  const pos: number[] = [];
  const col: number[] = [];
  const index: number[] = [];
  const c = new THREE.Color();
  const vertex = (u: number, a: number, y: number, rgb: THREE.Color) => {
    const r = u * shape(a);
    pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
    col.push(rgb.r, rgb.g, rgb.b);
  };
  for (let k = 0; k <= RINGS + 1; k++) {
    const u = Math.min(1, k / RINGS);
    for (let s = 0; s < SEGMENTS; s++) {
      const a = (s / SEGMENTS) * Math.PI * 2;
      const n = noise(Math.cos(a) * u, Math.sin(a) * u);
      c.copy(grass[Math.min(3, Math.floor(n * 4))]!).lerp(colour(nature.meadow), Math.max(0, n - 0.8) * 1.5);
      c.lerp(colour(nature.sand), sandAt(u));
      if (k === RINGS + 1) vertex(1, a, -1.2, colour(nature.wetSand));
      else vertex(Math.max(u, 0.0001), a, groundY(u), c.clone());
    }
  }
  for (let k = 0; k <= RINGS; k++) {
    for (let s = 0; s < SEGMENTS; s++) {
      const a = k * SEGMENTS + s;
      const b = k * SEGMENTS + ((s + 1) % SEGMENTS);
      const [c2, d] = [a + SEGMENTS, b + SEGMENTS];
      index.push(a, b, c2, b, d, c2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Turquoise lagoon: light near the shore, deep further out (same units as the island). */
function waterGeometry(shape: (a: number) => number, reach: number): THREE.BufferGeometry {
  const steps = [...[0.8, 1.0, 1.06, 1.15, 1.35, 1.8, 3].filter((u) => u < reach), reach];
  const shallow = colour(nature.waterShallow);
  const deep = colour(nature.waterDeep);
  const pos: number[] = [];
  const col: number[] = [];
  const index: number[] = [];
  const seg = 72;
  steps.forEach((u) => {
    const c = shallow.clone().lerp(deep, Math.min(1, Math.max(0, (u - 1.0) / 0.6)));
    for (let s = 0; s < seg; s++) {
      const a = (s / seg) * Math.PI * 2;
      const r = u * (u < 2 ? shape(a) : 1);
      pos.push(Math.cos(a) * r, 0, Math.sin(a) * r);
      col.push(c.r, c.g, c.b);
    }
  });
  for (let k = 0; k < steps.length - 1; k++) {
    for (let s = 0; s < seg; s++) {
      const a = k * seg + s;
      const b = k * seg + ((s + 1) % seg);
      index.push(a, b, a + seg, b, b + seg, a + seg);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/**
 * The island and its lagoon; both grow smoothly when a new ring of the city opens. `reach` is how far the sea
 * goes (in island radii): a friend's island only brings its lagoon, the open sea is ours
 * (and reaches far enough for every friend).
 */
export function Terrain({ radius, shape, seed, reach = 7, lift = 0 }: { radius: number; shape: (a: number) => number; seed: string; reach?: number; lift?: number }): ReactElement {
  const group = useRef<THREE.Group>(null);
  const size = useRef(radius);
  const island = useMemo(() => islandGeometry(shape, seed), [shape, seed]);
  const water = useMemo(() => waterGeometry(shape, reach), [shape, reach]);
  useEffect(() => () => island.dispose(), [island]);
  useEffect(() => () => water.dispose(), [water]);
  useFrame((_, dt) => {
    size.current = damp(size.current, radius, Math.min(dt, 0.1), 2, 0.001);
    group.current?.scale.set(size.current, 1, size.current);
  });
  return (
    <group ref={group} scale={[radius, 1, radius]}>
      <mesh geometry={island} material={CITY_MATERIALS[0]} receiveShadow />
      <mesh geometry={water} material={CITY_MATERIALS[0]} position={[0, WATER_LEVEL + lift, 0]} receiveShadow />
    </group>
  );
}
