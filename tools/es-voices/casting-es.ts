// Casting for Puerto Colibrí's Gemini voices (docs/es/VOICES.md): every character of the Spanish edition gets one
// of Gemini's prebuilt voices, of the right gender, and keeps it in every conversation (voice id es_<npcId>); people
// who meet in one conversation never share a voice, and people met one after another (the airport, the services
// street, the office) are spread over different voices. The two coach voices (the learner's example answers) belong
// to no character, so a model answer never sounds like the person the learner talks to.
// Each role has a direction: age, manner (warmth), pace. Every line is recorded in two accents with the same voice
// and manner (the learner's Settings choice picks the set, src/editions/es/content/voices.ts): Mexican Spanish as it
// sounds on Mexico's Caribbean coast (es_<id>) and neutral Latin American Spanish (esn_<id>); only the accent
// direction differs. Some conversations add a setting (SCENES): a phone call, a video call, a hushed museum, a market
// stall, a brisk airport, a party. The direction goes to Gemini as speech_metadata.style (never read aloud).
//   EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/es-voices/voice-casting-es.ts   (the table)
import { LOTERIA_SITUATION } from "../../src/editions/es/content/loteria";
import { NPCS } from "../../src/content/npcs";
import { SITUATIONS } from "../../src/content/situations";
import { BILLIARDS_SITUATION } from "../../src/content/billiards-lines";
import { POOL_KIDS, POOL_SITUATION } from "../../src/game/world/pool";

/** Gemini's prebuilt voices with Google's one-word descriptions; the gender is how they usually sound. */
export const VOICES: { name: string; g: "f" | "m"; trait: string }[] = [
  { name: "Zephyr", g: "f", trait: "bright" }, { name: "Kore", g: "f", trait: "firm" }, { name: "Leda", g: "f", trait: "youthful" },
  { name: "Aoede", g: "f", trait: "breezy" }, { name: "Callirrhoe", g: "f", trait: "easy-going" }, { name: "Autonoe", g: "f", trait: "bright" },
  { name: "Despina", g: "f", trait: "smooth" }, { name: "Erinome", g: "f", trait: "clear" }, { name: "Laomedeia", g: "f", trait: "upbeat" },
  { name: "Achernar", g: "f", trait: "soft" }, { name: "Gacrux", g: "f", trait: "mature" }, { name: "Pulcherrima", g: "f", trait: "forward" },
  { name: "Vindemiatrix", g: "f", trait: "gentle" }, { name: "Sulafat", g: "f", trait: "warm" },
  { name: "Puck", g: "m", trait: "upbeat" }, { name: "Charon", g: "m", trait: "informative" }, { name: "Fenrir", g: "m", trait: "excitable" },
  { name: "Orus", g: "m", trait: "firm" }, { name: "Enceladus", g: "m", trait: "breathy" }, { name: "Iapetus", g: "m", trait: "clear" },
  { name: "Umbriel", g: "m", trait: "easy-going" }, { name: "Algieba", g: "m", trait: "smooth" }, { name: "Algenib", g: "m", trait: "gravelly" },
  { name: "Rasalgethi", g: "m", trait: "informative" }, { name: "Alnilam", g: "m", trait: "firm" }, { name: "Schedar", g: "m", trait: "even" },
  { name: "Achird", g: "m", trait: "friendly" }, { name: "Zubenelgenubi", g: "m", trait: "casual" }, { name: "Sadachbia", g: "m", trait: "lively" },
  { name: "Sadaltager", g: "m", trait: "knowledgeable" },
];

/** Google's catalog voices from Mexico (GET /v1beta/voices: language es-419, accent "Mexico Spanish"; prebuilt, they
 *  work with gemini-3.8-flash-tts): native Mexican Spanish speakers, with the age and manner Google gives them. The
 *  30 voices above are listed as General American English voices. */
export const MX_VOICES: { name: string; g: "f" | "m" | "n"; age: number; trait: string }[] = [
  { name: "es-419-advisor-4", g: "f", age: 40, trait: "professional yet approachable" },
  { name: "es-419-advisor-6", g: "f", age: 35, trait: "cool, confident, collaborative" },
  { name: "es-419-advisor-7", g: "f", age: 32, trait: "professional yet approachable" },
  { name: "es-419-assistant-1", g: "f", age: 25, trait: "highly approachable" },
  { name: "es-419-assistant-2", g: "f", age: 39, trait: "laid-back, encouraging, chill" },
  { name: "es-419-assistant-6", g: "f", age: 47, trait: "professional yet approachable" },
  { name: "es-419-commercial-6", g: "f", age: 23, trait: "deep, velvety, unhurried" },
  { name: "es-419-commercial-8", g: "f", age: 24, trait: "confident and clear" },
  { name: "es-419-commercial-9", g: "f", age: 28, trait: "objective, direct, helpful" },
  { name: "es-419-concierge-5", g: "f", age: 39, trait: "confident and clear (an assistant on the phone)" },
  { name: "es-419-csagent-7", g: "f", age: 31, trait: "bright, breezy, youthful" },
  { name: "es-419-podcaster-2", g: "f", age: 25, trait: "a radio host: professional yet approachable" },
  { name: "es-419-training-7", g: "f", age: 25, trait: "intimate, a talk show" },
  { name: "es-419-training-8", g: "f", age: 32, trait: "bright, breezy, youthful" },
  { name: "es-419-tutor-3", g: "f", age: 56, trait: "a professor: highly approachable" },
  { name: "es-419-csagent-8", g: "n", age: 63, trait: "light, airy, precise" },
  { name: "es-419-assistant-9", g: "m", age: 28, trait: "crisp and eager" },
  { name: "es-419-commercial-1", g: "m", age: 24, trait: "professional yet approachable" },
  { name: "es-419-commercial-11", g: "m", age: 27, trait: "professional yet approachable" },
  { name: "es-419-commercial-12", g: "m", age: 23, trait: "confident and clear" },
  { name: "es-419-commercial-4", g: "m", age: 21, trait: "textured, resonant, soothing" },
  { name: "es-419-concierge-2", g: "m", age: 61, trait: "a tour guide: confident and clear" },
  { name: "es-419-concierge-7", g: "m", age: 59, trait: "a tour guide: objective, direct, helpful" },
  { name: "es-419-concierge-8", g: "m", age: 42, trait: "a tour guide: conversational, dry humor, warm" },
  { name: "es-419-csagent-4", g: "m", age: 44, trait: "bright, breezy, youthful" },
  { name: "es-419-csagent-9", g: "m", age: 57, trait: "textured, resonant, soothing" },
  { name: "es-419-podcaster-1", g: "m", age: 37, trait: "a radio host: professional yet approachable" },
  { name: "es-419-podcaster-3", g: "m", age: 37, trait: "cool, confident, collaborative" },
  { name: "es-419-podcaster-4", g: "m", age: 43, trait: "confident and clear" },
  { name: "es-419-training-10", g: "m", age: 51, trait: "professional yet approachable" },
  { name: "es-419-tutor-2", g: "m", age: 46, trait: "textured, resonant, soothing" },
  { name: "es-419-tutor-4", g: "m", age: 39, trait: "highly approachable" },
  { name: "es-419-tutor-5", g: "m", age: 29, trait: "relaxed" },
];

