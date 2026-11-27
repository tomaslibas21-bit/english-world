// Which recorded voices the Spanish edition plays (replaces src/content/voices.ts). Every character has a voice id
// of its own, the example answers a female or a male coach voice matching the learner, and the clips live in
// audio-es/ (docs/es/VOICES.md: recorded with Gemini). Until a clip exists, the browser speaks the line in Spanish
// (src/game/audio.ts).
// Two accents, one switch: the Settings choice of Mexican or neutral Latin American Spanish (src/state/variety.ts,
// compose's variety) picks both the text (a line's neutral twin) and the voices: es_<npcId> speak Mexican Spanish,
// esn_<npcId> neutral Latin American Spanish, esp_<npcId> Spain's (Castilian), with the same Gemini voice and manner. One manifest holds both sets
// (the voice id is part of every clip's key), so text and pronunciation always match.
import type { NpcDef } from "./npcs";
import { variety, type Variety } from "../../../convo/compose";

/** The Spanish edition has one kind of voices. */
export const VOICES_V2 = true;

/** The clip folder next to the game. */
export const audioDir = (_v2 = VOICES_V2) => "audio-es/";

/** The voice set of the Spanish the learner chose: "es" (Mexican, the default), "esn" (neutral) or "esp" (Spain's). */
const set = (v: Variety = variety()) => v === "neutral" ? "esn" : v === "spain" ? "esp" : "es";

/** A character's voice id. */
export const npcVoice = (n: NpcDef | undefined, _v2 = VOICES_V2, v = variety()): string => (n ? `${set(v)}_${n.id}` : `${set(v)}_coach_f`);

/** The voice of the example answers: the learner's own gender. */
export const coachVoice = (gender: "m" | "f" | undefined, _v2 = VOICES_V2, v = variety()): string => `${set(v)}_coach_${gender === "m" ? "m" : "f"}`;

/** Every coach voice a hint must be recorded in (in the Spanish chosen now). */
export const coachVoices = (_v2 = VOICES_V2): string[] => [`${set()}_coach_f`, `${set()}_coach_m`];

/** Passers-by in the town. */
export const ambientVoice = (g: "f" | "m", _v2 = VOICES_V2): string => `${set()}_amb_${g}`;

/** Someone who sits in a convertible (content/rides.ts RIDE_OWNERS: `id`): a voice of their own, in the Spanish chosen. */
export const rideVoice = (id: string, _female?: boolean, _v2 = VOICES_V2): string => `${set()}_ride_${id}`;

/** A passer-by calling after a car that went by too close (content/rides.ts RIDE_SHOUTS): two women's and two men's
 *  voices, `n` 0 or 1, in the Spanish chosen. */
export const shoutVoice = (female: boolean, n: number, _v2 = VOICES_V2): string => `${set()}_shout_${female ? "f" : "m"}${n % 2}`;

/** The notebook checks the stored wording against the Mexican recordings. */
export function notebookVoice(npc: NpcDef | undefined, gender: "m" | "f" | undefined) {
  return npc ? npcVoice(npc, VOICES_V2, "default") : coachVoice(gender, VOICES_V2, "default");
}
