/** The three tool buildings, visible only while their tool is on (ARCHITECTURE §8). */
import * as THREE from "three";
import { boxGeo, coneGeo, cylGeo, geo, mat, part } from "./materials";
import { palette as p } from "./palette";

export function makePostOffice(): THREE.Group {
  const g = new THREE.Group();
  part(g, boxGeo(1.3, 0.8, 0.9), mat(p.yellow));
  part(g, boxGeo(1.45, 0.12, 1.05), mat(p.coral), 0, 0.8);
  part(g, boxGeo(0.36, 0.45, 0.04), mat(p.door), 0, 0, 0.46);
  part(g, boxGeo(0.5, 0.3, 0.06), mat(p.wall), 0, 0.92, 0.3);
  part(g, boxGeo(0.34, 0.03, 0.02), mat(p.blue), 0, 1.06, 0.34);
  return g;
}

const beamGeo = () =>
  geo("beam", () => new THREE.ConeGeometry(0.7, 4, 8, 1, true).rotateZ(Math.PI / 2).translate(2, 0, 0));
const beamMaterial = new THREE.MeshBasicMaterial({
  color: p.lampLight,
  transparent: true,
  opacity: 0.3,
  depthWrite: false,
});

/** Striped tower; the mesh named "beam" is what turns. */
export function makeLighthouse(): THREE.Group {
  const g = new THREE.Group();
  [p.coral, p.wall, p.coral, p.wall].forEach((color, i) => {
    part(g, cylGeo(0.36 - (i + 1) * 0.035, 0.36 - i * 0.035, 0.5, 8), mat(color), 0, i * 0.5);
  });
  part(g, cylGeo(0.17, 0.17, 0.25, 8), mat(p.lampLight, p.lampLight), 0, 2);
  part(g, coneGeo(0.3, 0.35, 8), mat(p.blue), 0, 2.25);
  const beam = new THREE.Mesh(beamGeo(), beamMaterial);
  beam.position.y = 2.12;
  beam.name = "beam";
  g.add(beam);
  return g;
}

/** Mast with a turning jib ("jib") and a hook that goes up and down ("hook"). */
export function makeCrane(): THREE.Group {
  const g = new THREE.Group();
  part(g, boxGeo(0.7, 0.1, 0.7), mat(p.stone));
  part(g, boxGeo(0.14, 2.3, 0.14), mat(p.yellow));
  const jib = new THREE.Group();
  jib.name = "jib";
  jib.position.y = 2.3;
  part(jib, boxGeo(1.9, 0.1, 0.1), mat(p.yellow), 0.6);
  part(jib, boxGeo(0.3, 0.22, 0.22), mat(p.rubbleDark), -0.35, -0.08);
  const hook = new THREE.Group();
  hook.name = "hook";
  hook.position.x = 1.35;
  part(hook, boxGeo(0.02, 0.7, 0.02), mat(p.door), 0, -0.7);
  part(hook, boxGeo(0.22, 0.14, 0.22), mat(p.wood), 0, -0.84);
  jib.add(hook);
  g.add(jib);
  return g;
}
