// The photo walk in Puerto Colibrí (batch 5, item 5; words by Claude, 23 Nov 2026). Renata, a young tourist from
// Mexico City with a big camera, stands on avenida Juárez by Información Turística. She is making a photo album of
// Puerto Colibrí for her grandma, and her feet hurt: will the learner take the twelve photos for her? She says tú (a
// tourist of the learner's age, informal; the Spain variety too). Optional, only for those who accept (x12-album).
// Lines `pw_<id>`; the twelve things `pw_n_<thing>` (the name) and `pw_w_<thing>` (Renata's note on where to look).
// `pw_a_…` are the learner's own lines in the finale.

import type { SentSrc } from "@/content/types";
import { t } from "@/content/dsl";

export const PHOTO_WALK_SITUATION = "x12-album";
export const PHOTO_WALK_NPC = "renata";

const F_ZOCALO = "zócalo: a Mexican town's main square.";
const F_TIANGUIS = "tianguis: an open-air street market (Mexico).";

export const PHOTO_WALK_META = {
  title: { en: "Un álbum de fotos", lt: "A photo album" },
  topic: { en: "Con una turista", lt: "With a tourist" },
  goal: "Chat with Renata and help her: take photos of twelve things around town and say what each one is.",
  intro: "Renata, a tourist from Mexico City with a big camera, is standing by Información Turística and looking around as if she has lost something.",
  mission: [{ step: "help", lt: "Say if you'll help Renata" }],
  suggest: "Answer Renata",
} as const;

