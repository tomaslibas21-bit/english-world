// b16 language check: glosses that only make sense inside their own line (a case form, a fragment or a
// context-bound reading), so they are never a prompt or a wrong board. Keys are `english|lithuanian`.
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
