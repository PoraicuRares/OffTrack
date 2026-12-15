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
  { text: "You spent {min} on Reels today. Fancy 10 minutes outside?", when: lot },
  { text: "{min} on Reels today… The sun is waiting outside.", when: lot },
  { text: "Don't forget to step outside today. Fresh air is free!", when: lot },
  { text: "Rested your eyes today? Look into the distance for 20 seconds.", when: lot },
  { text: "I counted {min} on Reels. Come take a walk with me!", when: lot },
  { text: "Your phone isn't going anywhere. You can step away for a bit. 🏃", when: lot },
  { text: "Call a friend today. Their voice beats any reel.", when: lot },
  { text: "Drink a glass of water and stretch a little. You deserve it.", when: lot },
  { text: "The city gets tired when you scroll a lot. You too, probably.", when: lot },
  { text: "What did you want to do today? There's still time.", when: lot },
  { text: "A reel lasts 30 seconds. A walk stays with you all day.", when: lot },
  { text: "The baker says warm bread beats reels. He's right.", when: lot },
  // some
  { text: "{min} on Reels today. Still on the right track.", when: some },
  { text: "Almost at 15 minutes. Rooting for you!", when: (m) => m.reelsMin >= 10 && m.reelsMin < 15 },
  { text: "Take a break now and today stays a good day.", when: some },
  { text: "Seen enough reels for today? I'd say yes. 😊", when: some },
  { text: "Let's make something with our hands today: cooking, drawing, anything.", when: some },
  { text: "When did you last read a page of a book?", when: some },
  // little
  { text: "Only {min} on Reels today. Nice job!", when: (m) => little(m) && m.reelsMin >= 1 },
  { text: "What a calm day! The city breathes easy.", when: little },
  { text: "That's the way! Today is a good day.", when: little },
  { text: "You handled today really well. Thank you!", when: little },
  { text: "Feels like there's extra light in the city today.", when: little },
  // decisions
  { text: "You chose “Done, I'm out” {good} times today. It shows!", when: (m) => m.good >= 2 },
  { text: "One good decision today. Two more and we raise a house!", when: (m) => m.good === 1 },
  { text: "Every “Done, I'm out” is a new brick. Thanks!", when: (m) => m.good >= 1 },
  { text: "Heard you're building a new house. Can't wait to meet the neighbors!", when: (m) => m.good % 3 === 2 },
  // streak
  { text: "{streak} good days in a row! The city is growing thanks to you.", when: (m) => m.streak >= 2 },
  { text: "One more good day and your streak hits {streak}+1. Let's go!", when: (m) => m.streak >= 1 && m.streak < 3 },
  { text: "A full week of good days? You're a local legend.", when: (m) => m.streak >= 7 },
  { text: "Everyone's talking about your {streak}-day streak.", when: (m) => m.streak >= 3 },
  // ruins
  { text: "We lost a building… but we can rebuild it together.", when: (m) => m.ruins > 0 },
  { text: "Three good decisions and the ruin becomes a house again.", when: (m) => m.ruins > 0 },
  { text: "It's okay. One good day and a third of the city rises at 5 AM.", when: (m) => m.ruins > 0 },
  { text: "My neighbor lost their house. Help them out with “Done, I'm out”?", when: (m) => m.ruins > 0 },
  { text: "This smog… let's clear it away with a break.", when: (m) => m.health < 70 },
  // healthy city
  { text: "The city is at {health}%. Looks lovely today!", when: (m) => m.health >= 90 },
  { text: "The flowers are blooming. Thanks for taking care of us!", when: (m) => m.health >= 90 && !m.night },
  { text: "The city has never looked cleaner.", when: (m) => m.health === 100 },
  // morning
  { text: "Good morning! New day, fresh city.", when: morning },
  { text: "The city repaired itself overnight. Let's have a great day!", when: morning },
  { text: "Coffee before the phone. That's how a good day starts. ☕", when: morning },
  { text: "The first 30 minutes of the day belong to you, not the feed.", when: morning },
  // evening
  { text: "Evening is settling in. One last walk to the park?", when: evening },
  { text: "Evenings are for people, not reels.", when: evening },
  { text: "Try charging your phone in another room tonight.", when: evening },
  // night
  { text: "It's {hour}. Reels cost double right now. Sleep well!", when: (m) => m.night },
  { text: "The streetlamps are watching over the city. Go get some sleep. 🌙", when: (m) => m.night },
  { text: "Tomorrow you'll thank yourself for getting rest.", when: (m) => m.night },
  { text: "It's quiet at night. Let the phone sleep too.", when: (m) => m.night },
  { text: "The stars are prettier than any feed.", when: (m) => m.night },
  { text: "Just heading out to turn down the streetlamp. Good night!", when: (m) => m.night },
  { text: "Sleep repairs more than any decision.", when: (m) => m.night },
  // any time (day)
  { text: "The bakery smells like warm bread today.", when: (m) => !m.night },
  { text: "Planted a new flower by the fountain!", when: (m) => !m.night },
  { text: "What a great day for a stroll!", when: (m) => !m.night },
  { text: "Hey there! Glad you dropped by.", when: (m) => !m.night },
  { text: "Have you caught some sunlight today?", when: (m) => !m.night },
  { text: "Take a deep breath. Like that. One more time.", },
  { text: "You're building this city, you know?" },
  { text: "Every free minute is a minute won back." },
  { text: "Thanks for looking after the city!" },
  { text: "Got a forgotten hobby? Today's a good day to pick it back up.", when: (m) => !m.night },
  { text: "Send someone you care about a real message, not just a reel.", when: (m) => !m.night },
  { text: "I heard walking works wonders.", when: (m) => !m.night },
  { text: "My dog wants to go outside. Maybe you do too?", when: (m) => !m.night },
  { text: "What you do keeps all of us happy. 🙂" },
  { text: "Everything's peaceful around here. How about you?" },
  { text: "Take a breath of fresh air for me!", when: (m) => !m.night },
  { text: "Look how nice the plaza looks today.", when: (m) => !m.night && m.health >= 80 },
  { text: "Music, not scrolling: put on a whole album today.", when: (m) => !m.night },
  { text: "Stretched today? Your back will thank you.", when: (m) => !m.night },
  { text: "A quiet minute is worth a lot." },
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