export const PHOTO_WALK_LINES: Record<string, SentSrc[]> = {
  // ---- the chat (x12-album)
  pw_greet: [t("¡Hola! | ¿Me | ayudas | con | algo?", "Hi! | Me | you-help | with | something?", "Hi! Can you help me with something?")],
  pw_again: [t("¡Hola | otra vez! | ¿Ya | tienes | tiempo | para | mi | álbum?", "Hi | again! | Already | you-have | time | for | my | album?", "Hi again! Do you have time for my album now?")],
  pw_book: [t("Estoy | haciendo | un | álbum | de | fotos | de | Puerto Colibrí | para | mi | abuela.", "I-am | making | an | album | of | photos | of | Puerto Colibrí | for | my | grandma.", "I'm making a photo album of Puerto Colibrí for my grandma.")],
  pw_list: [t("Tengo | una | lista | de | doce | cosas, | ¡pero | ya | me | duelen | los | pies!", "I-have | a | list | of | twelve | things, | but | already | to-me | they-hurt | the | feet!", "I have a list of twelve things, but my feet already hurt!",
    { flags: { 9: "doler works like gustar: los pies me duelen, my feet hurt (to me)." } })],
  pw_ask: [t("¿Me | ayudas | a | tomar | las | fotos?", "Me | you-help | to | take | the | photos?", "Can you help me take the photos?",
    { spain: t("¿Me | ayudas | a | hacer | las | fotos?", "Me | you-help | to | make | the | photos?", "Can you help me take the photos?", { flags: { 3: "hacer fotos: to take photos (Spain; tomar fotos in Mexico)." } }) })],
  pw_thanks: [t("¡Ay, | gracias! | Aquí | está | mi | lista.", "Oh, | thanks! | Here | is | my | list.", "Oh, thank you! Here's my list.")],
  pw_how: [t("Busca | cada | cosa, | tómale | una | foto | y | dime | qué | es.", "Look-for | each | thing, | take-of-it | a | photo | and | tell-me | what | it-is.", "Find each thing, take a photo of it and tell me what it is.",
    { flags: { 3: "tómale = toma + le: take (a photo) of it." },
      spain: t("Busca | cada | cosa, | hazle | una | foto | y | dime | qué | es.", "Look-for | each | thing, | make-of-it | a | photo | and | tell-me | what | it-is.", "Find each thing, take a photo of it and tell me what it is.", { flags: { 3: "hazle = haz + le: take (a photo) of it; Spain says hacer una foto." } }) })],
  pw_fun: [t("¡Que te diviertas!", "Have fun!", "Have fun!", { flags: { 0: "diviertas: subjunctive of divertirse; que + subjunctive makes a wish." } })],
  pw_later: [t("¡No hay problema! | Aquí | te | espero.", "No problem! | Here | you | I-wait-for.", "No problem! I'll wait for you here.",
    { flags: { 0: "No hay problema literally means “there is no problem.”" } })],
  pw_bye: [t("¡Nos vemos!", "We-see-each-other!", "See you!")],

  // ---- while the walk is on (a tap on Renata opens the album) and after it
  pw_going: [t("¿Cómo vas? | ¡Sin | prisa!", "How's it going? | Without | hurry!", "How's it going? Take your time!", { flags: { 0: "¿Cómo vas?: how's it going (for you)?" } })],
  pw_thanks_again: [t("¡Gracias | otra vez | por | las | fotos!", "Thanks | again | for | the | photos!", "Thanks again for the photos!")],

  // ---- the finale: all twelve found, back at Renata
  pw_fin_1: [t("¿Ya | las | encontraste | todas? | ¿A ver?", "Already | them | you-found | all? | Let's see?", "Did you find them all? Let me see!",
    { spain: t("¿Ya | las | has encontrado | todas? | ¿A ver?", "Already | them | you have found | all? | Let's see?", "Did you find them all? Let me see!") })],
  pw_a_here: [t("¡Claro! | Aquí tienes.", "Sure! | Here you go.", "Sure! Here you go.",
    { flags: { 1: "Aquí tienes is what you say when handing something over." } })],
  pw_fin_2: [t("¡Ay, | qué | bonitas! | A | mi | abuela | le | van a encantar.", "Oh, | how | pretty! | To | my | grandma | to-her | they're going to delight.", "Oh, they're so pretty! My grandma is going to love them.",
    { flags: { 6: "le repeats a mi abuela: to her.", 7: "encantar works like gustar: they will delight her." },
      neutral: t("¡Qué | bonitas! | A | mi | abuela | le | van a encantar.", "How | pretty! | To | my | grandma | to-her | they're going to delight.", "They're so pretty! My grandma is going to love them.", { flags: { 5: "le repeats a mi abuela: to her.", 6: "encantar works like gustar: they will delight her." } }) })],
  pw_fin_3: [t("¡Mil | gracias | por | tu | ayuda!", "Thousand | thanks | for | your | help!", "Thanks a million for your help!")],
  pw_a_welcome: [t("¡De nada! | Fue | muy | divertido.", "You're welcome! | It-was | very | fun.", "You're welcome! It was a lot of fun.",
    { flags: { 0: "De nada is a reply to thanks." } })],
  pw_fin_bye: [t("¡Cuídate!", "Take-care-of-yourself!", "Take care!")],

  // ---- the twelve things: the name (said by Renata when the photo is in) ...
  pw_n_lighthouse: [t("el | faro", "the | lighthouse", "the lighthouse")],
  pw_n_mailbox: [t("el | buzón", "the | mailbox", "the mailbox")],
  pw_n_pinata: [t("una | piñata", "a | piñata", "a piñata")],
  pw_n_kiosco: [t("el | kiosco", "the | bandstand", "the bandstand", { flags: { 1: "kiosco: the bandstand in the middle of a Mexican main square." } })],
  pw_n_colectivo: [t("un | colectivo", "a | shared-minibus", "a colectivo (a shared minibus)", { flags: { 1: "colectivo: a minibus on a fixed route that picks people up anywhere along it." } })],
  pw_n_hammock: [t("una | hamaca", "a | hammock", "a hammock")],
  pw_n_palapa: [t("una | palapa", "a | palm-roof-shelter", "a palapa (a shelter with a palm-leaf roof)")],
  pw_n_elotes: [t("un | carrito | de | elotes", "a | cart | of | corn-cobs", "an elote cart (corn on the cob)", { flags: { 3: "elote: corn on the cob (Mexico)." } })],
  pw_n_lancha: [t("una | lancha", "a | motorboat", "a motorboat")],
  pw_n_palm: [t("una | palmera", "a | palm-tree", "a palm tree")],
  pw_n_papel: [t("el | papel picado", "the | cut-paper-banners", "papel picado (cut-paper banners)")],
  pw_n_temple: [t("el | templo", "the | temple", "the temple")],

  // ---- ... and Renata's note on where to look (shown when the learner taps the thing's page)
  pw_w_lighthouse: [t("Está | en | las | rocas, | al | final | del | malecón.", "It-is | on | the | rocks, | at-the | end | of-the | seafront.", "It's on the rocks at the end of the malecón.", { flags: { 7: "malecón: the seafront promenade." } })],
  pw_w_mailbox: [t("Búscalo | frente al | correo.", "Look-for-it | in-front-of-the | post-office.", "Look in front of the post office.",
    { spain: t("Búscalo | frente a | Correos.", "Look-for-it | in-front-of | Post-Office.", "Look in front of the post office.") })],
  pw_w_pinata: [t("Búscala | en | el | tianguis | del | zócalo.", "Look-for-it | at | the | street-market | of-the | main-square.", "Look at the tianguis in the zócalo.", { flags: { 3: F_TIANGUIS, 5: F_ZOCALO } })],
  pw_w_kiosco: [t("Está | en | medio | del | zócalo.", "It-is | in | middle | of-the | main-square.", "It's in the middle of the zócalo.", { flags: { 4: F_ZOCALO } })],
  pw_w_colectivo: [t("Búscalo | en | la | calle Hidalgo.", "Look-for-it | on | — | Hidalgo Street.", "Look on Calle Hidalgo.")],
  pw_w_hammock: [t("Búscala | en | la | playa, | entre | dos | palmeras.", "Look-for-it | on | the | beach, | between | two | palm-trees.", "Look on the beach, between two palm trees.")],
  pw_w_palapa: [t("Hay | muchas | en | la | playa.", "There-are | many | on | the | beach.", "There are lots on the beach.")],
  pw_w_elotes: [t("Búscalo | en | el | zócalo.", "Look-for-it | in | the | main-square.", "Look in the zócalo.", { flags: { 3: F_ZOCALO } })],
  pw_w_lancha: [t("Búscala | junto al | muelle.", "Look-for-it | next-to-the | pier.", "Look next to the pier.")],
  pw_w_palm: [t("¡Hay | palmeras | por todos lados!", "There-are | palm-trees | everywhere!", "There are palm trees everywhere!",
    { spain: t("¡Hay | palmeras | por todas partes!", "There-are | palm-trees | everywhere!", "There are palm trees everywhere!") })],
  pw_w_papel: [t("Mira | arriba, | en | el | zócalo.", "Look | up, | in | the | main-square.", "Look up, in the zócalo.", { flags: { 4: F_ZOCALO } })],
  pw_w_temple: [t("Está | en | las | ruinas, | después de | la | playa.", "It-is | at | the | ruins, | past | the | beach.", "It's at the ruins, past the beach.")],
};

