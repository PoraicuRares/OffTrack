import * as THREE from "three";
import { palette } from "./palette";

const cache = new Map<string, THREE.MeshStandardMaterial>();

const FOLIAGE: ReadonlySet<string> = new Set([palette.leaf, palette.leafLight, palette.grass]);
const base = new THREE.Color();
const grey = new THREE.Color();
let smogLevel = 0;

/** Lamps go out between 60 and 80 smog. */
export const lampGlow = (smog: number) => Math.min(1, Math.max(0, (80 - smog) / 20));

/** Desaturates one shared material for the current smog; foliage loses the most colour. */
function tint(key: string, m: THREE.MeshStandardMaterial): void {
  const [color, emissive] = key.split("|") as [string, string];
  base.set(color);
  grey.setScalar(base.r * 0.3 + base.g * 0.59 + base.b * 0.11);
  m.color.copy(base).lerp(grey, (smogLevel / 100) * (FOLIAGE.has(color) ? 0.9 : 0.5));
  if (emissive) m.emissiveIntensity = 0.9 * lampGlow(smogLevel);
}

/** Applies a smog level 0..100 to every material, including those created later. */
export function applySmog(smog: number): void {
  smogLevel = smog;
  for (const [key, m] of cache) tint(key, m);
}

/** One flat-shaded material per colour, created once and shared (never per frame). */
export function mat(color: string, emissive?: string): THREE.MeshStandardMaterial {
  const k = `${color}|${emissive ?? ""}`;
  let m = cache.get(k);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.95, metalness: 0 });
    if (emissive) m.emissive = new THREE.Color(emissive);
    tint(k, m);
    cache.set(k, m);
  }
  return m;
}

const geoCache = new Map<string, THREE.BufferGeometry>();

/** Shared geometries, built once per shape. Everything sits on y = 0. */
export function geo<T extends THREE.BufferGeometry>(key: string, make: () => T): T {
  let g = geoCache.get(key);
  if (!g) {
    g = make();
    geoCache.set(key, g);
  }
  return g as T;
}

export const boxGeo = (w: number, h: number, d: number) =>
  geo(`box:${w}:${h}:${d}`, () => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0));

export const cylGeo = (rTop: number, rBot: number, h: number, seg = 7) =>
  geo(`cyl:${rTop}:${rBot}:${h}:${seg}`, () =>
    new THREE.CylinderGeometry(rTop, rBot, h, seg).translate(0, h / 2, 0),
  );

export const coneGeo = (r: number, h: number, seg = 7) =>
  geo(`cone:${r}:${h}:${seg}`, () => new THREE.ConeGeometry(r, h, seg).translate(0, h / 2, 0));

export const icoGeo = (r: number) => geo(`ico:${r}`, () => new THREE.IcosahedronGeometry(r, 0));

/** Triangular prism roof, ridge along z. */
export const prismGeo = (w: number, h: number, d: number) =>
  geo(`prism:${w}:${h}:${d}`, () => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0);
    s.lineTo(w / 2, 0);
    s.lineTo(0, h);
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
  });

/** Adds a shadow-casting mesh to a group. */
export function part(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  ry = 0,
): THREE.Mesh {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
