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

## Rulare pe scenă (laptop + telefon)
```bash
pnpm build && pnpm start        # serverul servește orașul la http://<ip-laptop>:3000 (/demo = panoul de scenă)
```
Telefonul și laptopul pe același Wi-Fi; în aplicația Android, Setări → adresa serverului. Script complet și plan B:
[`docs/DEMO.md`](docs/DEMO.md). Lucru în paralel (agenți): [`AGENTS.md`](AGENTS.md) §3 și [`tasks/`](tasks/README.md).
