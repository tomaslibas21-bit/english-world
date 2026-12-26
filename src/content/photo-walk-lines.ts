// The photo walk (batch 5, item 5; words by Claude, 23 Nov 2026). Hana, a tourist with a big camera, stands on Main
// Street by the Visitor Center. She is making a photo book of Maple Harbor for her grandma, and her feet are tired:
// will the learner take the twelve photos for her? Optional, only for those who accept (x02-photo-walk). Each thing is
// found by walking near it, tapping the camera and saying (or picking) its name; the book fills; Hana thanks the
// learner at the end. Lines `pw_<id>`; the twelve things `pw_n_<thing>` (the name) and `pw_w_<thing>` (Hana's note on
// where to look). `pw_a_…` are the learner's own lines in the finale (the microphone, or a tap).

import type { SentSrc } from "./types";
import { t } from "./dsl";

export const PHOTO_WALK_SITUATION = "x02-photo-walk";
export const PHOTO_WALK_NPC = "hana";

export const PHOTO_WALK_META = {
  title: { en: "Photo Walk", lt: "Fotografavimo žygis" },
  topic: { en: "A tourist's photo book", lt: "Turistės nuotraukų knyga" },
  goal: "Pasišnekėk su Hana ir padėk jai: nufotografuok dvylika dalykų mieste ir pasakyk, kas tai.",
  intro: "Hana – turistė su dideliu fotoaparatu. Ji stovi prie Lankytojų centro ir dairosi aplink, lyg ko ieškotų.",
  mission: [{ step: "help", lt: "Pasakyk, ar padėsi Hanai" }],
  suggest: "Atsakyti Hanai",
} as const;

