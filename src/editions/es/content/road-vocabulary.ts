import { EDITION } from "@/edition";
import type { WordKind } from "@/game/road/wordKinds";

export const ROAD_FUNCTION_WORDS = new Set("a al de del el la las lo los un una unos unas y e o u en con sin por para que se me te le les nos su sus mi mis tu tus es soy son ser está están estoy hay he ha han era fue como muy más menos no sí yo tú él ella usted ustedes nosotros ellos este esta esto ese esa eso aquí ahí".split(" "));

const social = new Set("hola|buenas|buen día|buenos días|buenas tardes|buenas noches|adiós|hasta luego|nos vemos|gracias|muchas gracias|de nada|por favor|sí|no|claro|cómo no|con gusto|perfecto|excelente|está bien|muy bien|de acuerdo|qué bien|exacto|listo|adelante|permiso|con permiso|disculpe|perdón|órale|sale|vale".split("|"));
const determiner = /^(?:el|la|los|las|un|una|unos|unas|mi|mis|tu|tus|su|sus|este|esta|estos|estas|ese|esa|esos|esas|qué|otro|otra)$/u;
const adverb = /^(?:ahora|hoy|mañana|ayer|aquí|acá|ahí|allí|allá|luego|después|antes|siempre|nunca|todavía|también|tampoco|cerca|lejos|ya|bien|mal|despacio|derecho|recto)$/u;
const color = /^(?:blanc[oa]s?|negr[oa]s?|roj[oa]s?|amarill[oa]s?|verdes?|azul(?:es)?|gris(?:es)?|marrón|rosa|morad[oa]s?|café|naranja)$/u;
const number = /^(?:cero|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|trece|catorce|quince|dieci\w+|veinte|veinti\w+|treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa|cien|ciento|mil)(?: |$)/u;

export function classifyRoadWord(word: string, gap: boolean, previous: string): WordKind | undefined {
  if (social.has(word)) return { role: gap ? "interjection" : "social" };
  if (number.test(word)) return { role: "number" };
  if (color.test(word)) return { role: "adjective", topic: "color" };
  if (adverb.test(word) || /mente$/u.test(word)) return { role: "adverb" };
  if (/^(?:a|al|de|del|en|por|para|con|sin) /u.test(word)) return { role: "prepositional phrase" };
  if (/^(?:cómo|cuándo|dónde|adónde|cuánto|qué|quién) /u.test(word)) return { role: "question" };
  if (determiner.test(word.split(" ")[0]) && word.includes(" ")) return { role: "noun phrase" };
  if (determiner.test(previous) || /(?:ción|sión|dad|tud|umbre)(?:es)?$/u.test(word)) return { role: "noun" };
  if (/(?:ado|ido|able|ible|oso|osa|osos|osas)$/u.test(word)) return { role: "adjective" };
  if (/(?:ar|er|ir)$/u.test(word)) return { role: "infinitive" };
  if (/(?:ando|iendo)$/u.test(word)) return { role: "gerund" };
}

export const ROAD_SKIP = {
  words: new Set<string>(),
  // “¿El coche también?” refers back to something the other person just asked or offered.
  phrases: new Set(["pc-en-071", "pc-lt-071"]),
};

export const ROAD_COURTESY = new Set("sí|no|hola|gracias|bien|muy bien|claro|perfecto|listo|de acuerdo|bueno|oye|vale|ok|adiós|buenas|por favor|perdón|ándale|órale|qué|ajá".split("|"));

export const ROAD_NAMES = new Set("monterrey|cancún|londres|guadalajara|oaxaca|mérida|ciudad de méxico|puerto colibrí|houston|dallas|chicago|nueva york|los ángeles|miami|atlanta|toronto|montreal|vancouver|madrid|méxico|estados unidos|canadá|inglaterra|reino unido|irlanda|australia|texas|california|florida|tulum|playa del carmen|caribe|puerto morelos|cozumel|isla mujeres|holbox|bacalar|valladolid|yucatán|quintana roo".split("|"));

const contextualListo = new Set(EDITION.helper === "lt"
  ? ["štai", "prašom", "aišku", "gerai", "supratau", "viskas"]
  : ["there you go", "here you go", "got it", "okay", "ok"]);

