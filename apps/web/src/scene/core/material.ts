import * as THREE from "three";

/**
 * Two shared materials draw the whole city (vertex colours, flat shading): one lit, one glowing.
 * Effects change their uniforms once per frame instead of touching every object.
 */
export const cityUniforms = {
  uSaturation: { value: 1 }, // < 1 greys the city (smog), > 1 makes it more colourful (beauty)
  uBrightness: { value: 1 },
};

export const cityMaterial = new THREE.MeshStandardMaterial({
  vertexColors: true,
  flatShading: true,
  roughness: 0.92,
  metalness: 0,
});
cityMaterial.onBeforeCompile = (shader) => {
  shader.uniforms.uSaturation = cityUniforms.uSaturation;
  shader.uniforms.uBrightness = cityUniforms.uBrightness;
  shader.fragmentShader = shader.fragmentShader
    .replace("void main() {", "uniform float uSaturation;\nuniform float uBrightness;\nvoid main() {")
    .replace(
      "#include <color_fragment>",
      `#include <color_fragment>
      float luma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
      diffuseColor.rgb = clamp(mix(vec3(luma), diffuseColor.rgb, uSaturation) * uBrightness, 0.0, 1.0);`,
    );
};

/** Lamps and lit windows: unlit, dimmed by `color` when the smog thickens. */
export const glowMaterial = new THREE.MeshBasicMaterial({ vertexColors: true });

/** Material slots for merged geometry groups: 0 = lit, 1 = glow. */
export const CITY_MATERIALS: THREE.Material[] = [cityMaterial, glowMaterial];
