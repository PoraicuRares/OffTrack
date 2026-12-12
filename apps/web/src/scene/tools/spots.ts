import { hexRing, hexToWorld, type Axial } from "../layout/hex";
import type { ToolName } from "../sceneState";

/** Direction of each tool seen from the centre (radians in the x/z plane; the camera looks from π/4). */
const ANGLES: Record<ToolName, number> = { posta: 1.75, santier: -0.2, paza: 3.3 };

const distance = (h: Axial, angle: number) => {
  const { x, z } = hexToWorld(h.q, h.r);
  const diff = Math.atan2(z, x) - angle;
  return Math.abs(Math.atan2(Math.sin(diff), Math.cos(diff)));
};

/** The decor-ring hex a tool stands on. */
export function toolHex(rings: number, name: ToolName): Axial {
  return hexRing(rings + 1).reduce((best, h) =>
    distance(h, ANGLES[name]) < distance(best, ANGLES[name]) ? h : best,
  );
}
