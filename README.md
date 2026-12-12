# Busola

> „Orașul tău se strică doar când telefonul te fură de la ce voiai să faci.”

Hermes Hackathon 2026 · Digital wellbeing. Pitch: [`docs/PITCH.md`](docs/PITCH.md) ·
Spec: [`ARCHITECTURE.md`](ARCHITECTURE.md) · Agent rules: [`AGENTS.md`](AGENTS.md) · Lanes: [`tasks/`](tasks/README.md)

```bash
cd apps/web
npm install
npm run dev        # orașul la http://localhost:5173 (panoul leva: seed, clădiri, puncte, smog/frumusețe/stare)
npm run typecheck && npm test && npm run build
```

| Path | What |
|---|---|
| `apps/web/src/engine` | pure TS city rules (contracts in `types.ts`, `constants.ts`), imported as `@busola/engine` |
| `apps/web/src/scene` | the 3D city (React Three Fiber, 100 % procedural); how to extend: `src/scene/README.md` |
| `apps/web` | Vite + React app (npm) |
| `apps/server` | Express + ws + zod, JSON storage (still on the old `packages/engine` workspace dep, not wired to npm yet) |
| `apps/android` | Kotlin app (Accessibility + overlays) |

## Rulare pe scenă (laptop + telefon)
```bash
cd apps/web && npm run build   # apoi serverul servește apps/web/dist la http://<ip-laptop>:3000 (de refăcut pe npm)
```
Telefonul și laptopul pe același Wi-Fi; în aplicația Android, Setări → adresa serverului. Script complet și plan B:
[`docs/DEMO.md`](docs/DEMO.md). Lucru în paralel (agenți): [`AGENTS.md`](AGENTS.md) §3 și [`tasks/`](tasks/README.md).