/** The casting with the catalog's Mexican voices (PC_CASTING=mexico), by gender, age and manner; the same checks. */
const MEXICO: Record<string, string> = {
  ad: "es-419-podcaster-4",
  coach_f: "es-419-podcaster-2", coach_m: "es-419-podcaster-1", amb_f: "es-419-assistant-1", amb_m: "es-419-commercial-11",
  diaz: "es-419-advisor-6", priya: "es-419-csagent-7", aduana: "es-419-concierge-5", vinnie: "es-419-concierge-8", olivia: "es-419-advisor-7",
  chuck: "es-419-concierge-2", mia: "es-419-assistant-1", rosa: "es-419-tutor-3", ben: "es-419-commercial-1", harold: "es-419-csagent-9",
  marco: "es-419-tutor-5", marcus: "es-419-assistant-6", marco_host: "es-419-commercial-8",
  chloe: "es-419-training-8", okafor: "es-419-training-10", linda: "es-419-concierge-5", jessie: "es-419-advisor-4", aaron: "es-419-podcaster-3",
  gloria: "es-419-assistant-2", claire: "es-419-advisor-7", netwave_bot: "es-419-commercial-9", patel: "es-419-concierge-7", rita: "es-419-assistant-6",
  brooks: "es-419-advisor-4", maria: "es-419-commercial-6", kate: "es-419-advisor-6", paul: "es-419-commercial-12", sara: "es-419-csagent-7",
  harris: "es-419-tutor-2", sophie: "es-419-training-8", mark: "es-419-csagent-4", lizzie: "es-419-training-7", sam: "es-419-tutor-5",
  emma: "es-419-assistant-1", dan: "es-419-tutor-4", nora: "es-419-assistant-2", lucy: "es-419-commercial-8",
  mrs_lee: "es-419-tutor-3", reyes: "es-419-tutor-2", carter: "es-419-assistant-6", sco: "es-419-commercial-9", frank: "es-419-concierge-2",
  jordan: "es-419-commercial-9", walter: "es-419-concierge-7", denise: "es-419-advisor-4", jake: "es-419-commercial-11", dot: "es-419-csagent-8",
  kevin: "es-419-assistant-9", grant: "es-419-podcaster-4", nina: "es-419-commercial-6",
  maggie: "es-419-tutor-3", kyle: "es-419-commercial-1", harbor_bot: "es-419-commercial-9", brenda: "es-419-assistant-6", vanessa: "es-419-advisor-6",
  greg: "es-419-podcaster-4", whitaker: "es-419-csagent-9", russo: "es-419-assistant-1", emily: "es-419-assistant-2", tyler: "es-419-assistant-9",
  mr_grant: "es-419-concierge-8",
  // the aluxes of the grotto (x02, x03): the youngest bright voices
  alux_kin: "es-419-commercial-12", alux_nikte: "es-419-csagent-7",
  // the Yaxché (x04): deep, velvety, unhurried; nobody else speaks in its conversation
  yaxche: "es-419-commercial-6",
  // x01-surf (15 Nov 2026): bright, breezy, youthful at 31; not a woman's voice of the harbor (El Muelle: Camila
  // assistant-1, Fátima assistant-1; the passer-by assistant-1) nor of Mónica, the trainer she is built on (commercial-9)
  surf: "es-419-csagent-7",
  // the ruins (x06–x08, 18 Nov 2026), each alone in their conversation: Don Efraín textured and soothing, Citlali
  // young and bright, Doña Rosario the grandmothers' voice
  custodio: "es-419-tutor-2", pintora: "es-419-training-8", rosario: "es-419-tutor-3",
  // x05-tienda (18 Nov 2026): Paco, Tienda El Faro's young cashier: the catalog's youngest man's voice (21, calm and
  // warm), nobody else's
  tienda: "es-419-commercial-4",
  tona: "es-419-csagent-8", beto: "es-419-csagent-9",
  memo: "es-419-tutor-2",
  renata: "Zephyr", queta: "Gacrux",
  vale: "es-419-training-8", diego: "es-419-assistant-9", santi: "es-419-csagent-4",
  // the convertibles' owners (RIDERS): Valeria bright and breezy at 32, Don Rafa textured and soothing at 57, Marisol
  // at 47, Beto crisp and eager at 28; and the passers-by who call after a car: a younger and an older voice a gender
  ride_park: "es-419-training-8", ride_east: "es-419-csagent-9", ride_west1: "es-419-assistant-6", ride_west2: "es-419-assistant-9",
  shout_f0: "es-419-commercial-8", shout_f1: "es-419-tutor-3", shout_m0: "es-419-tutor-5", shout_m1: "es-419-concierge-7",
  // Street regulars and the shared voices for one-off encounters (STREET).
  st_chucho: "es-419-csagent-9", st_beto: "es-419-concierge-2", st_yoli: "es-419-training-8", st_lupita: "es-419-training-7",
  st_teo: "es-419-training-10", st_mateo: "es-419-assistant-9", st_chema: "es-419-concierge-7", st_chayo: "es-419-tutor-3",
  st_polo: "es-419-tutor-5", st_rafa: "es-419-concierge-8",
  st_f_adult: "es-419-advisor-4", st_f_old: "es-419-tutor-3", st_f_young: "es-419-assistant-1", st_kid_f: "es-419-csagent-7",
  st_m_adult: "es-419-tutor-4", st_m_old: "es-419-concierge-2", st_m_young: "es-419-commercial-12", st_kid_m: "es-419-commercial-4",
  ines: "es-419-assistant-2",
};
/** The catalog's Castilian voices (es-ES, `voices --lang=es-ES`, 12 Nov 2026). Spain's set (esp_) is voiced with these:
 *  the sample sp1 gave the Mexican casting's es-419 voices a Castilian direction, and Gemini 3.1 Pro heard 39 of 80
 *  clips as Latin American (seseo), so Spain's set gets its own voices, picked the same way (gender, age, manner). */
