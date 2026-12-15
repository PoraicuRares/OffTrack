import { useEffect, useMemo, useRef, useState, type ReactElement } from "react";
import { useFrame } from "@react-three/fiber";
import { WorldHtml } from "../core/WorldHtml";
import * as THREE from "three";
import type { CityView } from "@offtrack/engine";
import type { Segment } from "../plan/streets";
import { nextCorner, streetGraph, walkerCount } from "../plan/walkers";
import type { SceneState } from "../sceneState";

const SHIRTS = ["#d9534f", "#4a90d9", "#f0ad4e", "#5cb85c", "#9b59b6", "#e67e22", "#1abc9c", "#ecf0f1", "#34495e"];
const SKINS = ["#f2d0b1", "#e0ac83", "#c68863", "#8d5a3b"];
const HAIR = ["#2b1d14", "#6b4423", "#d8b45a", "#9a9a9a", "#a83a1c"];
const pick = <T,>(xs: readonly T[]) => xs[Math.floor(Math.random() * xs.length)]!;
const body = new THREE.CylinderGeometry(0.035, 0.05, 0.15, 7).translate(0, 0.075, 0);
const head = new THREE.SphereGeometry(0.038, 8, 6).translate(0, 0.19, 0);
const hair = new THREE.SphereGeometry(0.04, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.195, 0);
const SPEED = 0.35; // world units per second, a stroll
const BUBBLE_MS = 6500;
const MAX_TALKING = 2;

type Walker = { from: number; to: number; t: number; len: number; pause: number; speed: number };

export type TownsfolkProps = {
  view: CityView;
  segments: readonly Segment[];
  scene: SceneState;
  reduced: boolean;
  /** A line for a person to say, or null for nothing to say right now. */
  say?: () => string | null;
  /** Bumped to make someone talk now (Dev tab). */
  talkNow?: number;
};

/**
 * A few small people strolling the streets on random routes, with random clothes. Now and then one of them says
 * something (at most two at once). Their number follows the city: more buildings, more people; smog keeps them
 * home; at night only one or two are out, and only in a healthy city.
 */
export function Townsfolk({ view, segments, scene, reduced, say, talkNow }: TownsfolkProps): ReactElement | null {
  const graph = useMemo(() => streetGraph(segments), [segments]);
  const nightOut = scene.night > 0.5;
  const standing = view.slots.filter((s) => s.state === "intact").length;
  const smogBand = Math.round(scene.smog / 20);
  const count = useMemo(
    () => (graph.nodes.length < 2 ? 0 : walkerCount(view, smogBand * 20, nightOut ? 1 : 0, Math.random)),
    // re-count only when what decides it changes, not on every render
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [standing, smogBand, nightOut, view.health >= 60, graph],
  );
  const people = useMemo(
    () =>
      Array.from({ length: count }, () => {
        const from = Math.floor(Math.random() * graph.nodes.length);
        const walker: Walker = { from, to: nextCorner(graph.next, from, -1, Math.random), t: Math.random(), len: 1, pause: 0, speed: SPEED * (0.75 + Math.random() * 0.5) };
        const look = { shirt: pick(SHIRTS), skin: pick(SKINS), hair: pick(HAIR), size: 0.85 + Math.random() * 0.3 };
        return { walker, look };
      }),
    [count, graph],
  );
  const groups = useRef<(THREE.Group | null)[]>([]);
  const [bubbles, setBubbles] = useState<Map<number, string>>(new Map());
  const bubblesRef = useRef(bubbles);
  bubblesRef.current = bubbles;
  const bubbleTimers = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    setBubbles(new Map());
    const timers = bubbleTimers.current;
    return () => {
      timers.forEach((id) => clearTimeout(id));
      timers.clear();
    };
  }, [people]);

  const talk = useRef(() => {});
  talk.current = () => {
    if (!say || !people.length) return;
    const now = bubblesRef.current;
    if (now.size >= MAX_TALKING) return;
    // A second speaker only far from the first, so two bubbles never cover each other.
    const far = (i: number) =>
      [...now.keys()].every((j) => {
        const a = groups.current[i]?.position;
        const b = groups.current[j]?.position;
        return !a || !b || Math.hypot(a.x - b.x, a.z - b.z) > 2.2;
      });
    const free = people.map((_, i) => i).filter((i) => !now.has(i) && far(i));
    const line = free.length ? say() : null;
    if (!line) return;
    const who = pick(free);
    setBubbles((prev) => new Map(prev).set(who, line));
    const id = setTimeout(() => {
      bubbleTimers.current.delete(id);
      setBubbles((b) => {
        if (!b.has(who)) return b;
        const n = new Map(b);
        n.delete(who);
        return n;
      });
    }, BUBBLE_MS);
    bubbleTimers.current.add(id);
  };
  // Someone speaks 4 s after the city appears, then every 10–16 s; sometimes a second person answers.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let replyTimer: ReturnType<typeof setTimeout> | undefined;
    const loop = (ms: number) => {
      timer = setTimeout(() => {
        talk.current();
        if (Math.random() < 0.25) replyTimer = setTimeout(() => talk.current(), 1800);
        loop(10000 + Math.random() * 6000);
      }, ms);
    };
    loop(4000);
    return () => {
      clearTimeout(timer);
      if (replyTimer) clearTimeout(replyTimer);
    };
  }, []);
  useEffect(() => {
    if (talkNow) talk.current();
  }, [talkNow]);

  useFrame((_, dt) => {
    const step = Math.min(dt, 0.1);
    people.forEach(({ walker: w }, i) => {
      const g = groups.current[i];
      const a = graph.nodes[w.from];
      const b = graph.nodes[w.to];
      if (!g || !a || !b) return;
      w.len = Math.max(0.01, Math.hypot(b.x - a.x, b.z - a.z));
      if (w.pause > 0) w.pause -= step;
      else if (!reduced && !bubbles.has(i)) w.t += (w.speed * step) / w.len;
      if (w.t >= 1) {
        const next = nextCorner(graph.next, w.to, w.from, Math.random);
        w.from = w.to;
        w.to = next;
        w.t = 0;
        if (Math.random() < 0.3) w.pause = 1 + Math.random() * 3;
      }
      const x = a.x + (b.x - a.x) * w.t;
      const z = a.z + (b.z - a.z) * w.t;
      const moving = w.pause <= 0 && !bubbles.has(i);
      g.position.set(x, 0.04 + (moving ? Math.abs(Math.sin(w.t * w.len * 18)) * 0.012 : 0), z);
      g.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
    });
  });

  if (!people.length) return null;
  return (
    <>
      {people.map(({ look }, i) => (
        <group key={`${count}-${i}`} ref={(g) => { groups.current[i] = g; }} scale={look.size}>
          <mesh geometry={body} castShadow>
            <meshLambertMaterial color={look.shirt} />
          </mesh>
          <mesh geometry={head}>
            <meshLambertMaterial color={look.skin} />
          </mesh>
          <mesh geometry={hair}>
            <meshLambertMaterial color={look.hair} />
          </mesh>
          {bubbles.has(i) && (
            <WorldHtml position={[0, 0.34, 0]} center zIndex={20} style={{ pointerEvents: "none" }}>
              <div className="bubble">{bubbles.get(i)}</div>
            </WorldHtml>
          )}
        </group>
      ))}
    </>
  );
}