export function needsRoadContext(word: string, topic: string | undefined, gloss: string) {
  // The handover and acknowledgment belong to their dialogue. Ready/Done and All set can stand alone.
  return (/^list[oa]s?$/u.test(word) || word === "ya está") && contextualListo.has(gloss)
    || topic === "size" && /^chic[oa]s?$/u.test(word)
    || topic === "color" && word === "café";
}

// Within each group, two boards could both answer at least one of the same cues.
// Groups can overlap: a reply can express agreement, approval, or acknowledgment.
const englishGlossClusters = [
  ["great", "perfect", "awesome", "wonderful", "excellent", "cool", "nice", "good", "very well",
    "so cool", "that's great", "sounds good"],
  ["okay", "ok", "all right", "very well", "fine", "it's fine", "good", "sure", "of course", "yes",
    "sounds good", "deal", "no problem", "got it", "uh huh", "perfect", "great", "excellent", "exactly", "that's right"],
  ["exactly", "right", "that's right", "that's it", "of course", "sure", "uh huh"],
  ["got it", "i understand", "now i see"],
  ["with pleasure", "sure", "of course", "no problem", "you're welcome", "it's fine"],
  ["go ahead", "sure", "of course", "all right", "okay"],
  ["all set", "ready", "okay", "all right", "got it", "deal"],
  ["that's great", "so exciting", "so cool", "what luck"],
  ["hi", "hi there", "hello", "hey", "good morning"],
  ["hi", "hi there", "hello", "hey", "good night"],
  ["hey", "what happened"],
  ["bye", "goodbye", "see you", "see you later", "good night", "take care", "take good care of yourself"],
  ["thanks", "thank you", "thank you very much", "thank you so very much"],
  ["sorry", "excuse me", "pardon"],
  ["good choice", "excellent choice"],
  ["how much is it", "how much does it cost", "how much do they cost"],
  ["what does it include", "what does it cover"],
  ["how much time", "how long does it take", "how much is it"],
  ["fifteen days", "two weeks"],
  ["my bag", "my wallet", "my backpack"],
  ["a bag", "a suitcase", "a backpack"],
  ["the presentation", "a conference"],
  ["go ahead", "come on in"],
  ["i'm a cook", "i'm a chef"],
];

export const ROAD_PHRASE_EQUIVALENTS: readonly (readonly string[])[] = [];
const lithuanianGlossClusters = [
  ["puiku", "šaunu", "nuostabu", "tobula", "puikiai", "gerai", "tinka", "labai gerai",
    "labai šaunu", "kaip gerai", "kaip smagu", "skamba gerai"],
  ["gerai", "labai gerai", "žinoma", "aišku", "supratau", "sutarta", "be abejo", "aha",
    "būtent", "taip", "puiku", "skamba gerai"],
  ["žinoma", "be abejo", "mielai", "prašom", "gerai", "labai gerai"],
  ["viskas paruošta", "pasiruošęs", "pasiruošusi", "gerai", "supratau", "sutarta"],
  ["kaip gerai", "kaip malonu", "labai malonu", "kaip smagu", "kaip pasisekė"],
  ["tiesa", "tavo tiesa", "teisingai", "būtent", "tikrai", "taip", "aha"],
  ["logiška", "turi prasmę"],
  ["suprantu", "supratau"],
  ["labas", "sveiki", "sveikas", "laba diena", "labas rytas"],
  ["iki", "viso gero", "iki pasimatymo", "labanakt", "saugok save", "saugokite save"],
  ["nėra už ką", "prašom", "mielai", "jokių problemų"],
  ["ačiū", "dėkui", "labai ačiū", "labai labai ačiū"],
  ["atsiprašau", "apgailestauju", "atleiskite"],
  ["geras pasirinkimas", "puikus pasirinkimas"],
  ["penkiolika dienų", "dvi savaitės"],
  ["kiek laiko", "kiek laiko užtrunka"],
  ["mano krepšys", "mano kuprinė"],
  ["krepšys", "kuprinė"],
  ["pristatymas", "konferencija"],
];

export const ROAD_GLOSS_CLUSTERS = EDITION.helper === "lt" ? lithuanianGlossClusters : englishGlossClusters;