export const ES_VOICES: { name: string; g: "f" | "m" | "n"; age: number; trait: string }[] = [
  { name: "es-es-commercial-3", g: "f", age: 30, trait: "an influencer" },
  { name: "es-es-commercial-7", g: "f", age: 30, trait: "an influencer" },
  { name: "es-es-concierge-3", g: "f", age: 24, trait: "an executive assistant" },
  { name: "es-es-csagent-5", g: "f", age: 34, trait: "a customer service agent" },
  { name: "es-es-csagent-6", g: "f", age: 56, trait: "a customer service agent" },
  { name: "es-es-podcaster-5", g: "f", age: 56, trait: "a radio host" },
  { name: "es-es-techagent-5", g: "f", age: 29, trait: "a tech support agent" },
  { name: "es-es-training-12", g: "f", age: 47, trait: "an instructional video host" },
  { name: "es-es-tutor-12", g: "f", age: 41, trait: "a therapist" },
  { name: "es-es-advisor-8", g: "n", age: 46, trait: "a lawyer" },
  { name: "es-es-advisor-2", g: "m", age: 38, trait: "a lawyer" },
  { name: "es-es-advisor-9", g: "m", age: 44, trait: "a lawyer" },
  { name: "es-es-assistant-3", g: "m", age: 59, trait: "a sibling" },
  { name: "es-es-assistant-4", g: "m", age: 54, trait: "a sibling" },
  { name: "es-es-concierge-12", g: "m", age: 27, trait: "a tour guide" },
  { name: "es-es-concierge-4", g: "m", age: 35, trait: "a tour guide" },
  { name: "es-es-csagent-3", g: "m", age: 32, trait: "a sales associate" },
  { name: "es-es-podcaster-7", g: "m", age: 51, trait: "a radio host" },
  { name: "es-es-techagent-4", g: "m", age: 50, trait: "a tech support agent" },
  { name: "es-es-training-11", g: "m", age: 31, trait: "a cooking show host" },
  { name: "es-es-training-3", g: "m", age: 44, trait: "a cooking show host" },
  { name: "es-es-training-9", g: "m", age: 23, trait: "an instructional video host" },
];
/** Spain's set: who speaks with which Castilian voice; the coaches' two voices belong to nobody else. */
const SPAIN: Record<string, string> = {
  coach_f: "es-es-commercial-7", coach_m: "es-es-csagent-3", amb_f: "es-es-concierge-3", amb_m: "es-es-concierge-12",
  diaz: "es-es-training-12", priya: "es-es-techagent-5", aduana: "es-es-tutor-12", vinnie: "es-es-assistant-3", olivia: "es-es-commercial-3",
  chuck: "es-es-assistant-4", mia: "es-es-concierge-3", rosa: "es-es-csagent-6", ben: "es-es-training-9", harold: "es-es-assistant-3",
  marco: "es-es-training-11", marcus: "es-es-podcaster-5", marco_host: "es-es-techagent-5",
  chloe: "es-es-concierge-3", okafor: "es-es-podcaster-7", linda: "es-es-csagent-5", jessie: "es-es-tutor-12", aaron: "es-es-concierge-4",
  gloria: "es-es-csagent-6", claire: "es-es-commercial-3", netwave_bot: "es-es-advisor-8", patel: "es-es-techagent-4", rita: "es-es-csagent-6",
  brooks: "es-es-training-12", maria: "es-es-techagent-5", kate: "es-es-tutor-12", paul: "es-es-training-11", sara: "es-es-concierge-3",
  harris: "es-es-assistant-4", sophie: "es-es-commercial-3", mark: "es-es-training-11", lizzie: "es-es-techagent-5", sam: "es-es-concierge-12",
  emma: "es-es-csagent-5", dan: "es-es-advisor-2", nora: "es-es-tutor-12", lucy: "es-es-commercial-3",
  mrs_lee: "es-es-csagent-6", reyes: "es-es-advisor-9", carter: "es-es-training-12", sco: "es-es-advisor-8", frank: "es-es-assistant-3",
  jordan: "es-es-techagent-5", walter: "es-es-podcaster-7", denise: "es-es-advisor-8", jake: "es-es-concierge-4", dot: "es-es-podcaster-5",
  kevin: "es-es-concierge-12", grant: "es-es-training-3", nina: "es-es-csagent-5",
  maggie: "es-es-podcaster-5", kyle: "es-es-training-9", harbor_bot: "es-es-advisor-8", brenda: "es-es-training-12", vanessa: "es-es-csagent-5",
  greg: "es-es-advisor-9", whitaker: "es-es-assistant-4", russo: "es-es-concierge-3", emily: "es-es-tutor-12", tyler: "es-es-training-9",
  mr_grant: "es-es-assistant-3",
  alux_kin: "es-es-training-9", alux_nikte: "es-es-concierge-3",
  // the Yaxché (x04): the calmest of the women's voices (a therapist's)
  yaxche: "es-es-tutor-12",
  // x01-surf: an influencer's voice at 30; not the harbor's women (Camila csagent-5, Fátima and the passer-by
  // concierge-3) nor Mónica's (techagent-5)
  surf: "es-es-commercial-3",
  // the ruins (x06–x08): by gender and age as in the Mexican set
  custodio: "es-es-podcaster-7", pintora: "es-es-csagent-5", rosario: "es-es-csagent-6",
  // x05-tienda: Paco, a young man's voice (23); nobody else speaks in his conversation
  tienda: "es-es-training-9",
  tona: "es-es-podcaster-5", beto: "es-es-podcaster-7",
  memo: "es-es-assistant-4",
  renata: "Zephyr", queta: "Gacrux",
  vale: "es-es-concierge-3", diego: "es-es-training-9", santi: "es-es-concierge-12",
  // the convertibles' owners and the passers-by who call after a car, by gender and age as in the Mexican set
  ride_park: "es-es-techagent-5", ride_east: "es-es-assistant-3", ride_west1: "es-es-training-12", ride_west2: "es-es-training-11",
  shout_f0: "es-es-concierge-3", shout_f1: "es-es-podcaster-5", shout_m0: "es-es-training-9", shout_m1: "es-es-assistant-4",
  // Street regulars and the shared voices for one-off encounters (STREET).
  st_chucho: "es-es-podcaster-7", st_beto: "es-es-assistant-4", st_yoli: "es-es-training-12", st_lupita: "es-es-commercial-3",
  st_teo: "es-es-techagent-4", st_mateo: "es-es-training-9", st_chema: "es-es-assistant-3", st_chayo: "es-es-podcaster-5",
  st_polo: "es-es-concierge-4", st_rafa: "es-es-training-3",
  st_f_adult: "es-es-tutor-12", st_f_old: "es-es-csagent-6", st_f_young: "es-es-techagent-5", st_kid_f: "es-es-concierge-3",
  st_m_adult: "es-es-advisor-2", st_m_old: "es-es-assistant-4", st_m_young: "es-es-training-11", st_kid_m: "es-es-training-9",
  ines: "es-es-csagent-5",
};
/** Which casting: Gemini's 30 prebuilt voices ("prebuilt") or the catalog's Mexican voices ("mexico"). */
export type Casting = "prebuilt" | "mexico";
/** Chosen 5 Nov 2026 from the samples (docs/es/VOICES.md "Samples"): the catalog's native Mexican voices. */
const DEFAULT_CASTING: Casting = "mexico";
export const CASTING: Casting = process.env.PC_CASTING === "mexico" || process.env.PC_CASTING === "prebuilt" ? process.env.PC_CASTING : DEFAULT_CASTING;
const voiceIn = (c: Casting, who: string, r: Role) => (c === "mexico" ? MEXICO[who] ?? r.voice : r.voice);

