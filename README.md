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

**Paza** (tab-ul Busola, sau **Mod calm · Alege timpul** pe cardul „Ai terminat?”): blocaj pe 15 min – 4 h pentru
feed, căutare, profil și Reels în Instagram. Mesajele rămân libere. Nu se oprește din Instagram sau din aplicație,
doar la expirare; ieșirea de urgență e oprirea serviciului de Accesibilitate.

## Rulare pe scenă
Nu există server: orașul rulează în aplicație (și în browser, pe laptop). Pe laptop: `npm run dev` în `apps/web`,
apoi `http://localhost:5173` și tab-ul **Dev** (viteză ×10, Reels, decizii, ceas). Pe telefon: `scripts/run-android.sh`.
Prieteni (multiplayer): copiază `apps/web/.env.example` în `apps/web/.env.local` și pune cheia publishable din
Supabase (Project Settings → API Keys); schema bazei de date e în `supabase/schema.sql` (rulată o dată în SQL Editor).
Fără `.env.local`, tab-ul Prieteni spune că serverul nu e configurat. Planul Free pune proiectul pe pauză după 7 zile
fără activitate: verifică în panou înainte de demo.
Script complet și plan B: [`docs/DEMO.md`](docs/DEMO.md). Lucru în paralel (agenți): [`AGENTS.md`](AGENTS.md) §3 și [`tasks/`](tasks/README.md).