export const PHOTO_WALK_LINES: Record<string, SentSrc[]> = {
  // ---- the chat (x02-photo-walk)
  pw_greet: [t("Hi! | Could | you | help | me | with | something?", "Labas! | Ar galėtumėte | Jūs | padėti | man | — | kuo nors?", "Labas! Gal galėtumėte man padėti?", { flags: { 5: "With “help”, Lithuanian uses the instrumental kuo nors for “with something”." } })],
  pw_again: [t("Hi | again! | Do | you | have | time | for | my | photo book | now?", "Sveiki | dar kartą! | Ar | Jūs | turite | laiko | — | mano | nuotraukų knygai | dabar?", "Sveiki dar kartą! Gal dabar turite laiko mano nuotraukų knygai?")],
  pw_book: [t("I'm | making | a | photo book | of | Maple Harbor | for | my | grandma.", "Aš | darau | — | nuotraukų knygą | apie | Maple Harborą | — | savo | močiutei.", "Močiutei darau nuotraukų knygą apie Maple Harborą.")],
  pw_list: [t("There are | twelve | things | on | my | list, | but | my | feet | are | so | tired!", "Yra | dvylika | dalykų | — | mano | sąraše, | bet | mano | pėdos | yra | taip | pavargusios!", "Mano sąraše – dvylika dalykų, bet kojos jau taip pavargo!")],
  pw_ask: [t("Could | you | take | the | photos | for | me?", "Ar galėtumėte | Jūs | padaryti | — | nuotraukas | už | mane?", "Gal galėtumėte nufotografuoti už mane?")],
  pw_thanks: [t("Oh, | thank you! | Here's | my | list.", "O, | ačiū! | Štai | mano | sąrašas.", "O, ačiū! Štai mano sąrašas.")],
  pw_how: [t("Find | each | thing, | take a photo | and | tell | me | what | it | is.", "Suraskite | kiekvieną | dalyką, | nufotografuokite | ir | pasakykite | man, | kas | tai | yra.", "Suraskite kiekvieną dalyką, nufotografuokite ir pasakykite man, kas tai.")],
  pw_fun: [t("Have fun!", "Smagiai praleiskite laiką!", "Smagaus pasivaikščiojimo!")],
  pw_later: [t("No problem! | I'll be | right here.", "Nieko tokio! | Aš būsiu | čia pat.", "Nieko tokio! Aš būsiu čia pat.", { flags: { "2": "“Right” emphasizes the location in “right here” = čia pat." } })],
  pw_bye: [t("See you!", "Iki!", "Iki!")],

  // ---- while the walk is on (a tap on Hana opens the book) and after it
  pw_going: [t("How's it going? | Take your time!", "Kaip sekasi? | Neskubėkite!", "Kaip sekasi? Neskubėkite!")],
  pw_thanks_again: [t("Thanks | again | for | the | photos!", "Ačiū | dar kartą | už | — | nuotraukas!", "Dar kartą ačiū už nuotraukas!")],

  // ---- the finale: all twelve found, back at Hana
  pw_fin_1: [t("You | found | them | all? | Can | I | see?", "Jūs | radote | juos | visus? | Ar galiu | aš | pažiūrėti?", "Jūs radote viską? Galiu pažiūrėti?")],
  pw_a_here: [t("Sure! | Here you go.", "Žinoma! | Prašom.", "Žinoma! Prašom.")],
  pw_fin_2: [t("Wow, | these | are | great! | My | grandma | is going to love | them.", "Oho, | šios | yra | puikios! | Mano | močiutei | labai patiks | jos.", "Oho, kokios puikios! Močiutei labai patiks.", { flags: { 6: "“Is going to” marks the future. When “love” is about photos, it means to like them very much." } })],
  pw_fin_3: [t("Thank you | so much | for | your | help!", "Ačiū | labai | už | Jūsų | pagalbą!", "Labai ačiū už pagalbą!")],
  pw_a_welcome: [t("You're welcome! | It | was | fun.", "Prašom! | Tai | buvo | smagu.", "Prašom! Buvo smagu.")],
  pw_fin_bye: [t("Take care!", "Laikykitės!", "Viso gero!", { flags: { 0: "“Take care!” is a friendly goodbye: Laikykitės!" } })],

  // ---- the twelve things: the name (said by Hana when the photo is in) ...
  pw_n_lighthouse: [t("the | lighthouse", "— | švyturys", "švyturys")],
  pw_n_mailbox: [t("a | mailbox", "— | pašto dėžutė", "pašto dėžutė")],
  pw_n_food_truck: [t("a | food | truck", "— | maisto | furgonėlis", "maisto furgonėlis")],
  pw_n_fountain: [t("the | fountain", "— | fontanas", "fontanas")],
  pw_n_hydrant: [t("a | fire | hydrant", "— | gaisrinis | hidrantas", "gaisrinis hidrantas")],
  pw_n_pumpkin: [t("a | pumpkin", "— | moliūgas", "moliūgas")],
  pw_n_boat: [t("a | fishing | boat", "— | žvejų | laivelis", "žvejų laivelis")],
  pw_n_bus_stop: [t("a | bus | stop", "— | autobusų | stotelė", "autobusų stotelė")],
  pw_n_gazebo: [t("a | gazebo", "— | pavėsinė", "pavėsinė")],
  pw_n_umbrella: [t("a | beach | umbrella", "— | paplūdimio | skėtis", "paplūdimio skėtis")],
  pw_n_maple: [t("a | maple | tree", "— | klevo | medis", "klevas")],
  pw_n_trash_can: [t("a | trash | can", "— | šiukšlių | dėžė", "šiukšliadėžė")],

  // ---- ... and Hana's note on where to look (shown when the learner taps the thing's page)
  pw_w_lighthouse: [t("It's | on | the | island, | across | the | bay.", "Jis yra | — | — | saloje, | kitapus | — | įlankos.", "Jis saloje, kitapus įlankos.")],
  pw_w_mailbox: [t("Look | in front of | the | post office.", "Ieškokite | priešais | — | paštą.", "Ieškokite priešais paštą.")],
  pw_w_food_truck: [t("Look | in | the | square. | They | sell | lobster | rolls!", "Ieškokite | — | — | aikštėje. | Jie | parduoda | omarų | sumuštinius!", "Ieškokite aikštėje – ten parduoda sumuštinius su omarais!", { flags: { 7: "A “lobster roll” is lobster meat in a split bread roll." } })],
  pw_w_fountain: [t("Look | in | the | center | of | the | square.", "Ieškokite | — | — | centre | — | — | aikštės.", "Ieškokite aikštės centre.")],
  pw_w_hydrant: [t("Look | along | Main Street, | by | the | curb.", "Ieškokite | palei | Main Street gatvę, | prie | — | šaligatvio bortelio.", "Ieškokite palei Main Street gatvę, prie šaligatvio krašto.")],
  pw_w_pumpkin: [t("Look | by | the | shop | doors.", "Ieškokite | prie | — | parduotuvės | durų.", "Ieškokite prie parduotuvės durų.")],
  pw_w_boat: [t("Look | by | the | pier.", "Ieškokite | prie | — | prieplaukos.", "Ieškokite prie prieplaukos.")],
  pw_w_bus_stop: [t("Look | on | Oak Avenue, | by | the | gym.", "Ieškokite | — | Oak Avenue alėjoje, | prie | — | sporto klubo.", "Ieškokite Oak Avenue alėjoje, prie sporto klubo.")],
  pw_w_gazebo: [t("Look | in | the | square.", "Ieškokite | — | — | aikštėje.", "Ieškokite aikštėje.")],
  pw_w_umbrella: [t("Look | on | the | beach.", "Ieškokite | — | — | paplūdimyje.", "Ieškokite paplūdimyje.")],
  pw_w_maple: [t("Look for | red | leaves. | There are | lots!", "Ieškokite | raudonų | lapų. | Yra | daug!", "Ieškokite raudonų lapų – jų daug!")],
  pw_w_trash_can: [t("Look | next to | a | bench.", "Ieškokite | šalia | — | suoliuko.", "Ieškokite šalia suoliuko.")],
};