/** The three accents: the voice set es_ speaks Mexican Spanish, esn_ neutral Latin American Spanish, esp_ Spain's. */
export type Accent = "mx" | "neutral" | "spain";
export const ACCENTS: Record<Accent, string> = {
  mx: "natural Mexican Spanish, as spoken on Mexico's Caribbean coast",
  neutral: "neutral Latin American Spanish (español neutro, as in dubbing), with no regional accent",
  spain: "natural Castilian Spanish from Spain (Madrid), with distinción (the θ of 'gracias', 'cinco') and Spain's intonation",
};
/** The Mexican direction (the default set). */
export const ACCENT = ACCENTS.mx;

export interface Role {
  /** Gemini's prebuilt voice. */
  voice: string;
  /** About how old they sound. */
  age: string;
  /** Warmth and manner. */
  manner: string;
  /** How fast they speak. */
  pace: string;
}

/** The learner's example answers, by the learner's gender (es_coach_f / es_coach_m): a model to repeat after. */
export const COACH: Record<"f" | "m", Role> = {
  f: { voice: "Erinome", age: "about 30", manner: "clear, friendly and natural, every word distinct", pace: "unhurried" },
  m: { voice: "Iapetus", age: "about 30", manner: "clear, friendly and natural, every word distinct", pace: "unhurried" },
};
/** Passers-by in the town (es_amb_f / es_amb_m). */
export const AMBIENT: Record<"f" | "m", Role> = {
  f: { voice: "Laomedeia", age: "about 35", manner: "friendly and casual, a quick hello in the street", pace: "easy" },
  m: { voice: "Achird", age: "about 40", manner: "friendly and casual, a quick hello in the street", pace: "easy" },
};