/** The learner's lines in the chat (the hints). The learner says tú to Renata. */
export const PHOTO_WALK_HINTS = {
  help: { lt: "Answer Renata", items: [
    { id: "h_sure", s: t("¡Claro, | con gusto!", "Sure, | with pleasure!", "Sure, I'd be glad to!") },
    { id: "h_what", s: t("¡Claro! | ¿Qué | tengo que | hacer?", "Sure! | What | I-have-to | do?", "Sure! What do I have to do?") },
    { id: "h_later", s: t("Tal vez | luego.", "Maybe | later.", "Maybe later.") },
  ] },
};

export const PHOTO_WALK_INTENTS = {
  help_yes: { patterns: [
    "(claro | si | sale | va | ok | por supuesto) [con gusto | te ayudo] #h:h_sure",
    "(claro | si | ok) que tengo que hacer #h:h_what",
    "con gusto", "te ayudo", "si te ayudo", "que tengo que hacer", "que hago",
  ] },
  help_later: { patterns: [
    "(tal vez | quizas | quiza | a lo mejor) (luego | despues | mas tarde) #h:h_later", "(ahorita | ahora) no [puedo]",
    "no gracias", "luego", "mas tarde", "despues",
  ] },
};

/** The finale's learner lines: what else they may say (lower case, no punctuation, accents as written). */
export const PHOTO_WALK_ACCEPT: Record<string, string[]> = {
  pw_a_here: ["claro aquí tiene", "claro aquí tienes", "aquí tienes", "claro", "sí claro", "aquí están", "toma", "ten", "mira"],
  pw_a_welcome: ["de nada fue muy divertido", "de nada", "fue muy divertido", "fue divertido", "con gusto", "no hay de qué", "un placer"],
};

