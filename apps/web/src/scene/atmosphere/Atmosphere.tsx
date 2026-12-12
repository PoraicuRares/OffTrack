import { useRef, type ReactElement } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { applySmog } from "../geometry/materials";
import type { Mood } from "../sceneState";
import { damp } from "../transitions/timing";
import { Clouds } from "./Clouds";
import { Lights } from "./Lights";
import { fogRange, skyColor } from "./smog";

type Props = { smog: number; mood: Mood; paza: boolean; reduced: boolean };

/** Sky, fog, clouds, colours and light. Everything eases towards the new values. */
export function Atmosphere({ smog, mood, paza, reduced }: Props): ReactElement {
  const level = useRef(smog);
  const applied = useRef(-1);
  const background = useRef<THREE.Color>(null);
  const fog = useRef<THREE.Fog>(null);
  useFrame((_, dt) => {
    level.current = damp(level.current, smog, Math.min(dt, 0.1), 1.5);
    if (level.current === applied.current || !background.current || !fog.current) return;
    applied.current = level.current;
    const sky = skyColor(level.current);
    background.current.copy(sky);
    fog.current.color.copy(sky);
    [fog.current.near, fog.current.far] = fogRange(level.current);
    applySmog(level.current);
  });
  return (
    <>
      <color ref={background} attach="background" args={[skyColor(0)]} />
      <fog ref={fog} attach="fog" args={[skyColor(0), ...fogRange(0)]} />
      <Lights mood={mood} />
      <Clouds level={level} paza={paza} reduced={reduced} />
    </>
  );
}
