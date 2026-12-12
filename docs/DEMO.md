# Demo — script de scenă (3 momente)

Pregătire (5 min înainte): laptopul și telefonul pe același Wi-Fi · `cd apps/web && npm run build` + serverul pornit · proiectorul pe
`http://<ip-laptop>:3000/demo` · telefonul: Setări → adresa serverului = `http://<ip-laptop>:3000` · utilizatorul
`demo` · Instagram deschis o dată · Accessibility + acces notificări active · apasă **Reset** pe `/demo`.

## ① „Deruleză o lună de doomscroll” (≈ 30 s, doar proiectorul)
1. „Așa arată o lună în care telefonul te fură de la ce voiai.” → **Derulează o lună de doomscroll** (15 s):
   clădirile cad una câte una, smogul se îngroașă.
2. „Dar orașul se repară mai repede decât a căzut.” → **Recuperare**: apar schelele, clădirile revin.
3. **Reset**.

## ② Telefon real (≈ 60 s)
1. Un coleg îți trimite un mesaj pe Instagram. Apeși notificarea → DM (nimic nu se schimbă; spune: „pe scop nu pedepsim”).
2. Mergi în Reels și stai > 75 s → apare „Ai terminat?”.
3. **Gata, ies** → pe proiector: „Clădirea următoare: 1/3 decizii”.
4. (opțional) A doua rundă și rămâi fără scop: o clădire se prăbușește live.

## ③ Mod calm (≈ 30 s)
1. Din nou mesaj → Reels → „Ai terminat?” → **Mod calm**.
2. Reels acoperite de „Paza”. Apeși **Du-mă la mesaje** → DM.

## Plan B (dacă ceva nu merge)
| Problemă | Soluție |
|---|---|
| Telefonul nu prinde Reels / overlay-ul nu apare | Pe `/demo`: **+20 min fără scop**, apoi **Gata, ies** / **Mod calm** (aceleași efecte, fără telefon) |
| Wi-Fi-ul sălii blochează conexiunea | Hotspot de pe alt telefon; sau rulează `/demo` în mod mock (`VITE_MOCK=1`), fără server |
| Instagram și-a schimbat interfața | Doar `InstagramScreenClassifier.kt` se repară; până atunci, butoanele de pe `/demo` |
| Proiectorul nu afișează 3D | Videoclipul de rezervă de 60 s (`docs/demo-backup.mp4`, de făcut) |

## Frază de închidere
„Busola nu-ți numără minutele. Te prinde doar când te pierzi.”