/** The twelve things, in the album's order (`say`: the names the speech match takes, after "es / eso es / mira / un /
 *  una / el / la", which it drops). */
export const PHOTO_THINGS = [
  { id: "lighthouse", icon: "🗼", near: 70, say: ["faro"] },
  { id: "mailbox", icon: "📮", near: 14, say: ["buzón", "buzon", "buzón de correos"] },
  { id: "pinata", icon: "🪅", near: 10, say: ["piñata", "pinata", "piñatas"] },
  { id: "kiosco", icon: "🎪", near: 22, say: ["kiosco", "quiosco", "kiosko"] },
  { id: "colectivo", icon: "🚐", near: 15, say: ["colectivo", "combi", "microbús", "microbus"] },
  { id: "hammock", icon: "🏝️", near: 10, say: ["hamaca"] },
  { id: "palapa", icon: "🛖", near: 14, say: ["palapa", "palapas"] },
  { id: "elotes", icon: "🌽", near: 10, say: ["carrito de elotes", "elotes", "elote", "carrito", "carrito de esquites"] },
  { id: "lancha", icon: "🚤", near: 25, say: ["lancha", "bote", "barca", "barco"] },
  { id: "palm", icon: "🌴", near: 12, say: ["palmera", "palma", "palmeras"] },
  { id: "papel", icon: "🎏", near: 18, say: ["papel picado", "banderitas", "papel"] },
  { id: "temple", icon: "🛕", near: 40, say: ["templo", "pirámide", "piramide", "templo maya"] },
] as const;

const L = (en: string, lt: string, es: string) => ({ en, lt, es });
type Copy = ReturnType<typeof L>;

