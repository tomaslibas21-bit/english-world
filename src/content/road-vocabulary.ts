import type { WordKind } from "../game/road/wordKinds";

export const ROAD_FUNCTION_WORDS = new Set("a an the i you he she it we they my your our their me him her them is are was were to at in of on from for and or not can do did does have has that this with but as if okay ok fine good great nice right yeah sure exactly too just very really".split(" "));

export const classifyRoadWord: (word: string, gap: boolean, previous: string) => WordKind | undefined = () => undefined;

// b16 language check: glosses that only make sense inside their own line (a case form, a fragment or a
// context-bound reading), so they are never a prompt or a wrong board. Keys are `target|helper`.
export const ROAD_COURTESY = new Set("yes|no|hi|hello|hey|okay|ok|thanks|thank you|great|perfect|awesome|alright|all right|sure|bye|please|sorry".split("|"));
export const ROAD_NAMES = new Set("vilnius helsinki riga london chicago lithuania latvia estonia finland lithuanian latvian estonian finnish maple harbor tomas".split(" "));
export const needsRoadContext: (word: string, topic: string | undefined, gloss: string) => boolean = () => false;

export const ROAD_SKIP = {
  words: new Set<string>([
    "no|jokio", "thank you|padėką", "came|neatvyko", "didn't arrive|neatvyko", "valuable|vertingo", "four|keturis",
    "eleven|vienuolikta", "eleven|vienuoliktą", "eleven|vienuoliktos", "never|niekada nebūna", "which one|kuriame",
    "what base|kokia dar bazė", "receipt|čekio", "no|jokių", "there|yra",
  ]),
  phrases: new Set<string>(),
};

export const ROAD_GLOSS_CLUSTERS = [
  ["puiku", "šaunu", "nuostabu", "tobula", "puikiai", "gerai", "tinka"],
  ["gerai", "žinoma", "aišku", "supratau", "sutarta"],
  ["labas", "sveiki", "sveikas", "laba diena"],
  ["ačiū", "dėkui", "labai ačiū"],
  ["atsiprašau", "apgailestauju", "atleiskite"],
  ["taip", "žinoma", "aišku"],
  ["taip", "gerai"],
];

export const ROAD_PHRASE_EQUIVALENTS = [
  ["mh-008", "mh-011"],
  ["mh-040", "mh-114"],
];
