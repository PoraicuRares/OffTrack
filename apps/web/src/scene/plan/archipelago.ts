export const MAX_FRIENDS_ON_MAP = 8;

/**
 * Where each friend's island sits around ours: one ring, in the order the friends came, so places never move.
 * `free` is where the "+ invite" spot goes (null when the ring is full).
 */
export function archipelago(myRadius: number, friendRadii: readonly number[]) {
  const widest = Math.max(myRadius, ...friendRadii, 1);
  // Far enough from ours, and from the next friend on the ring (chord between neighbours = 2·d·sin(π/8)).
  const distance = Math.max(myRadius + widest + 4, (2 * widest + 3) / (2 * Math.sin(Math.PI / MAX_FRIENDS_ON_MAP)));
  const spot = (i: number) => {
    const a = -Math.PI / 4 + (i / MAX_FRIENDS_ON_MAP) * Math.PI * 2; // the first friend sits to the right on screen
    return { x: Math.cos(a) * distance, z: Math.sin(a) * distance };
  };
  const islands = friendRadii.slice(0, MAX_FRIENDS_ON_MAP).map((_, i) => spot(i));
  const free = islands.length < MAX_FRIENDS_ON_MAP ? spot(islands.length) : null;
  return { islands, free, worldRadius: distance + widest };
}