// Use the helper-language cases that fit the finder prompts.
export const PHOTO_TARGET_NAMES = {
  lighthouse: {
    target: "El faro", name: L("Lighthouse", "Švyturys", "El faro"),
    aim: L("the lighthouse", "švyturį", "el faro"), at: L("the lighthouse", "švyturio", "el faro"),
    where: L("Look for the lighthouse on the rocks off the east end of the waterfront promenade.", "Ieškok švyturio ant uolų jūroje, ties rytiniu promenados galu.", "Busca el faro en las rocas frente al extremo este del malecón."),
  },
  mailbox: {
    target: "El buzón", name: L("Mailbox", "Pašto dėžutė", "El buzón"),
    aim: L("the mailbox", "pašto dėžutę", "el buzón"), at: L("the mailbox", "pašto dėžutės", "el buzón"),
    where: L("Look for the pink mailbox in front of the post office.", "Ieškok rožinės pašto dėžutės priešais paštą.", "Busca el buzón rosa frente a Correos de México."),
  },
  pinata: {
    target: "La piñata", name: L("Piñata", "Pinjata", "La piñata"),
    aim: L("the piñata", "pinjatą", "la piñata"), at: L("the piñata", "pinjatos", "la piñata"),
    where: L("Look for the piñata at the street market stall on the north side of the main square.", "Ieškok pinjatos lauko turgaus prekystalyje šiaurinėje centrinės aikštės pusėje.", "Busca la piñata en el puesto de piñatas del tianguis, al norte del zócalo."),
  },
  kiosco: {
    target: "El kiosco", name: L("Bandstand", "Pavėsinė", "El kiosco"),
    aim: L("the bandstand", "pavėsinę", "el kiosco"), at: L("the bandstand", "pavėsinės", "el kiosco"),
    where: L("Look for the bandstand in the middle of the main square.", "Ieškok pavėsinės centrinės aikštės viduryje.", "Busca el kiosco en medio del zócalo."),
  },
  colectivo: {
    target: "El colectivo", name: L("Shared minibus", "Maršrutinis mikroautobusas", "El colectivo"),
    aim: L("the shared minibus", "maršrutinį mikroautobusą", "el colectivo"), at: L("the shared minibus", "maršrutinio mikroautobuso", "el colectivo"),
    where: L("Watch for a white shared minibus with a colored stripe on Calle Hidalgo.", "Calle Hidalgo gatvėje dairykis balto maršrutinio mikroautobuso su spalvota juosta.", "Busca un colectivo blanco con una franja de color en la calle Hidalgo."),
  },
  hammock: {
    target: "La hamaca", name: L("Hammock", "Hamakas", "La hamaca"),
    aim: L("the hammock", "hamaką", "la hamaca"), at: L("the hammock", "hamako", "la hamaca"),
    where: L("Look for the hammock between two palm trees on the beach.", "Ieškok hamako paplūdimyje tarp dviejų palmių.", "Busca la hamaca entre dos palmeras en la playa."),
  },
  palapa: {
    target: "La palapa", name: L("Palm-roof shelter", "Pavėsinė su palmių lapų stogu", "La palapa"),
    aim: L("the palm-roof shelter", "pavėsinę su palmių lapų stogu", "la palapa"), at: L("the palm-roof shelter", "pavėsinės su palmių lapų stogu", "la palapa"),
    where: L("Look for a palm-roof shelter on the sand by the waterfront promenade.", "Ieškok pavėsinės su palmių lapų stogu ant smėlio šalia promenados.", "Busca una palapa en la arena, junto al malecón."),
  },
  elotes: {
    target: "El carrito de elotes", name: L("Elote cart", "Kukurūzų vežimėlis", "El carrito de elotes"),
    aim: L("the elote cart", "kukurūzų vežimėlį", "el carrito de elotes"), at: L("the elote cart", "kukurūzų vežimėlio", "el carrito de elotes"),
    where: L("Look for the elote cart by the benches on the Avenida Juárez side of the main square.", "Ieškok kukurūzų vežimėlio prie suoliukų toje aikštės pusėje, kuri ribojasi su Avenida Juárez.", "Busca el carrito de elotes y esquites junto a las bancas del zócalo, del lado de la avenida Juárez."),
  },
  lancha: {
    target: "La lancha", name: L("Motorboat", "Motorinė valtis", "La lancha"),
    aim: L("the motorboat", "motorinę valtį", "la lancha"), at: L("the motorboat", "motorinės valties", "la lancha"),
    where: L("Look for a motorboat in the water near shore or on the sand.", "Ieškok motorinės valties vandenyje prie kranto arba ant smėlio.", "Busca una lancha en el agua cerca de la orilla o en la arena."),
  },
  palm: {
    target: "La palmera", name: L("Palm tree", "Palmė", "La palmera"),
    aim: L("the palm tree", "palmę", "la palmera"), at: L("the palm tree", "palmės", "la palmera"),
    where: L("Look for a palm tree in the main square, along Avenida Juárez, or on the beach.", "Ieškok palmės centrinėje aikštėje, palei Avenida Juárez arba paplūdimyje.", "Busca una palmera en el zócalo, en la avenida Juárez o en la playa."),
  },
  papel: {
    target: "El papel picado", name: L("Cut-paper banners", "Karpytos popierinės vėliavėlės", "El papel picado"),
    aim: L("the cut-paper banners", "karpytas popierines vėliavėles", "el papel picado"), at: L("the cut-paper banners", "karpytų popierinių vėliavėlių", "el papel picado"),
    where: L("Look up in the main square. The cut-paper banners hang around the bandstand.", "Centrinėje aikštėje pakelk akis. Aplink pavėsinę kabo karpytos popierinės vėliavėlės.", "Alza la vista en el zócalo. El papel picado cuelga alrededor del kiosco."),
  },
  temple: {
    target: "El templo", name: L("Temple", "Šventykla", "El templo"),
    aim: L("the temple", "šventyklą", "el templo"), at: L("the temple", "šventyklos", "el templo"),
    where: L("Look for the Maya temple at the ruins past the west end of the beach.", "Ieškok majų šventyklos griuvėsiuose už vakarinio paplūdimio galo.", "Busca el templo maya en las ruinas, más allá del extremo oeste de la playa."),
  },
} as const;