/** The learner's lines in the chat (the hints). */
export const PHOTO_WALK_HINTS = {
  help: { lt: "Atsakyti Hanai", items: [
    { id: "h_sure", s: t("Sure, | I'd love to!", "Žinoma, | mielai!", "Žinoma, mielai!") },
    { id: "h_what", s: t("Sure! | What | do I do?", "Žinoma! | Ką | man daryti?", "Žinoma! Ką man daryti?") },
    { id: "h_later", s: t("Maybe | later.", "Gal | vėliau.", "Gal vėliau.") },
  ] },
};

/** What the learner may say in the chat (patterns as in the other situations: lower case, contractions written out). */
export const PHOTO_WALK_INTENTS = {
  help_yes: { patterns: [
    "(sure | yes | yeah | ok | okay | of course) [i would love to | i'd love to | i can | no problem] #h:h_sure",
    "(sure | yes | ok | okay) what do i (do | have to do) #h:h_what",
    "i would love to", "i can help [you]", "happy to help", "no problem", "what do i (do | have to do)",
  ] },
  help_later: { patterns: [
    "(maybe | perhaps) later #h:h_later", "not (now | right now | today)", "no thanks", "no thank you", "sorry i am busy", "later",
  ] },
};

/** The finale's learner lines: what else they may say (lower case, no punctuation), for the speech match. */
export const PHOTO_WALK_ACCEPT: Record<string, string[]> = {
  pw_a_here: ["sure here you go", "sure hear you go", "here you go", "here you are", "here it is", "here they are", "sure", "of course", "yes"],
  pw_a_welcome: ["you're welcome it was fun", "you're welcome", "you are welcome", "it was fun", "no problem", "my pleasure", "anytime"],
};

/** The twelve things, in the book's order. `say`: the names the speech match takes (after "it's / that's / a / an /
 *  the", which it drops); `icon`: the page's picture until there is a photo. `near`: how close (m) the learner must be
 *  (a big thing can be photographed from further off). */
