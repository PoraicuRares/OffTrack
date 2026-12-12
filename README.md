# Busola

> „Orașul tău se strică doar când telefonul te fură de la ce voiai să faci.”

Hermes Hackathon 2026 · Digital wellbeing. Pitch: [`docs/PITCH.md`](docs/PITCH.md) ·
Spec: [`ARCHITECTURE.md`](ARCHITECTURE.md) · Agent rules: [`AGENTS.md`](AGENTS.md) · Lanes: [`tasks/`](tasks/README.md)

```bash
npm i -g pnpm      # or: corepack enable
pnpm install
pnpm dev           # server :3000 + web :5173
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

| Path | What |
|---|---|
| `packages/engine` | pure TS city rules (contracts in `src/types.ts`, `src/constants.ts`) |
| `apps/server` | Express + ws + zod, JSON storage |
| `apps/web` | Vite + React + React Three Fiber city, `/demo` stage panel |
| `apps/android` | Kotlin app (Accessibility + overlays) |
