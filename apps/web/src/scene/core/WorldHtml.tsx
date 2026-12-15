import { useLayoutEffect, useRef, type CSSProperties, type ReactElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

const proj = new THREE.Vector3();

/** Projects a DOM element over a 3D point without React 19 root-unmount or removeChild races. */
export function WorldHtml({
  position = [0, 0, 0],
  center = false,
  zIndex = 15,
  style,
  children,
}: {
  position?: [number, number, number];
  center?: boolean;
  zIndex?: number;
  style?: CSSProperties;
  children: ReactNode;
}): ReactElement {
  const { camera, gl, size } = useThree();
  const group = useRef<THREE.Group>(null);
  const mounted = useRef<{ el: HTMLDivElement; root: Root } | null>(null);
  const content = (
    <div style={{ transform: center ? "translate3d(-50%, -50%, 0)" : undefined, ...style }}>{children}</div>
  );
  const contentRef = useRef(content);
  contentRef.current = content;

  useLayoutEffect(() => {
    const parent = gl.domElement.parentElement;
    if (!parent) return;
    const el = document.createElement("div");
    el.style.position = "absolute";
    el.style.top = "0";
    el.style.left = "0";
    el.style.zIndex = String(zIndex);
    el.style.pointerEvents = style?.pointerEvents ?? "auto";
    parent.appendChild(el);
    const root = createRoot(el);
    mounted.current = { el, root };
    root.render(contentRef.current);
    return () => {
      mounted.current = null;
      el.remove();
      queueMicrotask(() => root.unmount());
    };
  }, [gl.domElement.parentElement, zIndex, style?.pointerEvents]);

  useLayoutEffect(() => {
    mounted.current?.root.render(content);
  });

  useFrame(() => {
    const g = group.current;
    const m = mounted.current;
    if (!g || !m) return;
    g.updateWorldMatrix(true, false);
    proj.setFromMatrixPosition(g.matrixWorld).project(camera);
    const visible = proj.z >= -1 && proj.z <= 1;
    m.el.style.display = visible ? "block" : "none";
    if (visible) {
      const x = (proj.x * 0.5 + 0.5) * size.width;
      const y = (-proj.y * 0.5 + 0.5) * size.height;
      m.el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    }
  });

  return <group ref={group} position={position} />;
}