export const PHOTO_THINGS = [
  { id: "lighthouse", icon: "🗼", near: 80, say: ["lighthouse", "light house"] },
  { id: "mailbox", icon: "📮", near: 14, say: ["mailbox", "mail box", "post box", "postbox", "letter box"] },
  { id: "food_truck", icon: "🚚", near: 18, say: ["food truck", "lobster truck", "food cart", "truck"] },
  { id: "fountain", icon: "⛲", near: 22, say: ["fountain"] },
  { id: "hydrant", icon: "🧯", near: 10, say: ["fire hydrant", "hydrant", "fire plug"] },
  { id: "pumpkin", icon: "🎃", near: 9, say: ["pumpkin", "pumpkins"] },
  { id: "boat", icon: "⛵", near: 32, say: ["fishing boat", "boat", "lobster boat", "fishing boats", "boats"] },
  { id: "bus_stop", icon: "🚏", near: 16, say: ["bus stop", "bus shelter", "bus station"] },
  { id: "gazebo", icon: "🛖", near: 22, say: ["gazebo", "bandstand"] },
  { id: "umbrella", icon: "⛱️", near: 16, say: ["beach umbrella", "umbrella", "sun umbrella", "parasol"] },
  { id: "maple", icon: "🍁", near: 18, say: ["maple tree", "maple", "tree", "maple trees"] },
  { id: "trash_can", icon: "🗑️", near: 10, say: ["trash can", "garbage can", "trash bin", "garbage bin", "trashcan"] },
] as const;

const L = (en: string, lt: string) => ({ en, lt });

// Card labels, accusatives after „į“, genitives after „prie“, and persistent location clues.
// Repeated subjects share clues that apply at their town positions.
export const PHOTO_TARGET_NAMES = {
  lighthouse: {
    name: L("Lighthouse", "Švyturys"), aim: L("the lighthouse", "švyturį"), at: L("the lighthouse", "švyturio"),
    where: L("Look for the lighthouse on the island across the bay.", "Ieškok švyturio saloje, už įlankos."),
  },
  mailbox: {
    name: L("Blue mailbox", "Mėlyna pašto dėžutė"), aim: L("the blue mailbox", "mėlyną pašto dėžutę"), at: L("the blue mailbox", "mėlynos pašto dėžutės"),
    where: L("Look for the blue mailbox in front of the U.S. Post Office.", "Ieškok mėlynos pašto dėžutės priešais JAV paštą."),
  },
  food_truck: {
    name: L("Food truck", "Maisto furgonėlis"), aim: L("the food truck", "maisto furgonėlį"), at: L("the food truck", "maisto furgonėlio"),
    where: L("Look for the food truck in the square, near the fountain.", "Ieškok maisto furgonėlio aikštėje, netoli fontano."),
  },
  fountain: {
    name: L("Fountain", "Fontanas"), aim: L("the fountain", "fontaną"), at: L("the fountain", "fontano"),
    where: L("Look for the fountain in the middle of the square.", "Ieškok fontano aikštės viduryje."),
  },
  hydrant: {
    name: L("Fire hydrant", "Gaisrinis hidrantas"), aim: L("the fire hydrant", "gaisrinį hidrantą"), at: L("the fire hydrant", "gaisrinio hidranto"),
    where: L("Look for a fire hydrant by the curb.", "Ieškok gaisrinio hidranto prie gatvės bortelio."),
  },
  pumpkin: {
    name: L("Pumpkin", "Moliūgas"), aim: L("the pumpkin", "moliūgą"), at: L("the pumpkin", "moliūgo"),
    where: L("Look for a pumpkin by a doorway or at the market.", "Ieškok moliūgo prie durų arba turguje."),
  },
  boat: {
    name: L("Fishing boat", "Žvejų laivelis"), aim: L("the fishing boat", "žvejų laivelį"), at: L("the fishing boat", "žvejų laivelio"),
    where: L("Look for a fishing boat in the bay, near the shore.", "Ieškok žvejų laivelio įlankoje, netoli kranto."),
  },
  bus_stop: {
    name: L("Bus stop", "Autobusų stotelė"), aim: L("the bus stop", "autobusų stotelę"), at: L("the bus stop", "autobusų stotelės"),
    where: L("Look for the bus stop on Oak Avenue, by the gym.", "Ieškok autobusų stotelės Oak Avenue alėjoje, prie sporto klubo."),
  },
  gazebo: {
    name: L("Gazebo", "Pavėsinė"), aim: L("the gazebo", "pavėsinę"), at: L("the gazebo", "pavėsinės"),
    where: L("Look for the gazebo in the square, beside the fountain.", "Ieškok pavėsinės aikštėje, šalia fontano."),
  },
  umbrella: {
    name: L("Beach umbrella", "Paplūdimio skėtis"), aim: L("the beach umbrella", "paplūdimio skėtį"), at: L("the beach umbrella", "paplūdimio skėčio"),
    where: L("Look for a beach umbrella on the sand by the bay.", "Ieškok paplūdimio skėčio ant smėlio prie įlankos."),
  },
  maple: {
    name: L("Maple tree", "Klevas"), aim: L("the maple tree", "klevą"), at: L("the maple tree", "klevo"),
    where: L("Look for a maple tree with red leaves by a street or in the park.", "Ieškok klevo su raudonais lapais prie gatvės arba parke."),
  },
  trash_can: {
    name: L("Trash can", "Šiukšliadėžė"), aim: L("the trash can", "šiukšliadėžę"), at: L("the trash can", "šiukšliadėžės"),
    where: L("Look for a trash can by the sidewalk.", "Ieškok šiukšliadėžės prie šaligatvio."),
  },
} as const;

