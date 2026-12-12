/** Visual numbers of the city, in world units (1 ≈ one small house). Rule numbers live in the engine. */
export const HEX_SIZE = 1.5; // slot circumradius; slots are logical only, never drawn
export const HEX_W = Math.sqrt(3) * HEX_SIZE; // distance between neighbouring slot centres
export const YARD = { inner: 0.9, outer: 1.02 }; // ring around a building where yard props go
export const STREET_WIDTH = 0.3;
export const PLAZA_RADIUS = HEX_SIZE * 0.98;
/** Island radius for the rings in use: the built rings plus a band of countryside. */
export const islandRadius = (rings: number) => (rings + 1.6) * HEX_W;
export const ISLAND_FLAT = 0.9; // inner share of the island that is flat grass (buildings), the rest slopes to the beach
export const WATER_LEVEL = -0.32;
/** The isometric camera, far back so the sea fills the screen even zoomed out on friends' islands. */
export const CAMERA_POSITION: [number, number, number] = [60, 84, 60];