/** Every character (npcs.ts): voice, age, manner, pace. Picked by hand for age and manner, then checked for clashes. */
export const CAST: Record<string, Role> = {
  // the arrival: airport, taxi, hotel
  diaz: { voice: "Kore", age: "about 45", manner: "firm, clear and businesslike, strict but fair", pace: "brisk" },
  priya: { voice: "Autonoe", age: "late 20s", manner: "friendly and helpful", pace: "easy" },
  aduana: { voice: "Pulcherrima", age: "about 40", manner: "polite, direct and businesslike", pace: "brisk" },
  vinnie: { voice: "Puck", age: "late 50s", manner: "cheerful and chatty, a taxi driver who knows everyone", pace: "relaxed" },
  olivia: { voice: "Callirrhoe", age: "late 20s", manner: "warm and welcoming", pace: "easy" },
  // the center
  chuck: { voice: "Sadachbia", age: "about 65", manner: "enthusiastic, proud of his town", pace: "very fast" },
  memo: { voice: "Algenib", age: "about 60", manner: "warm and easygoing, a cantina owner who enjoys teaching pool", pace: "easy" },
  mia: { voice: "Leda", age: "early 20s", manner: "bright and friendly", pace: "lively" },
  rosa: { voice: "Sulafat", age: "about 70", manner: "relaxed, warm and motherly", pace: "unhurried" },
  ben: { voice: "Achird", age: "mid 20s", manner: "polite and helpful", pace: "easy" },
  harold: { voice: "Schedar", age: "about 65", manner: "dry, with quiet humor", pace: "slow" },
  marco: { voice: "Umbriel", age: "about 30", manner: "friendly and attentive", pace: "easy" },
  marcus: { voice: "Vindemiatrix", age: "about 60", manner: "warm and loud, a market vendor with thirty years at her stall", pace: "lively" },
  marco_host: { voice: "Aoede", age: "late 20s", manner: "welcoming and polite", pace: "easy" },
  // services
  chloe: { voice: "Laomedeia", age: "mid 20s", manner: "upbeat and helpful", pace: "lively" },
  okafor: { voice: "Sadaltager", age: "about 60", manner: "patient, calm and caring", pace: "unhurried" },
  linda: { voice: "Callirrhoe", age: "about 35", manner: "friendly and efficient", pace: "brisk" },
  jessie: { voice: "Pulcherrima", age: "about 40", manner: "chatty and cheerful", pace: "lively" },
  aaron: { voice: "Algieba", age: "about 35", manner: "polite and professional", pace: "even" },
  gloria: { voice: "Achernar", age: "mid 50s", manner: "warm and patient", pace: "unhurried" },
  claire: { voice: "Callirrhoe", age: "about 30", manner: "polite and helpful", pace: "even" },
  netwave_bot: { voice: "Despina", age: "ageless", manner: "even and polished, an automated phone menu", pace: "measured" },
  patel: { voice: "Charon", age: "about 60", manner: "polite and businesslike", pace: "measured" },
  rita: { voice: "Sulafat", age: "about 65", manner: "friendly, chatty and kind", pace: "easy" },
  // work
  brooks: { voice: "Kore", age: "about 50", manner: "professional and warm", pace: "measured" },
  maria: { voice: "Callirrhoe", age: "late 20s", manner: "friendly and casual", pace: "easy" },
  kate: { voice: "Pulcherrima", age: "late 30s", manner: "confident and friendly", pace: "brisk" },
  paul: { voice: "Zubenelgenubi", age: "early 30s", manner: "upbeat and casual", pace: "easy" },
  sara: { voice: "Autonoe", age: "late 20s", manner: "lively and casual", pace: "lively" },
  harris: { voice: "Orus", age: "mid 50s", manner: "calm and authoritative", pace: "measured" },
  // social
  sophie: { voice: "Callirrhoe", age: "early 30s", manner: "warm and cheerful", pace: "lively" },
  mark: { voice: "Puck", age: "early 30s", manner: "excited and playful, a chef who loves to talk about food", pace: "fast" },
  lizzie: { voice: "Callirrhoe", age: "late 20s", manner: "warm and casual, a close friend", pace: "easy" },
  sam: { voice: "Enceladus", age: "early 30s", manner: "relaxed, warm and a little shy", pace: "easy" },
  emma: { voice: "Leda", age: "about 30", manner: "bright, warm and a little shy", pace: "easy" },
  dan: { voice: "Umbriel", age: "about 40", manner: "warm and easygoing", pace: "relaxed" },
  nora: { voice: "Aoede", age: "late 30s", manner: "warm and lively", pace: "lively" },
  lucy: { voice: "Laomedeia", age: "early 30s", manner: "excited and cheerful, happy to see an old friend", pace: "fast" },
  // help, health, sport
  mrs_lee: { voice: "Vindemiatrix", age: "about 70", manner: "kind, calm and gentle", pace: "slow" },
  reyes: { voice: "Alnilam", age: "about 45", manner: "calm and professional", pace: "measured" },
  carter: { voice: "Achernar", age: "about 50", manner: "calm, careful and reassuring", pace: "unhurried" },
  sco: { voice: "Despina", age: "ageless", manner: "flat and polite, a self-checkout machine", pace: "measured" },
  frank: { voice: "Algenib", age: "about 75", manner: "chatty and warm", pace: "a little slow" },
  jordan: { voice: "Autonoe", age: "about 30", manner: "energetic and encouraging", pace: "lively" },
  // travel
  walter: { voice: "Rasalgethi", age: "about 60", manner: "polite and helpful", pace: "measured" },
  denise: { voice: "Kore", age: "mid 40s", manner: "matter-of-fact", pace: "brisk" },
  jake: { voice: "Achird", age: "early 30s", manner: "friendly and professional", pace: "easy" },
  dot: { voice: "Sulafat", age: "about 60", manner: "casual and friendly", pace: "easy" },
  kevin: { voice: "Algieba", age: "late 20s", manner: "polite and efficient", pace: "brisk" },
  grant: { voice: "Orus", age: "about 45", manner: "calm and firm", pace: "brisk" },
  nina: { voice: "Aoede", age: "about 30", manner: "polite and clear", pace: "brisk" },
  // the advanced conversations and the living language
  maggie: { voice: "Vindemiatrix", age: "about 65", manner: "warm and theatrical, enjoys a good haggle", pace: "lively" },
  kyle: { voice: "Rasalgethi", age: "about 30", manner: "polite, a little scripted", pace: "even" },
  harbor_bot: { voice: "Despina", age: "ageless", manner: "even and polished, a recorded message", pace: "measured" },
  brenda: { voice: "Vindemiatrix", age: "mid 40s", manner: "calm, understanding and professional", pace: "measured" },
  vanessa: { voice: "Laomedeia", age: "mid 30s", manner: "upbeat and confident", pace: "fast" },
  greg: { voice: "Alnilam", age: "mid 40s", manner: "relaxed and direct", pace: "easy" },
  whitaker: { voice: "Schedar", age: "about 65", manner: "quiet, precise and kind", pace: "unhurried" },
  russo: { voice: "Leda", age: "19", manner: "nervous and eager", pace: "quick" },
  emily: { voice: "Achernar", age: "late 30s", manner: "warm and a little nervous", pace: "easy" },
  tyler: { voice: "Fenrir", age: "early 30s", manner: "excitable, full of startup talk", pace: "fast" },
  mr_grant: { voice: "Zubenelgenubi", age: "about 60", manner: "friendly and very casual", pace: "relaxed" },
  // the aluxes, small spirits of the Maya forest in the grotto under Cenote Ka'an (x02, x03): gentle, bright, a little
  // magical, never scary
  alux_kin: { voice: "Puck", age: "ageless, sounds like a boy", manner: "a small forest spirit, playful and mischievous, a bright boyish tenor with a twinkle in it, gentle and never scary", pace: "lively" },
  alux_nikte: { voice: "Leda", age: "ageless, sounds like a young girl", manner: "a small forest spirit, light and sing-song, gentle and bright, teasing with her riddles, a little magical", pace: "easy" },
  // the Yaxché, the great ceiba in the grotto's heart, which speaks when all the stones are lit (x04): old, deep and
  // kind, every phrase given room; never eerie
  yaxche: { voice: "Vindemiatrix", age: "ageless, sounds like a wise old woman", manner: "an ancient sacred tree speaking to someone it has waited for: deep, calm and warm, motherly, full of quiet wonder, each phrase given room, never eerie", pace: "slow" },
  // the beach (x01-surf and the surf game's commands): a surf instructor from Puerto Escondido, about 28
  surf: { voice: "Aoede", age: "about 28", manner: "warm, sporty and lively, a surf instructor who loves the sea", pace: "lively" },
  // the ruins on the point (x06–x08): their keeper, a young painter, a grandmother weaving in the shade
  tona: { voice: "Achernar", age: "about 68", manner: "warm and amused, speaking to the person beside her", pace: "unhurried" },
  beto: { voice: "Orus", age: "mid 50s", manner: "a clear, rhythmic lotería caller, lively without rushing", pace: "measured" },
  renata: { voice: "Zephyr", age: "about 25", manner: "bright and conversational, a young tourist from Mexico City", pace: "lively" },
  queta: { voice: "Gacrux", age: "about 70", manner: "warm and unhurried, a longtime resident helping someone find the way", pace: "unhurried" },
  vale: { voice: "Leda", age: "9", manner: "bright and inviting, with a playful energy", pace: "lively" },
  diego: { voice: "Puck", age: "11", manner: "upbeat and clear, calling to friends nearby", pace: "lively" },
  santi: { voice: "Sadachbia", age: "6", manner: "eager and cheerful, with quick bursts of excitement", pace: "lively" },
  custodio: { voice: "Algenib", age: "about 65", manner: "kind and unhurried, the keeper of old ruins who welcomes every visitor like a guest in his own house", pace: "unhurried" },
  pintora: { voice: "Callirrhoe", age: "about 22", manner: "a young painter at her easel: soft-spoken, a little dreamy, friendly", pace: "easy" },
  rosario: { voice: "Vindemiatrix", age: "about 72", manner: "a grandmother weaving in the shade: gentle, amused and unhurried", pace: "slow" },
  // the gas station's store (x05-tienda): its cashier, about 23
  tienda: { voice: "Zubenelgenubi", age: "about 23", manner: "friendly and easygoing, a young cashier who chats with his customers", pace: "easy" },
  ines: { voice: "Callirrhoe", age: "36", manner: "easy, medium-low coastal delivery, a small lift on invitations and a beat after Mire", pace: "unhurried" },
};

