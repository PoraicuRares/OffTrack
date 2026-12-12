/** A colour scheme for one building. Add more freely: every slot picks one from its seed. */
export interface Skin {
  wall: string;
  wall2: string; // second wall colour (upper floors, neighbours in a row)
  roof: string;
  roof2: string; // ridge, trims, awning stripes
  trim: string; // window frames, corners
  door: string;
  window: string;
  accent: string; // flags, flowers on sills, signs
}

export const SKINS: readonly Skin[] = [
  { wall: "#f7ead2", wall2: "#f1dcc0", roof: "#e8704f", roof2: "#c95a3d", trim: "#ffffff", door: "#8a5a3c", window: "#5f86a3", accent: "#ffd166" },
  { wall: "#f4d6cc", wall2: "#efc4b6", roof: "#5b9bd5", roof2: "#4580b8", trim: "#fff7ec", door: "#6b4a3a", window: "#4f7891", accent: "#ff6f91" },
  { wall: "#fff3d6", wall2: "#f8e3b0", roof: "#f6c453", roof2: "#dca43a", trim: "#ffffff", door: "#9a5b3b", window: "#5a7f9e", accent: "#e8704f" },
  { wall: "#e3f1ea", wall2: "#cfe6da", roof: "#3fa78f", roof2: "#2f8a75", trim: "#ffffff", door: "#7a5a46", window: "#4c7488", accent: "#ffd166" },
  { wall: "#f2e1f0", wall2: "#e6cde4", roof: "#9b6fc0", roof2: "#7e57a3", trim: "#ffffff", door: "#5e4a6b", window: "#5b7aa0", accent: "#7fd0ff" },
  { wall: "#efe6da", wall2: "#e0d3c2", roof: "#b5523b", roof2: "#913f2d", trim: "#f6efe4", door: "#5b3e2c", window: "#56778f", accent: "#ff9f5a" },
  { wall: "#dfeefa", wall2: "#c9e0f2", roof: "#e8704f", roof2: "#c95a3d", trim: "#ffffff", door: "#7b5136", window: "#4b6e8c", accent: "#ffd166" },
  { wall: "#fbe7c6", wall2: "#f5d39f", roof: "#6c8f4e", roof2: "#557440", trim: "#fff6e6", door: "#7a4e2f", window: "#557a95", accent: "#ff6f91" },
  { wall: "#f6dede", wall2: "#ecc6c6", roof: "#4f6d8f", roof2: "#3d5773", trim: "#ffffff", door: "#6a3f3a", window: "#5a7a95", accent: "#ffd166" },
  { wall: "#eae7df", wall2: "#d9d4c8", roof: "#d98b3a", roof2: "#b86f28", trim: "#ffffff", door: "#5c4033", window: "#4e7189", accent: "#b69cff" },
  { wall: "#fdf1e3", wall2: "#f7dcc0", roof: "#c0504d", roof2: "#9e3d3a", trim: "#fff8ee", door: "#4f6d4a", window: "#5c809b", accent: "#7fd0ff" },
  { wall: "#e8f0d8", wall2: "#d6e3bd", roof: "#8a6a4f", roof2: "#6e533d", trim: "#fdfbf3", door: "#4b5f73", window: "#59798f", accent: "#ff9f5a" },
];
