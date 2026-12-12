export interface HexCoord {
  q: number;
  r: number;
}

// Red Blob Games axial directions; a ring starts in direction 4 and walks them in order.
const DIRECTIONS = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
] as const;

/** Logical positions of the building slots: the centre hex, then ring by ring outwards. */
export class HexLayout {
  slotCoords(maxSlots: number): HexCoord[] {
    const coords: HexCoord[] = [{ q: 0, r: 0 }];
    for (let radius = 1; coords.length < maxSlots; radius++) coords.push(...this.ring(radius));
    return coords.slice(0, maxSlots);
  }

  /** Distance of a hex from the centre. */
  ringOf({ q, r }: HexCoord): number {
    return Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
  }

  private ring(radius: number): HexCoord[] {
    let q = -radius;
    let r = radius;
    return DIRECTIONS.flatMap(([dq, dr]) =>
      Array.from({ length: radius }, () => {
        const coord = { q, r };
        q += dq;
        r += dr;
        return coord;
      }),
    );
  }
}
