// What passers-by say when you click on them (townspeople without a conversation of their own).
// Pre-generated in two voices by tools/build-audio.ts.
export const AMBIENT_VOICES = { f: "af_river", m: "am_adam" } as const;

export const AMBIENT_HELLO = { en: "Hi there!", lt: "Labas!" };

export const AMBIENT_LINES: { en: string; lt: string }[] = [
  AMBIENT_HELLO,
  { en: "Hey, how's it going?", lt: "Sveiki, kaip sekasi?" },
  { en: "Beautiful day, isn't it?", lt: "Graži diena, ar ne?" },
  { en: "Welcome to Maple Harbor!", lt: "Sveiki atvykę į Maple Harborą!" },
  { en: "Have a good one!", lt: "Geros dienos!" },
  { en: "Sorry, I'm in a bit of a hurry!", lt: "Atsiprašau, šiek tiek skubu!" },
  { en: "Enjoy your stay!", lt: "Malonios viešnagės!" },
];

/** What staff with no conversation of their own say when talked to (roomPeople.ts `says`), in the passers-by's voice of
 *  their gender: a friendly line that points to where the talking is. */
export const STAFF_LINES: Record<string, { en: string; lt: string; female?: boolean }> = {
  lighthouse_keeper: { en: "Not many visitors make it out here. Enjoy the view!", lt: "Nedaug kas atplaukia iki čia. Pasigrožėkite vaizdu!", female: false },
  lighthouse_keeper_2: { en: "Watch your step on the rocks. They get slippery!", lt: "Atsargiai ant akmenų – jie slidūs!", female: false },
  // the airport's coffee stand by the gate (roomPeople.ts): its barista sends you to Mia at Sunny Cup (s72)
  airport_coffee: { en: "Sorry, we're closed for cleaning! For a good coffee, try Sunny Cup in town.", lt: "Atsiprašau, uždaryta – valome! Gerą kavą rasite „Sunny Cup“ kavinėje mieste." },
  // whoever else is in a room, when greeted (Game.ts `strangerSays`): once a line that points to where the talking is, after that a passer-by's
  "room:the-pier": { en: "I think someone's waiting for you at the middle table.", lt: "Rodos, Jūsų laukia prie vidurinio staliuko." },
  "room:airport": { en: "First time here? Just ask at one of the counters.", lt: "Pirmą kartą čia? Tiesiog paklauskite prie langelių." },
  "room:clinic": { en: "You're almost up. The doctor's right over there.", lt: "Jau beveik Jūsų eilė. Gydytoja štai ten." },
  "room:bank": { en: "If you want to open an account, just go up to the counter.", lt: "Jei norite atidaryti sąskaitą, eikite prie langelio." },
  "room:post-office": { en: "You can send a package at that counter.", lt: "Siuntinį galite išsiųsti prie ano langelio." },
  "room:pharmacy": { en: "The pharmacist here is great. Just ask her.", lt: "Vaistininkė čia puiki. Tiesiog paklauskite jos." },
  "room:hotel": { en: "The front desk is at the back.", lt: "Registratūra yra gale." },
  "room:museum": { en: "You can get your ticket at the front desk.", lt: "Bilietą galite nusipirkti prie įėjimo." },
  "room:station": { en: "Tickets are at the window over there.", lt: "Bilietai – prie ano langelio." },
  "room:car-rental": { en: "Picking up a car? Go right up to the counter.", lt: "Atvykote pasiimti automobilio? Eikite tiesiai prie prekystalio." },
  "room:gas-station": { en: "The coffee here isn't bad at all.", lt: "Kava čia visai nebloga." },
  "room:sunny-cup": { en: "You order at the counter. The coffee's really good.", lt: "Užsisakoma prie prekystalio. Kava labai skani." },
  "room:trattoria": { en: "Wait by the door and they'll seat you.", lt: "Palaukite prie durų, ir Jus pasodins." },
  "room:threads": { en: "Don't be shy, just ask. They're really helpful here.", lt: "Klauskite drąsiai, čia labai padeda." },
  "room:salon": { en: "They do a great job here. You'll see.", lt: "Čia puikiai dirba. Pamatysite." },
  "room:market": { en: "The apples are really good this week.", lt: "Šią savaitę obuoliai labai skanūs." },
  "room:gym": { en: "First day? Go talk to the trainer.", lt: "Pirma diena? Pakalbėkite su treneriu." },
  "room:office": { en: "Meetings are in the room over there.", lt: "Susirinkimai vyksta anoje salėje." },
  "room:police": { en: "To file a report, go up to the desk.", lt: "Norėdami pateikti pareiškimą, eikite prie stalo." },
  "room:visitor-center": { en: "Looking for a map? They have them at the desk.", lt: "Ieškote žemėlapio? Jų yra prie stalo." },
  "room:pool-hall": { en: "Do you play pool? Talk to the woman at the bar.", lt: "Žaidžiate biliardą? Pakalbėkite su moterimi prie baro." },
  "room:dans-house": { en: "So glad you could make it!", lt: "Kaip gerai, kad atėjote!" },
  "room:apartments": { en: "Are you here to see the apartment?", lt: "Atėjote apžiūrėti buto?" },
  "room:sproutly": { en: "Everyone's always in a rush here.", lt: "Čia visi nuolat skuba." },
  "room:library": { en: "It's such a nice place to read.", lt: "Čia labai malonu skaityti." },
  "room:town-hall": { en: "The paperwork's quick, don't worry.", lt: "Dokumentus sutvarko greitai, nesijaudinkite." },
};

/** What the vendors standing behind market stalls say when clicked (theme.ts `vendors`): none in Maple Harbor. */
export const VENDOR_LINES: { en: string; lt: string }[] = [];
