// What the two towns' private pages differ in (briefs/page.md). One switch for page.config.mjs (the build) and pack_game.mjs (the page): EDITION=en, or
// VITE_EDITION=en, is Maple Harbor; nothing, or es, is Puerto Colibrí. (The test, page-play.mjs, reads it from the page itself.) Each page has an address, a list
// of its files (`sent`) and, by `store`, a memory of its own: neither ever reads the other's progress.
export const EDITION = (process.env.EDITION || process.env.VITE_EDITION) === "en" ? "en" : "es";
/** VITE_LEARNER=lt beside it: Puerto Colibrí for Lithuanians (docs/es/LEARNER-LT.md), the same town with the other language under the Spanish. */
export const LEARNER = EDITION === "es" && process.env.VITE_LEARNER === "lt" ? "lt" : "";

// Both ask for these behind the title page; what only one town has stands with it below.
const code = "Game cinematic veil shore characters carModelLoader GLTFLoader talks-s65 life animals airs wheels road-mode sea-mode wheel-kit".split(" "), fonts = "script hand tall next".split(" ").map((n) => `real/fonts/${n}.woff2`);
const lights = (s = "") => "west south centre east beach".split(" ").flatMap((n) => [`real/light-${n}${s}.webp`, `real/light-${n}-c${s}.webp`]);
const before = {
  both: ["real/places/airport.webp", "real/rooms/street.webp", "assets/cast-worker.js", "real/rigo.bin", "real/folk.bin", "real/field.webp", "real/field-side.webp", ...fonts],
  pc: ["real/shaders.bin" /* (the graphics card's programs, made behind the title page: shaders/prewarm.ts) */, "real/veil/sea.webp", "real/cars/bus.bin", "real/clouds.webp", ...lights(), "real/skin.webp", "real/skin-h.webp", "real/veil/square.webp", "real/life.bin"],
  phone: ["real/shaders-s.bin", "real/veil/sea-s.webp", "real/cars/bus-s.bin", "real/clouds-s.webp", ...lights("-s"), "real/skin-s.webp", "real/skin-h-s.webp", "real/veil/square-s.webp", "real/life-s.bin"],
  who: { m: ["real/hero-man.bin"], f: ["real/hero-woman.bin"] },
}, after = {
  code: "rooms-1 cast talks-s62 talks-s69 places".split(" "), both: ["real/cast/cast.bin", "real/cast/diaz-face.webp", "assets/sound-worker.js", "real/rooms/airport-f.webp"],
  pc: ["real/rooms/airport.webp", "real/cast/skin.webp", "real/photos.webp"], phone: ["real/rooms/airport-s.webp", "real/cast/skin-s.webp", "real/photos-s.webp"],
};