export const PHOTO_GUIDANCE = {
  far: L("Too far. Move closer.", "Per toli. Prieik arčiau.", "Estás muy lejos. Acércate."),
  ready: L("Good! Press 📷", "Gerai! Spausk 📷", "¡Bien! Presiona 📷"),
  shutter: L("Take photo", "Fotografuoti", "Tomar foto"),
  shutterKey: L("Take photo (C)", "Fotografuoti (C)", "Tomar foto (C)"),
  blocked: L("Something is in the way. Try moving to the side.", "Kažkas užstoja vaizdą. Paeik į šoną.", "Algo tapa la vista. Muévete hacia un lado."),
  outside: L("Head back outside to take photos.", "Išeik į lauką, kad galėtum fotografuoti.", "Sal para tomar fotos."),
  unavailable: L("Get out to take photos.", "Išlipk, kad galėtum fotografuoti.", "Bájate para tomar fotos."),
  swimming: L("Go ashore to take photos.", "Išlipk į krantą, kad galėtum fotografuoti.", "Sal a la orilla para tomar fotos."),
  waiting: L("Wait a moment to take photos.", "Palauk akimirką, tada fotografuok.", "Espera un momento para tomar fotos."),
  finish: L("Bring the photo album back to Renata.", "Nunešk nuotraukų albumą Renatai.", "Llévale el álbum de fotos a Renata."),
  guide: L("Guide me", "Nuvesk mane", "Guíame"),
  help: L("Photo walk help", "Fotografavimo pagalba", "Ayuda para tomar fotos"),
  intro: L("Photograph 12 things and name them in Spanish.", "Nufotografuok 12 dalykų ir pasakyk, kaip jie vadinasi ispaniškai.", "Toma fotos de 12 cosas y di cómo se llaman en español."),
  dismiss: L("Got it!", "Supratau!", "¡Entendido!"),
  next: L("Continue the photo walk", "Tęsti fotografavimą", "Seguir tomando fotos"),
  aim: (name: Copy) => L(`Aim the camera at ${name.en}.`, `Nukreipk fotoaparatą į ${name.lt}.`, `Apunta la cámara hacia ${name.es}.`),
  partial: (name: Copy) => L(`You can photograph part of ${name.en}.`, `Gali nufotografuoti ir ${name.lt} dalį.`, `Puedes fotografiar solo una parte ${name.es.startsWith("el ") ? `del ${name.es.slice(3)}` : `de ${name.es}`}.`),
  standKey: (name: Copy) => L(`Press E to stand up, then walk to ${name.en}.`, `Spausk E, kad atsistotum, ir eik prie ${name.lt}.`, `Presiona E para levantarte y acércate ${name.es.startsWith("el ") ? `al ${name.es.slice(3)}` : `a ${name.es}`}.`),
  seated: (name: Copy) => L(`Stand up and walk to ${name.en}.`, `Atsistok ir eik prie ${name.lt}.`, `Levántate y acércate ${name.es.startsWith("el ") ? `al ${name.es.slice(3)}` : `a ${name.es}`}.`),
  talkTo: (name: string) => L(`Talk to ${name}`, `Kalbėti · ${name}`, `Hablar con ${name}`),
} as const;

export const PHOTO_WALK_UI = {
  book: "Renatos nuotraukų albumas",
  open: "Atversti albumą",
  shoot: "Fotografuoti",
  whatIsIt: "Kas tai?",
  sayOrPick: "Pasakykite arba pasirinkite",
  wrong: "Ne visai – pabandykite dar kartą",
  got: "Puiku! Nuotrauka albume.",
  found: "Rasta: {n} iš {of}",
  where: "Kur ieškoti?",
  pause: "Pristabdyti",
  paused: "Albumas palauks. Jį rasite telefone.",
  resume: "Tęsti fotografavimą",
  quit: "Baigti",
  quitAsk: "Baigti fotografavimą? Nuotraukos liks albume.",
  quitYes: "Baigti",
  quitNo: "Ne, tęsti",
  close: "Užverti",
  allFound: "Visi 12! Nuneškite albumą Renatai.",
  done: "Albumas baigtas – ačiū!",
  phone: "Renatos albumas",
} as const;