/** The convertibles' owners (es_ride_<id>: content/rides.ts RIDE_OWNERS) and the passers-by who call after a car that
 *  went by too close (es_shout_f0 … es_shout_m1: two voices a gender, a younger and an older one). They are in no
 *  conversation (so not in CAST), and may share a voice with anyone. Their settings: SCENES "rides", "rides:shout". */
export const RIDERS: Record<string, Role & { g: "f" | "m" }> = {
  ride_park: { g: "f", voice: "Aoede", age: "about 27", manner: "sunny and carefree, quick to laugh, happy to lend her car", pace: "lively" },
  ride_east: { g: "m", voice: "Umbriel", age: "about 60", manner: "kind and good-humored, with all the time in the world", pace: "unhurried" },
  ride_west1: { g: "f", voice: "Pulcherrima", age: "about 45", manner: "dry and teasing, playfully strict about her car", pace: "easy" },
  ride_west2: { g: "m", voice: "Puck", age: "about 30", manner: "eager and enthusiastic, proud of the car and glad to share it", pace: "lively" },
  shout_f0: { g: "f", voice: "Laomedeia", age: "about 25", manner: "startled and a little indignant, never angry", pace: "quick" },
  shout_f1: { g: "f", voice: "Vindemiatrix", age: "about 55", manner: "startled and a little indignant, never angry", pace: "quick" },
  shout_m0: { g: "m", voice: "Achird", age: "about 30", manner: "startled and a little indignant, never angry", pace: "quick" },
  shout_m1: { g: "m", voice: "Algenib", age: "about 58", manner: "startled and a little indignant, never angry", pace: "quick" },
};

/** Street regulars and shared encounter voices (es_st_…, esn_st_…, esp_st_…). */
export const STREET: Record<string, Role & { g: "f" | "m" }> = {
  st_chucho: { g: "m", voice: "Algieba", age: "about 70", manner: "a warm, resonant old trovador with a musical speaking rhythm", pace: "unhurried" },
  st_beto: { g: "m", voice: "Alnilam", age: "early 60s", manner: "an older corn vendor with a hearty, clear market call", pace: "steady" },
  st_yoli: { g: "f", voice: "Laomedeia", age: "mid 40s", manner: "a cheerful vendor who greets customers with a smile in her voice", pace: "lively" },
  st_lupita: { g: "f", voice: "Leda", age: "early 20s", manner: "young, friendly and casually amused", pace: "easy" },
  st_teo: { g: "m", voice: "Schedar", age: "mid 60s", manner: "an older hammock seller with a patient, matter-of-fact delivery", pace: "measured" },
  st_mateo: { g: "m", voice: "Sadachbia", age: "about 8", manner: "a lively boy with a light pitch and quick bursts of excitement", pace: "lively" },
  st_chema: { g: "m", voice: "Algenib", age: "late 60s", manner: "an old fisherman, low and slightly rough, with thoughtful pauses", pace: "unhurried" },
  st_chayo: { g: "f", voice: "Sulafat", age: "early 70s", manner: "a warm grandmother with an affectionate, reassuring tone", pace: "easy" },
  st_polo: { g: "m", voice: "Umbriel", age: "early 40s", manner: "an easygoing coconut seller, welcoming and relaxed", pace: "easy" },
  st_rafa: { g: "m", voice: "Rasalgethi", age: "about 60", manner: "a chatty shoeshiner with a mature, animated delivery and a hint of humor", pace: "lively" },
  st_f_adult: { g: "f", voice: "Despina", age: "about 40", manner: "friendly and conversational", pace: "even" },
  st_f_old: { g: "f", voice: "Gacrux", age: "mid 60s", manner: "friendly and calm, with clear phrasing", pace: "easy" },
  st_f_young: { g: "f", voice: "Aoede", age: "early 20s", manner: "friendly and relaxed", pace: "even" },
  st_kid_f: { g: "f", voice: "Zephyr", age: "about 9", manner: "friendly and earnest, with a light pitch", pace: "easy" },
  st_m_adult: { g: "m", voice: "Achird", age: "about 40", manner: "friendly and conversational", pace: "even" },
  st_m_old: { g: "m", voice: "Charon", age: "mid 60s", manner: "friendly and calm, with clear phrasing", pace: "easy" },
  st_m_young: { g: "m", voice: "Zubenelgenubi", age: "early 20s", manner: "friendly and relaxed", pace: "even" },
  st_kid_m: { g: "m", voice: "Puck", age: "about 10", manner: "friendly and direct, with a light pitch", pace: "easy" },
};

/** A conversation's setting, for everyone in it or only for some (`who`). `fx`: the sound of a phone line or a
 *  video call, made on the clip after it is recorded (a band-pass; the clean take stays in the work folder). */
