# Demo — script de scenă (3 momente)

Pregătire (5 min înainte): laptopul cu `cd apps/web && npm run dev` · proiectorul pe `http://localhost:5173` ·
telefonul cu aplicația instalată (`scripts/run-android.sh`) · Instagram deschis o dată · Accessibility + acces
notificări active · în tab-ul **Dev**: **Șterge datele de test**, apoi viteza **×10**. Nu e nevoie de rețea.

## ① Orașul tău (≈ 40 s, doar proiectorul)
1. „Orașul ești tu.” Tab-ul **Oraș**: un oraș întreg, 100%. Apeși pe o clădire: își spune povestea.
2. „Așa arată derularea din reflex.” → **Dev**: **+5 min** de 2–3 ori (×10): clădirea următoare crapă, apoi cade;
   smogul se îngroașă, sănătatea scade.
3. „Dar fiecare decizie bună construiește.” → **Gata, ies** ×3: schela crește, apare o clădire nouă, flori și felinare.
4. **La 23:30**: noaptea, Reels costă dublu (stele, felinare). **Mâine 05:01**: orașul s-a reparat peste noapte.
5. Tab-ul **Azi**: ziua ca linie de timp, ultimele 7 zile, seria de zile bune.

## ② Telefon real (≈ 60 s)
1. Un coleg îți trimite un mesaj pe Instagram. Apeși notificarea → DM (nimic nu se schimbă; spune: „pe scop nu pedepsim”).
2. Mergi în Reels și stai > 75 s → apare „Ai terminat?”.
3. **Gata, ies** → în aplicație: „Clădirea următoare: 1/3 decizii”.
4. (opțional) A doua rundă și rămâi fără scop: o clădire se prăbușește live.

## ③ Mod calm (≈ 30 s)
1. Din nou mesaj → Reels → „Ai terminat?” → **Mod calm**.
2. Reels acoperite de „Paza”. Apeși **Du-mă la mesaje** → DM.

## Plan B (dacă ceva nu merge)
| Problemă | Soluție |
|---|---|
| Telefonul nu prinde Reels / overlay-ul nu apare | Tab-ul **Dev**: **+5 min** (×10), apoi **Gata, ies** / **Mod calm** (aceleași efecte, fără telefon) |
| Instagram și-a schimbat interfața | Doar detectarea din `InstagramInterceptorService.kt` se repară; până atunci, tab-ul **Dev** |
| Proiectorul nu afișează 3D | Videoclipul de rezervă de 60 s (`docs/demo-backup.mp4`, de făcut) |

## Frază de închidere
„Busola nu-ți numără minutele. Te prinde doar când te pierzi.”