export const PHOTO_GUIDANCE = {
  far: L("Too far. Move closer.", "Per toli – prieik arčiau"),
  aim: (name: { en: string; lt: string }) => L(`Aim the camera at ${name.en}`, `Nukreipk kamerą į ${name.lt}`),
  ready: L("Good! Press 📷", "Gerai! Spausk 📷"),
  partial: (name: { en: string; lt: string }) => L(`You can photograph part of ${name.en}.`, `Gali fotografuoti ir ${name.lt} dalį.`),
  shutter: L("Take photo", "Fotografuoti"),
  shutterKey: L("Take photo (C)", "Fotografuoti (C)"),
  standKey: (name: { en: string; lt: string }) => L(`Press E to stand up, then walk to ${name.en}.`, `Spausk E, kad atsistotum, ir eik prie ${name.lt}.`),
  seated: (name: { en: string; lt: string }) => L(`Stand up and walk to ${name.en}.`, `Atsistok ir eik prie ${name.lt}.`),
  blocked: L("Something is in the way. Try moving to the side.", "Vaizdą kažkas užstoja – paeik į šoną"),
  outside: L("Head back outside to take photos.", "Išeik į lauką, kad galėtum fotografuoti"),
  unavailable: L("Get out to take photos.", "Išlipk, kad galėtum fotografuoti"),
  swimming: L("Go ashore to take photos.", "Išlipk į krantą, kad galėtum fotografuoti"),
  waiting: L("Wait a moment to take photos.", "Palauk akimirką, tada fotografuok"),
  finish: L("Bring the photo book back to Hana.", "Nunešk nuotraukų knygą Hanai"),
  guide: L("Guide me", "Nuvesk mane"),
  help: L("Photo walk help", "Fotografavimo žygio pagalba"),
  intro: L("Photograph 12 finds and name them in English.", "Nufotografuok 12 radinių ir įvardyk juos angliškai."),
  talkTo: (name: string) => L(`Talk to ${name}`, `Kalbėti · ${name}`),
  dismiss: L("Got it!", "Supratau!"),
  next: L("Continue the photo walk", "Tęsti fotografavimą"),
} as const;

/** The interface (Lithuanian). */
export const PHOTO_WALK_UI = {
  book: "Hanos nuotraukų knyga",
  open: "Atversti knygą",
  shoot: "Fotografuoti",
  whatIsIt: "Kas tai?",
  sayOrPick: "Pasakyk arba pasirink",
  wrong: "Ne visai – pabandyk dar kartą",
  got: "Puiku! Nuotrauka knygoje.",
  found: (n: number, of: number) => `Rasta: ${n} iš ${of}`,
  where: "Kur ieškoti?",
  pause: "Pristabdyti",
  paused: "Knyga palauks. Ją rasi telefone.",
  resume: "Tęsti fotografavimą",
  quit: "Baigti",
  quitAsk: "Baigti fotografavimą? Rastos nuotraukos liks knygoje.",
  quitYes: "Baigti",
  quitNo: "Ne, tęsti",
  close: "Užverti",
  allFound: "Visi 12! Nunešk knygą Hanai.",
  done: "Knyga baigta – ačiū!",
  phone: "Hanos knyga",
} as const;
