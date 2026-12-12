import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // Relative asset URLs so the same build works at "/" and inside the Android WebView assets.
  base: "./",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@busola/engine": fileURLToPath(new URL("./src/engine/index.ts", import.meta.url)),
    },
  },
  server: {
    proxy: {
      "/api": "http://localhost:3000",
      "/ws": { target: "ws://localhost:3000", ws: true },
    },
  },
});