export interface Scene { setting: string; who?: string[]; fx?: "phone" | "video" }
const PHONE: Scene = { setting: "speaking on the phone", fx: "phone" };
export const SCENES: Record<string, Scene> = {
  // phone calls (mode "phone")
  "s76-dentist-call": PHONE, "s80-support-call": PHONE, "s83-invite-call": PHONE, "s90-running-late": PHONE,
  "p24-flood": PHONE, "p26-complaint": PHONE,
  // the video call, and Sara on the meeting-room screen from home
  "s89-video-call": { setting: "on a video call from a laptop", fx: "video" },
  "s34-meeting": { setting: "on a video call from home, on the meeting-room screen", who: ["sara"], fx: "video" },
  // the museum guard keeps his voice down; the market vendor calls out; the airport is brisk; the party is lively
  "s70-museum": { setting: "speaking quietly, almost under his breath, in a hushed museum hall", who: ["harold"] },
  "s32-mercado": { setting: "calling out from her stall over the noise of a busy market" },
  "s64a-checkin": { setting: "brisk and efficient at a busy airport counter" },
  "s64b-security": { setting: "brisk and efficient at a busy airport checkpoint" },
  "s64c-gate": { setting: "brisk and efficient at a busy airport gate" },
  "s65a-passport": { setting: "brisk and efficient at a busy passport control desk" },
  "s65b-baggage": { setting: "brisk and efficient at the customs exit", who: ["aduana"] },
  "s63-party": { setting: "at a lively party, a little louder over the music and chatter" },
  // the rest as the scene suggests
  "s66-taxi": { setting: "chatting while driving his taxi" },
  "s67b-bus": { setting: "from the driver's seat of a busy bus" },
  "s84-date": { setting: "relaxed on a date by the sea" },
  "s85-dinner": { setting: "at home at a relaxed dinner with friends" },
  "p30-start-over": { setting: "at home, a relaxed evening with a friend" },
  "s33-small-talk": { setting: "small talk at a bus stop" },
  "s35-gym": { setting: "coaching at the gym" },
  "s87-interview": { setting: "a job interview in an office" },
  "s91b-police": { setting: "at a police station desk" },
  // the aluxes' hidden grotto (bonus conversations)
  "x02-alux-kin": { setting: "speaking softly, close by, in a quiet hidden grotto" },
  "x03-alux-nikte": { setting: "speaking softly, close by, in a quiet hidden grotto" },
  "x04-yaxche": { setting: "speaking softly and slowly in a vast, still cave, to one listener standing close" },
  // x01-surf: relaxed at the palapa; the surf game's commands (the sg_ lines, LINE_SCENES) called out over the water
  "x01-surf": { setting: "relaxed and friendly, chatting at her surf school's palapa on the beach" },
  "x16-cocos": { setting: "at a coconut cart on the Caribbean boardwalk, playfully showing off to a customer" },
  "x05-tienda": { setting: "at the counter of a small gas station store on the road, relaxed and friendly" },
  "x06-custodio": { setting: "outdoors at the gateway of small Maya ruins by the sea, on a calm afternoon" },
  "x07-pintora": { setting: "outdoors on the lawn of small Maya ruins by the sea, painting at an easel, on a calm afternoon" },
  [LOTERIA_SITUATION]: { setting: "outdoors at a lotería table in the town square at dusk" },
  [BILLIARDS_SITUATION]: { setting: "in a small cantina, across a pool table from the learner" },
  [POOL_SITUATION]: { setting: "outdoors at a hotel pool, talking with the kids beside the water" },
  "x08-rosario": { setting: "outdoors, sitting in the shade of an old stone wall by the sea, on a hot calm afternoon" },
  // the convertibles (no conversation: the owners' lines when their car is taken or brought back, and what passers-by
  // call after a car that went by too close)
  "rides": { setting: "calling over from a convertible parked at the curb to someone borrowing the car, relaxed, in a holiday mood" },
  "rides:shout": { setting: "shouting after a car that has just passed far too close in the street: loud and sharp, a warning called out across the street" },
  "x01-surf:sg_": { setting: "calling out over the waves to a learner on a surfboard: energetic, clear and encouraging, every command short and easy to hear" },
  "x14-cenote": { setting: "beside the cenote hut, offering a quiet snorkel outing to one visitor" },
  "x14-cenote:ct_": { setting: "guiding one visitor from the cenote deck to the bay, quietly pointing out what is in view" },
};

/** Parts of a conversation with a setting of their own: a line whose id starts with one of these prefixes is listed
 *  (lines-es.ts) as said in "<conversation>:<prefix>" instead of the conversation, and takes that SCENES entry. A
 *  text said in both parts gets neither setting (styleFor: the settings must agree). */
export const LINE_SCENES: Record<string, string[]> = { "x01-surf": ["sg_"], "x14-cenote": ["ct_"] };
export const sceneSit = (sit: string, lineId: string): string => {
  const p = LINE_SCENES[sit]?.find((x) => lineId.startsWith(x));
  return p ? `${sit}:${p}` : sit;
};

/** The voice ids (src/editions/es/content/voices.ts) → who they are, and in which accent. */
export function whoOf(voiceId: string): string | null {
  return /^es[np]?_/.test(voiceId) ? voiceId.replace(/^es[np]?_/, "") : null;
}
export const accentOf = (voiceId: string): Accent => (voiceId.startsWith("esn_") ? "neutral" : voiceId.startsWith("esp_") ? "spain" : "mx");

/** The role behind a voice id, with the voice of the casting in use. */
export function roleOf(who: string, casting: Casting = CASTING): Role | null {
  if (who === "ad") {
    return { voice: casting === "mexico" ? MEXICO.ad : "Zubenelgenubi", age: "about 40",
      manner: "a warm Mexican town announcer, friendly, clear and conversational", pace: "measured" };
  }
  const r = who === "coach_f" || who === "coach_m" ? COACH[who.slice(-1) as "f" | "m"] : who === "amb_f" || who === "amb_m" ? AMBIENT[who.slice(-1) as "f" | "m"] : CAST[who] ?? RIDERS[who] ?? STREET[who];
  return r ? { ...r, voice: voiceIn(casting, who, r) } : null;
}

