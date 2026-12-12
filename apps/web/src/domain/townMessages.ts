/**
 * What the little people in the city say. Add lines freely: `{min}` = today's Reels time, `{hour}` = the time,
 * `{streak}` = good days in a row, `{good}` = good decisions today, `{health}` = city health.
 */
export type TownMood = {
  reelsMin: number;
  night: boolean;
  hour: number;
  streak: number;
  good: number; // good decisions today
  health: number;
  ruins: number;
};

type Line = { text: string; when?: (m: TownMood) => boolean };

const lot = (m: TownMood) => m.reelsMin >= 60;
const some = (m: TownMood) => m.reelsMin >= 15 && m.reelsMin < 60;
const little = (m: TownMood) => m.reelsMin < 15;
const morning = (m: TownMood) => !m.night && m.hour >= 5 && m.hour < 11;
const evening = (m: TownMood) => !m.night && m.hour >= 18;

export const TOWN_LINES: readonly Line[] = [
  // a lot of Reels today
  { text: "Azi ai stat {min} pe Reels. Hai afară 10 minute?", when: lot },
  { text: "{min} de Reels azi… Soarele te așteaptă afară.", when: lot },
  { text: "Nu uita să ieși afară azi. Aerul e gratis!", when: lot },
  { text: "Ți-ai odihnit ochii azi? Uită-te 20 de secunde în depărtare.", when: lot },
  { text: "Am numărat: {min} pe Reels. Hai la o plimbare cu mine!", when: lot },
  { text: "Telefonul nu fuge nicăieri. Tu poți să fugi puțin. 🏃", when: lot },
  { text: "Sună un prieten azi. Vocea lui bate orice reel.", when: lot },
  { text: "Bea un pahar cu apă și întinde-te puțin. Merită.", when: lot },
  { text: "Orașul obosește când derulezi mult. Și tu, cred.", when: lot },
  { text: "Ce ai fi vrut să faci azi? Încă mai e timp.", when: lot },
  { text: "Un reel durează 30 de secunde. O plimbare ține minte o zi.", when: lot },
  { text: "Brutarul zice că pâinea e mai bună decât reels-urile. Are dreptate.", when: lot },
  // some
  { text: "{min} pe Reels azi. Încă ești pe drumul cel bun.", when: some },
  { text: "Mai e puțin până la 15 minute. Te țin pumnii!", when: (m) => m.reelsMin >= 10 && m.reelsMin < 15 },
  { text: "O pauză acum și ziua rămâne una bună.", when: some },
  { text: "Ai văzut destule reels pentru azi? Eu zic că da. 😊", when: some },
  { text: "Hai să facem ceva cu mâinile azi: gătit, desen, orice.", when: some },
  { text: "Când ai citit ultima oară o pagină de carte?", when: some },
  // little
  { text: "Doar {min} pe Reels azi. Bravo!", when: (m) => little(m) && m.reelsMin >= 1 },
  { text: "Ce zi liniștită! Orașul respiră ușor.", when: little },
  { text: "Așa da! Ziua asta e o zi bună.", when: little },
  { text: "Te-ai descurcat super azi. Mulțumim!", when: little },
  { text: "Parcă e mai multă lumină în oraș azi.", when: little },
  // decisions
  { text: "Ai ales „Gata, ies” de {good} ori azi. Se vede în oraș!", when: (m) => m.good >= 2 },
  { text: "O decizie bună azi. Încă două și ridicăm o casă!", when: (m) => m.good === 1 },
  { text: "Fiecare „Gata, ies” e o cărămidă nouă. Mersi!", when: (m) => m.good >= 1 },
  { text: "Am auzit că pui o casă nouă. Abia aștept vecinii!", when: (m) => m.good % 3 === 2 },
  // streak
  { text: "{streak} zile bune la rând! Orașul crește datorită ție.", when: (m) => m.streak >= 2 },
  { text: "Încă o zi bună și seria ajunge la {streak}+1. Hai!", when: (m) => m.streak >= 1 && m.streak < 3 },
  { text: "O săptămână de zile bune? Ești o legendă locală.", when: (m) => m.streak >= 7 },
  { text: "Toată lumea vorbește de seria ta de {streak} zile.", when: (m) => m.streak >= 3 },
  // ruins
  { text: "Am pierdut o clădire… dar o putem reconstrui împreună.", when: (m) => m.ruins > 0 },
  { text: "Trei decizii bune și ruina devine iar casă.", when: (m) => m.ruins > 0 },
  { text: "Nu-i nimic. O zi bună și mâine la 5 se ridică o treime din oraș.", when: (m) => m.ruins > 0 },
  { text: "Vecinul meu a rămas fără casă. Îl ajuți cu un „Gata, ies”?", when: (m) => m.ruins > 0 },
  { text: "Smogul ăsta… hai să-l alungăm cu o pauză.", when: (m) => m.health < 70 },
  // healthy city
  { text: "Orașul e la {health}%. Ce frumos e azi!", when: (m) => m.health >= 90 },
  { text: "Florile au înflorit. Mulțumim că ai grijă de noi!", when: (m) => m.health >= 90 && !m.night },
  { text: "Niciodată n-a fost orașul mai curat.", when: (m) => m.health === 100 },
  // morning
  { text: "Bună dimineața! Zi nouă, oraș nou.", when: morning },
  { text: "Orașul s-a reparat peste noapte. Hai la treabă!", when: morning },
  { text: "Cafeaua înainte de telefon. Așa începe o zi bună. ☕", when: morning },
  { text: "Primele 30 de minute din zi sunt ale tale, nu ale feed-ului.", when: morning },
  // evening
  { text: "Se lasă seara. Un ultim drum până la parc?", when: evening },
  { text: "Seara e pentru oameni, nu pentru reels.", when: evening },
  { text: "Pune telefonul pe încărcat în altă cameră diseară.", when: evening },
  // night
  { text: "E {hour}. Reels-urile de acum costă dublu. Somn ușor!", when: (m) => m.night },
  { text: "Felinarele veghează orașul. Tu du-te la culcare. 🌙", when: (m) => m.night },
  { text: "Mâine o să-ți mulțumești că ai dormit.", when: (m) => m.night },
  { text: "Noaptea e liniște. Lasă telefonul să doarmă și el.", when: (m) => m.night },
  { text: "Stelele sunt mai frumoase decât orice feed.", when: (m) => m.night },
  { text: "Eu ies doar să sting felinarul. Noapte bună!", when: (m) => m.night },
  { text: "Somnul repară mai mult decât orice decizie.", when: (m) => m.night },
  // any time (day)
  { text: "Brutăria miroase a pâine caldă azi.", when: (m) => !m.night },
  { text: "Am plantat o floare nouă lângă fântână!", when: (m) => !m.night },
  { text: "Ce zi bună pentru o plimbare!", when: (m) => !m.night },
  { text: "Salut! Mă bucur că treci pe aici.", when: (m) => !m.night },
  { text: "Ai mai ieșit azi la soare?", when: (m) => !m.night },
  { text: "Respiră adânc. Așa. Încă o dată.", },
  { text: "Tu construiești orașul ăsta, știai?" },
  { text: "Fiecare minut liber e un minut câștigat." },
  { text: "Mulțumim că ai grijă de oraș!" },
  { text: "Ai un hobby uitat? Azi e o zi bună să-l reiei.", when: (m) => !m.night },
  { text: "Scrie-i cuiva drag un mesaj adevărat, nu un reel.", when: (m) => !m.night },
  { text: "Am auzit că mersul pe jos face minuni.", when: (m) => !m.night },
  { text: "Câinele meu vrea afară. Și tu, poate?", when: (m) => !m.night },
  { text: "Ce faci tu, ne face pe noi fericiți. 🙂" },
  { text: "Pe aici totul e bine. Pe la tine?" },
  { text: "Ia o gură de aer curat pentru mine!", when: (m) => !m.night },
  { text: "Uite ce frumos arată piața azi.", when: (m) => !m.night && m.health >= 80 },
  { text: "Muzică, nu scroll: pune un album întreg azi.", when: (m) => !m.night },
  { text: "Te-ai întins azi? Spatele îți mulțumește.", when: (m) => !m.night },
  { text: "Un minut de liniște valorează mult." },
];

const fill = (text: string, m: TownMood) =>
  text
    .replace("{min}", m.reelsMin >= 60 ? `${Math.floor(m.reelsMin / 60)} h ${m.reelsMin % 60} min` : `${m.reelsMin} min`)
    .replace("{hour}", `${String(m.hour).padStart(2, "0")}:00`)
    .replace("{streak}+1", String(m.streak + 1))
    .replace("{streak}", String(m.streak))
    .replace("{good}", String(m.good))
    .replace("{health}", String(m.health));

/** A random line that fits now, not one of the last 10 said. */
export function pickLine(m: TownMood, recent: string[], rnd: () => number = Math.random): string | null {
  const fits = TOWN_LINES.filter((l) => !l.when || l.when(m));
  const fresh = fits.filter((l) => !recent.includes(l.text));
  const pool = fresh.length ? fresh : fits;
  if (!pool.length) return null;
  const line = pool[Math.floor(rnd() * pool.length)]!;
  recent.push(line.text);
  if (recent.length > 10) recent.shift();
  return fill(line.text, m);
}
