import { useRef } from "react";
import { useFrame } from "@react-three/fiber";

/** Calls `frame` with the seconds since mount. Long frames are capped, so animations never jump. */
export function useElapsed(frame: (t: number, dt: number) => void): void {
  const t = useRef(0);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    t.current += dt;
    frame(t.current, dt);
  });
}
