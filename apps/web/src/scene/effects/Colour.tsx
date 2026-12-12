import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { cityUniforms, glowMaterial } from "../core/material";
import { damp } from "../transitions/timing";
import { brightness, lampGlow, saturation } from "./smog";
import type { EffectProps } from "./types";

/** Smog greys the whole city and turns the lamps off; beauty makes colours livelier. */
export function Colour({ scene }: EffectProps): null {
  const smog = useRef(scene.smog);
  const beauty = useRef(scene.beauty);
  useFrame((_, dt) => {
    const k = Math.min(dt, 0.1);
    smog.current = damp(smog.current, scene.smog, k, 1.5, 0.2);
    beauty.current = damp(beauty.current, scene.beauty, k, 1.5, 0.2);
    cityUniforms.uSaturation.value = saturation(smog.current, beauty.current);
    cityUniforms.uBrightness.value = brightness(smog.current);
    glowMaterial.color.setScalar(0.35 + 0.65 * lampGlow(smog.current));
  });
  return null;
}
