import { useRef, type ReactElement } from "react";
import { useFrame } from "@react-three/fiber";
import type * as THREE from "three";
import { damp } from "../transitions/timing";
import { fogRange, skyColor } from "./smog";
import type { EffectProps } from "./types";

/** Background and fog follow the smog. */
export function Sky({ scene }: EffectProps): ReactElement {
  const level = useRef(scene.smog);
  const applied = useRef(-1);
  const background = useRef<THREE.Color>(null);
  const fog = useRef<THREE.Fog>(null);
  useFrame((_, dt) => {
    level.current = damp(level.current, scene.smog, Math.min(dt, 0.1), 1.5, 0.2);
    if (level.current === applied.current || !background.current || !fog.current) return;
    applied.current = level.current;
    skyColor(level.current, background.current);
    fog.current.color.copy(background.current);
    [fog.current.near, fog.current.far] = fogRange(level.current);
  });
  return (
    <>
      <color ref={background} attach="background" args={[skyColor(scene.smog)]} />
      <fog ref={fog} attach="fog" args={[skyColor(scene.smog), ...fogRange(scene.smog)]} />
    </>
  );
}
