import { useMemo, type ReactElement } from "react";
import * as THREE from "three";

const CLEAR = new THREE.Color("#bfe8f7");
const GREY = new THREE.Color("#9aa3a8");
const DARK = new THREE.Color("#4b4f55");

/** Sky and fog colour for a smog level 0..100: light blue → grey → dark grey. */
export function skyColor(smog: number): THREE.Color {
  const t = Math.min(100, Math.max(0, smog)) / 100;
  return t < 0.5 ? CLEAR.clone().lerp(GREY, t * 2) : GREY.clone().lerp(DARK, (t - 0.5) * 2);
}

/** Background + fog driven by smog. M2 adds clouds, desaturation, lamps off. */
export function Atmosphere({ smog }: { smog: number }): ReactElement {
  const color = useMemo(() => skyColor(smog), [smog]);
  const t = Math.min(100, Math.max(0, smog)) / 100;
  const k = (1 - t) ** 4; // fog starts gently and thickens fast; the island is ~32–48 units from the camera
  return (
    <>
      <color attach="background" args={[color]} />
      <fog attach="fog" args={[color, 5 + 295 * k, 55 + 245 * k]} />
    </>
  );
}