/** The Gemini voice a line of `who` is recorded with in `accent`'s set: Spain's set has its own Castilian voices. */
export function voiceFor(who: string, accent: Accent, casting: Casting = CASTING): string | null {
  if (accent === "spain") return SPAIN[who] ?? null;
  return roleOf(who, casting)?.voice ?? null;
}

/** The scenes that apply to `who` in conversation `sit`. */
export const sceneFor = (who: string, sit: string): Scene | null => {
  const s = SCENES[sit];
  return s && (!s.who || s.who.includes(who)) ? s : null;
};

/** Directions that can be switched for the sample's comparisons (voice-batch-es.ts sample --age / --no-accent). */
export interface StyleOpts { age?: boolean; accent?: Accent | "none" }
export const STYLE_DEFAULT: StyleOpts = { age: false, accent: "mx" };

/** The style sent with a line: manner, pace, the setting of the conversations it is said in (when they all agree),
 *  and the accent. Age is the voice's: Google advises keeping it out of the style (the sample compares both). */
export function styleFor(who: string, sits: string[], o: StyleOpts = STYLE_DEFAULT): { style: string; fx?: "phone" | "video"; scene?: string } {
  const r = roleOf(who);
  if (!r) throw new Error(`no casting for ${who}`);
  // the coaches and the passers-by are never on the phone (the example answers are the learner's own voice)
  const scenes = CAST[who] || RIDERS[who] ? sits.map((s) => sceneFor(who, s)) : [];
  // a line said in two settings (a greeting both in the room and on the video call) gets none
  const one = scenes.length && scenes.every((s) => s && s.setting === scenes[0]!.setting) ? scenes[0] : null;
  const parts = [r.manner, `${r.pace} pace`];
  if (o.age) parts.push(`sounds ${r.age}`);
  if (one) parts.push(one.setting);
  const accent = o.accent ?? "mx";
  if (accent !== "none") parts.push(ACCENTS[accent]);
  return { style: parts.join("; "), ...(one?.fx ? { fx: one.fx } : {}), ...(one ? { scene: one.setting } : {}) };
}

/** The conversations a character is in. */
export const where = (id: string) => SITUATIONS.filter((s) => s.npc === id || (s.npcs || []).includes(id)).map((s) => s.id.split("-")[0]);

const together = new Map<string, Set<string>>();
for (const s of SITUATIONS) {
  const ids = [s.npc, ...(s.npcs || [])].filter((id) => NPCS[id]);
  if (s.id === POOL_SITUATION) ids.push(...POOL_KIDS.filter((kid) => kid !== s.npc));
  // customs at the end of the baggage hall (c.speaker("aduana") in s65b)
  if (s.id.startsWith("s65b")) ids.push("aduana");
  if (s.id.startsWith("p26")) ids.push("harbor_bot");
  for (const a of ids) for (const b of ids) if (a !== b) { if (!together.has(a)) together.set(a, new Set()); together.get(a)!.add(b); }
}
export const partners = (id: string) => together.get(id) ?? new Set<string>();

/** Problems with the casting: a character without a role, a voice of the wrong gender, two people in one
 *  conversation with the same voice, a character with a coach's voice. Empty when all is well. */
export function castingProblems(casting: Casting = CASTING): string[] {
  const out: string[] = [];
  const voiceOf = (id: string) => roleOf(id, casting)?.voice;
  const coach = new Set([voiceOf("coach_f"), voiceOf("coach_m")]);
  const questVoices = new Set([voiceOf("renata"), voiceOf("queta")]);
  const list = casting === "mexico" ? MX_VOICES : VOICES;
  for (const n of Object.values(NPCS)) {
    const voice = voiceOf(n.id);
    if (!voice) { out.push(`${n.id} (${n.name}) has no voice`); continue; }
    const v = list.find((x) => x.name === voice) ?? (questVoices.has(voice) ? VOICES.find((x) => x.name === voice) : undefined);
    if (!v) out.push(`${n.id}: unknown voice ${voice}`);
    else if (v.g !== n.gender && v.g !== "n") out.push(`${n.id} (${n.name}, ${n.gender}) has ${voice} (${v.g})`);
    if (coach.has(voice)) out.push(`${n.id} has a coach's voice (${voice})`);
    for (const p of partners(n.id)) if (voiceOf(p) === voice && n.id < p) out.push(`${n.id} and ${p} meet in one conversation and share ${voice}`);
  }
  for (const id of Object.keys(CAST)) if (!NPCS[id]) out.push(`CAST has ${id}, who isn't in npcs.ts`);
  const spCoach = new Set([SPAIN.coach_f, SPAIN.coach_m]);
  for (const k of ["coach_f", "coach_m", "amb_f", "amb_m"]) if (!ES_VOICES.some((x) => x.name === SPAIN[k])) out.push(`Spain's ${k}: no Castilian voice`);
  for (const n of Object.values(NPCS)) {
    const voice = SPAIN[n.id];
    const v = ES_VOICES.find((x) => x.name === voice) ?? (questVoices.has(voice) ? VOICES.find((x) => x.name === voice) : undefined);
    if (!v) { out.push(`${n.id} (${n.name}) has no Castilian voice for Spain's set`); continue; }
    if (v.g !== n.gender && v.g !== "n") out.push(`Spain's set: ${n.id} (${n.name}, ${n.gender}) has ${voice} (${v.g})`);
    if (spCoach.has(voice)) out.push(`Spain's set: ${n.id} has a coach's voice (${voice})`);
    for (const p of partners(n.id)) if (SPAIN[p] === voice && n.id < p) out.push(`Spain's set: ${n.id} and ${p} meet in one conversation and share ${voice}`);
  }
  // Town-wide roles need a voice of their gender in each set.
  for (const [id, r] of Object.entries({ ...RIDERS, ...STREET })) {
    const v = list.find((x) => x.name === voiceOf(id)), sp = ES_VOICES.find((x) => x.name === SPAIN[id]);
    if (!v) out.push(`${id}: unknown voice ${voiceOf(id)}`);
    else if (v.g !== r.g && v.g !== "n") out.push(`${id} (${r.g}) has ${v.name} (${v.g})`);
    if (!sp) out.push(`${id} has no Castilian voice for Spain's set`);
    else if (sp.g !== r.g && sp.g !== "n") out.push(`Spain's set: ${id} (${r.g}) has ${sp.name} (${sp.g})`);
  }
  return out;
}