const TOWNS = {
  es: {
    title: "Puerto Colibrí, new look",
    about: "Puerto Colibrí is a game for learning Spanish: a small Mexican beach town in warm afternoon light that one walks through as in an open-world adventure game. One lands at the airport, talks with officers, café owners and neighbours in Spanish, and does errands for them. There are small games too: billiards, a shift as a barista, surfing. This page shows the town in its new, realistic look.",
    sent: "page-sent.json", store: "puerto-colibri", voices: "audio-es",
    /** a file only this town's build has: a folder that holds the other town is noticed */ mark: "assets/pc-fleet.bin",
    /** the pictures of the talks: the folder with one folder for each situation */ scenes: "scenes-es",
    /** where the game asks its course's own site for a picture (the cover of a book, a song or a word on a board in the street): a page can't reach it, its helper says at once that it isn't there, without asking anybody */ course: ["/art/", "/atlasas/", "/songs/"],
    /** never asked for here: the other town's title pictures, the phrases for Lithuanians, the list of the recorded voices */ leave: /^title\/|^assets\/phrase-game\.pc-lt\.js$|^audio-es\/phrase-clip-index\.json$/,
    start: { ...before, code: [...code, "world", "ads-pc", "chase"], both: ["assets/pc-fleet.bin", "assets/game-town-collision.worker.js", "sfx/birds.mp3", ...before.both], then: after } /* (measured on 25 December at 22:58) */,
    /** what the page's own lines say (page-shim.js); `target`: the language one learns */
    say: {
      target: "es", off3d: "This browser has its 3D graphics switched off at the moment, so the town can't start. Quit the browser completely and open it again: that usually brings them back. Light mode works without them.",
      link: "This link leads into the course; it doesn't work from this page.", mic: "The microphone is off here. To speak, open this page in a browser and choose Allow.", again: "Tap once more to confirm.",
      shelf: "Books and songs are kept in the course, so they aren't in this page. In the game itself they work.",
    },
  },
  // the live English game itself (the branch it is built from comes from its own `main`)
  en: {
    title: "Maple Harbor, new look",
    about: "Maple Harbor is a game for learning English, for people who speak Lithuanian: a small harbour town in New England on a dry afternoon at the start of fall, that one walks through as in an open-world adventure game. One lands at the airport, talks with officers, café owners and neighbours in English, and does errands for them. There are small games too, such as billiards, surfing, a card game and a shift as a barista. This page shows the town in its new, realistic look.",
    sent: "page-sent-en.json", store: "english-world", voices: "audio-v2",
    mark: "assets/mh-fleet.bin", scenes: "scenes", strips: true,
    /** never asked for here: the other town's phrases, and its people whom Maple Harbor has in a form of its own (cast/people.ts, `OWN`) or not at all */ leave: /^real-en\/|^assets\/phrase-game\.pc-|^real\/cast\/(nina|mia|ben|chloe|okafor|jessie|patel|brooks|kate|emma|tyler|lucy|mrs_lee|sophie|frank|maggie)[-.]/,
    /** whose talk film this town never asks for (page-films.mjs) */ unfilmed: /^(nina|mia|ben|chloe|okafor|jessie|patel|brooks|kate|emma|tyler|lucy|mrs_lee|sophie|frank|maggie|surf|marcus|aduana|tienda|memo|custodio|pintora|rosario|st_polo|queta|renata|tona)$/,
    /** what the live site's own build sets (tools/export-fluent-steps.ts), so that the library and the radio are in the town. Its way back to the course and the course's flashcards are not: neither can be reached from a page */
    site: { VITE_RADIO_INDEX: "/songs/index.json", VITE_RADIO_FILES: "https://audio.dvikalbesdainos.lt/fluent-steps" },
    /** where the game asks that site for songs, books and their pictures: a page can't reach it, its helper says at once that they aren't there, without asking anybody */
    course: ["/songs/", "/knygos/", "/stories/", "/art/", "/atlasas/", "https://audio.dvikalbesdainos.lt/"],
    start: { ...before, code: [...code, "chase"], both: ["assets/mh-fleet.bin", ...before.both], then: { ...after, code: [...after.code, "world"], both: [...after.both, "sfx/birds.mp3"] } } /* (measured on 26 December at 1:20 and 2:05) */,
    say: {
      target: "en", off3d: "Šioje naršyklėje dabar išjungta 3D grafika, todėl miestelis negali pasileisti. Visiškai uždaryk naršyklę ir atidaryk ją iš naujo – dažniausiai to pakanka. Lengvas režimas veikia ir be jos.",
      link: "Ši nuoroda veda į kursą, iš šio puslapio ji neveikia.", mic: "Mikrofonas čia išjungtas. Kad galėtum kalbėti, atidaryk šį puslapį naršyklėje ir leisk naudoti mikrofoną („Allow“).", again: "Paspausk dar kartą, jei tikrai to nori.",
      shelf: "Knygos ir dainos laikomos kurse, todėl šiame puslapyje jų nėra. Pačiame žaidime jos veikia.",
    },
  },
};
const { es, en } = TOWNS; if (LEARNER) Object.assign(es, {
  title: "Puerto Colibrí lietuviams, new look", about: es.about.replace("a game for learning Spanish:", "a game for learning Spanish, for people who speak Lithuanian:"), sent: "page-sent-lt.json",
  leave: /^title\/|^assets\/phrase-game\.pc-en\.js$|^audio-es\/phrase-clip-index\.json$/,
  say: { ...en.say, target: "es", shelf: "Knygos ir dainos laikomos kurse, todėl šiame puslapyje jų nėra. Pačiame žaidime jos veikia." },
});
export const TOWN = TOWNS[EDITION];
