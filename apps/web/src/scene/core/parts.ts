import * as THREE from "three";

/** What a part is, so ruin styles know what to break first. */
export type PartTag = "base" | "body" | "roof" | "detail";

/** One coloured shape of a building or prop, placed in the object's own space. */
export interface Part {
  geo: THREE.BufferGeometry; // shared, non-indexed
  color: THREE.Color;
  matrix: THREE.Matrix4;
  tag: PartTag;
  glow: boolean;
  anim?: string;
  top: number;
  bottom: number;
  center: THREE.Vector3;
}

export type Place = {
  x?: number;
  y?: number;
  z?: number;
  rx?: number;
  ry?: number;
  rz?: number;
  s?: number;
  sx?: number;
  sy?: number;
  sz?: number;
};
export type PartOptions = Place & { tag?: PartTag; glow?: boolean };
export type Colour = string | THREE.Color;

const shapes = new Map<string, THREE.BufferGeometry>();
function shape(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g = shapes.get(key);
  if (!g) {
    const raw = make();
    g = raw.index ? raw.toNonIndexed() : raw;
    g.deleteAttribute("uv");
    g.computeBoundingBox();
    shapes.set(key, g);
  }
  return g;
}

const colours = new Map<string, THREE.Color>();
export function colour(c: Colour): THREE.Color {
  if (c instanceof THREE.Color) return c;
  let k = colours.get(c);
  if (!k) colours.set(c, (k = new THREE.Color(c)));
  return k;
}

const euler = new THREE.Euler();
const quat = new THREE.Quaternion();
const box = new THREE.Box3();
export function placeMatrix(p: Place): THREE.Matrix4 {
  euler.set(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0, "YXZ");
  const s = p.s ?? 1;
  return new THREE.Matrix4().compose(
    new THREE.Vector3(p.x ?? 0, p.y ?? 0, p.z ?? 0),
    quat.setFromEuler(euler),
    new THREE.Vector3((p.sx ?? 1) * s, (p.sy ?? 1) * s, (p.sz ?? 1) * s),
  );
}

/**
 * Collects parts for one object. Every shape sits on y = 0 (spheres are centred) so placing is easy.
 * Building types, decor and ruin styles all draw through this, then `mergeParts` makes one mesh.
 */
export class Builder {
  readonly parts: Part[] = [];
  readonly pivots = new Map<string, THREE.Matrix4>();
  private stack: THREE.Matrix4[] = [new THREE.Matrix4()];
  private animName: string | undefined;

  private get current(): THREE.Matrix4 {
    return this.stack[this.stack.length - 1]!;
  }

  /** Everything added inside `fn` is placed relative to `place`. */
  at(place: Place, fn: () => void): void {
    this.stack.push(this.current.clone().multiply(placeMatrix(place)));
    try {
      fn();
    } finally {
      this.stack.pop();
    }
  }

  /** Parts added inside `fn` move together around `place` (e.g. windmill blades). */
  anim(name: string, place: Place, fn: () => void): void {
    this.at(place, () => {
      this.pivots.set(name, this.current.clone());
      this.animName = name;
      fn();
      this.animName = undefined;
    });
  }

  box(w: number, h: number, d: number, c: Colour, o: PartOptions = {}): Part {
    return this.add(
      shape(`box:${w}:${h}:${d}`, () => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0)),
      c,
      o,
    );
  }

  /** Gable roof: triangle `w` wide and `h` high, ridge `d` long along z. */
  prism(w: number, h: number, d: number, c: Colour, o: PartOptions = {}): Part {
    return this.add(
      shape(`prism:${w}:${h}:${d}`, () => {
        const s = new THREE.Shape();
        s.moveTo(-w / 2, 0);
        s.lineTo(w / 2, 0);
        s.lineTo(0, h);
        s.closePath();
        return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
      }),
      c,
      o,
    );
  }

  /** Hip roof: a four-sided pyramid over a `w` × `d` rectangle. */
  hip(w: number, h: number, d: number, c: Colour, o: PartOptions = {}): Part {
    const g = shape(`hip:${h}`, () =>
      new THREE.ConeGeometry(Math.SQRT1_2, h, 4).rotateY(Math.PI / 4).translate(0, h / 2, 0),
    );
    return this.add(g, c, { ...o, sx: (o.sx ?? 1) * w, sz: (o.sz ?? 1) * d });
  }

  cyl(rTop: number, rBottom: number, h: number, c: Colour, o: PartOptions = {}, seg = 8): Part {
    return this.add(
      shape(`cyl:${rTop}:${rBottom}:${h}:${seg}`, () =>
        new THREE.CylinderGeometry(rTop, rBottom, h, seg).translate(0, h / 2, 0),
      ),
      c,
      o,
    );
  }

  cone(r: number, h: number, c: Colour, o: PartOptions = {}, seg = 8): Part {
    return this.add(
      shape(`cone:${r}:${h}:${seg}`, () => new THREE.ConeGeometry(r, h, seg).translate(0, h / 2, 0)),
      c,
      o,
    );
  }

  /** Low-poly ball centred on its position (crowns, bushes, rocks, puffs). */
  ico(r: number, c: Colour, o: PartOptions = {}, detail = 0): Part {
    return this.add(
      shape(`ico:${r}:${detail}`, () => new THREE.IcosahedronGeometry(r, detail)),
      c,
      o,
    );
  }

  /** Low dome (half sphere) sitting on y = 0. */
  dome(r: number, c: Colour, o: PartOptions = {}): Part {
    return this.add(
      shape(`dome:${r}`, () => new THREE.SphereGeometry(r, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2)),
      c,
      o,
    );
  }

  private add(geo: THREE.BufferGeometry, c: Colour, o: PartOptions): Part {
    const matrix = this.current.clone().multiply(placeMatrix(o));
    box.copy(geo.boundingBox!).applyMatrix4(matrix);
    const part: Part = {
      geo,
      color: colour(c),
      matrix,
      tag: o.tag ?? "body",
      glow: o.glow ?? false,
      anim: this.animName,
      top: box.max.y,
      bottom: box.min.y,
      center: box.getCenter(new THREE.Vector3()),
    };
    this.parts.push(part);
    return part;
  }
}
