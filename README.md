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
| `apps/android` | Kotlin app (Accessibility + overlays) |

## Rulare pe scenă
Nu există server: orașul rulează în aplicație (și în browser, pe laptop). Pentru proiector deschizi
`http://localhost:5173/demo` după `npm run dev`; pentru telefon, `scripts/run-android.sh`.
Script complet și plan B: [`docs/DEMO.md`](docs/DEMO.md). Lucru în paralel (agenți): [`AGENTS.md`](AGENTS.md) §3 și [`tasks/`](tasks/README.md).
