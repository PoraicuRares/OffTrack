# OFFTRACK: ideea completă (pentru prezentare)

> Context de produs pentru toți agenții. Specificația tehnică (sursa de adevăr) e `ARCHITECTURE.md`.

## 🎯 Pitch într-o frază
„Orașul tău se strică doar când telefonul te fură de la ce voiai să faci.”

## 1. Problema
- Instagram e construit să te țină cât mai mult: Reels infinite, autoplay, Explore.
- Problema reală nu e timpul pe telefon, ci **deraierea**: intri să răspunzi la un mesaj și ieși după 40 de minute de Reels.
- Aplicațiile de screen time numără toate minutele și blochează. Oamenii se simt pedepsiți și le dezinstalează.
- Cercetare: un studiu din 2026 arată că diferența dintre ce voiai să faci și ce ai făcut prezice regretul mai bine decât durata.
- Context legal: UE pregătește Digital Fairness Act (design adictiv: autoplay, scroll infinit, streak-uri), iar Comisia a acuzat deja TikTok și Meta de design adictiv.

## 2. Insight-ul nostru
Nu toate minutele pe Instagram sunt rele. A răspunde unui prieten e ok. Rău e când telefonul te deturnează.
Așa că nu măsurăm timpul, ci **intenția**.

## 3. Soluția: aplicație Android cu 2 părți

### 🧭 OffTrack (motorul)
- Vede **de unde** intri: din notificarea unui mesaj (scop: răspunzi), dintr-un link (scop: vezi ce ți s-a trimis) sau din reflex (fără scop).
- Vede **unde** ajungi: DM, Feed, Reels, Explore. Doar tipul ecranului, nu citește niciodată conținutul.
- Dacă ai deraiat (ai intrat pentru un mesaj și stai pe Reels), te întreabă **o singură dată** pe sesiune: „Ai terminat?”
  → Gata, ies / Mai stau 10 min / Mod calm
- Mod calm: alegi cât (15 min – 4 h); feedul, căutarea, profilul și Reels rămân acoperite până expiră, chiar
  dacă închizi Instagram. Mesajele rămân libere.

### 🏙️ Orașul (feedback-ul)
- Un oraș 3D colorat pe hexagoane, în stilul jocurilor cozy.
- Timpul pe scop nu schimbă nimic: folosirea normală nu e pedepsită.
- 2 minute fără scop = 1 punct (noaptea, 1 punct pe minut). La fiecare 10 puncte, o clădire se prăbușește.
- „Gata, ies” scade 5 puncte; cât ține Modul calm, punctele nu cresc.
- Dimineața punctele scad la jumătate, iar clădirile se reconstruiesc (schele, apoi clădire): se strică încet, se repară repede.
- 3 decizii bune („Gata, ies” sau „Mod calm”) = o clădire nouă. Clădirile câștigate nu se pierd niciodată.
- Fără streak-uri, fără pedepse permanente, fără clasament public.

## 4. De ce e diferit
- Opal, Forest, ScreenZen și alte aplicații numără minute sau blochează. Noi măsurăm deraierea de la intenție.
- Orașele din alte aplicații (Forest, FocusTown) cresc doar din focus. Al nostru reacționează la **decizii**, chiar în momentul în care contează.
- Funcțiile native Instagram (limite de timp, „Take a break”) nu știu de ce ai intrat.
- Confidențialitate: evenimentele rămân pe telefon; nu există server și nimic nu pleacă de pe telefon.
- Metrica noastră: % sesiuni pe intenție, nu minute.

## 5. Cum e construit
- Android (Kotlin): Accessibility pentru tipul ecranului, acces la notificări pentru sursa intrării, overlay-ul „Ai terminat?” și modul calm.
- Regulile orașului sunt într-un motor separat în TypeScript, testat, care rulează pe telefon (fără server).
- Orașul: React + Three.js, low-poly generat integral din cod (fără modele externe).
- Cod curat: arhitectură pe straturi, SOLID, teste pentru fiecare regulă, teste automate.

## 6. Demo (3 momente)
1. Orașul tău: derularea din reflex crapă și dărâmă clădiri, cu smog; trei decizii bune ridică o schelă și o clădire nouă; noaptea costă dublu, iar la 05:00 orașul se repară.
2. Telefon real: intrăm din mesaj → DM (nimic) → Reels → „Ai terminat?” → „Gata, ies” → pe proiector contorul crește spre o clădire nouă.
3. Mod calm: alegi durata, Instagram rămâne doar cu mesajele.

## 7. Business
- Regula noastră: fără reclame și fără vânzare de date. Câștigăm când tu stai mai puțin fără scop.
- Există cerere: Opal cere ~100 $/an, iar piața aplicațiilor de digital detox e estimată între 0,5 și 2,5 miliarde $, în creștere (estimările variază mult).
- Gratuit pentru utilizatori; Pro ~3–4 €/lună (istoric, mai multe orașe, funcțiile viitoare).
- B2B: universități (pilot la UBB, pentru starea de bine a studenților) și firme, doar cu date agregate și anonime.

## 8. Riscuri (le spunem singuri)
- Doar Android: iOS nu permite unei aplicații să vadă în interiorul Instagram.
- Instagram își poate schimba interfața; regulile de detectare sunt într-un singur fișier, ușor de reparat, cu rezervă la nivel de aplicație.
- Play Store are reguli stricte pentru Accessibility.

## 9. Roadmap
Server și cartiere comune cu prieteni (multiplayer) → Poșta (notificări grupate de 3 ori pe zi, cu studiu randomizat în spate) → Primarul (mesaje din date) → predicția („72% șanse să mai stai 30 de min”) → YouTube Shorts și TikTok.

## 💬 Fraza de închidere
„OffTrack nu-ți numără minutele. Te prinde doar când te pierzi.”
