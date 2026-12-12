import { useRef, type ReactElement } from "react";
import { useFrame } from "@react-three/fiber";
import type * as THREE from "three";
import { damp } from "../transitions/timing";
import { fogRange, nightSky, skyColor } from "./smog";
import type { EffectProps } from "./types";

/** Background and fog follow the smog, and darken at night. */
export function Sky({ scene }: EffectProps): ReactElement {
  const level = useRef(scene.smog);
  const dark = useRef(scene.night);
  const applied = useRef(-1);
  const background = useRef<THREE.Color>(null);
  const fog = useRef<THREE.Fog>(null);
  useFrame((_, dt) => {
    level.current = damp(level.current, scene.smog, Math.min(dt, 0.1), 1.5, 0.2);
    dark.current = damp(dark.current, scene.night, Math.min(dt, 0.1), 1.5, 0.005);
    const key = level.current + dark.current * 1000;
    if (key === applied.current || !background.current || !fog.current) return;
    applied.current = key;
    nightSky(skyColor(level.current, background.current), dark.current);
    fog.current.color.copy(background.current);
    [fog.current.near, fog.current.far] = fogRange(level.current);
  });
  return (
    <>
      <color ref={background} attach="background" args={[nightSky(skyColor(scene.smog), scene.night)]} />
      <fog ref={fog} attach="fog" args={[nightSky(skyColor(scene.smog), scene.night), ...fogRange(scene.smog)]} />
    </>
  );
}
