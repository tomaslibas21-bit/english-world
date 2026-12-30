import { normalizeLearnerName } from "./learnerName";
// Saved progress (this browser only). All reads/writes are guarded: private windows or
// blocked storage simply start fresh.
import type { CardInput } from "./cards";
import type { SituationDef } from "../content/types";
import { repairSavedNamePair, savedNameTemplates } from "./savedNameTemplates";
import type { Look } from "../content/npcs";
import { EDITION } from "../edition";
import type { Invitation } from "../content/phoneInvitation";

export interface SitProgress {
  visits: number;
  completions: number;
  /** Hint expressions the learner has used successfully (ids). */
  used: string[];
  twists: string[];
  memory: Record<string, any>;
  lastPlayed?: number;
  /** The learner made this conversation speak slowly („Lėčiau“). */
  slow?: boolean;
}

export interface PhoneProgress {
  played: number;
  lastCard?: number;
  lastCardEnd?: number;
  lastText?: number;
  missed: Record<string, { presentations: number; retryAt: number }>;
  invitation?: Invitation;
  office?: boolean;
  followUp?: "invitation" | "office";
}

export interface TextProgress {
  pending: Record<string, { day: string; played: number }>;
  got: Record<string, { at: number; read?: true; reply?: number }>;
  translated?: true;
}

export interface Progress {
  version: 1;
  profile: { name: string; surname: string; gender: "m" | "f"; look: Look; lookId: string; datePartner?: string } | null;
  settings?: Record<string, any>;
  sits: Record<string, SitProgress>;
  /** Phrasebook: expression id → { en, lt, sitId, count, last } */
  phrases: Record<string, {
    en: string; lt: string; sitId: string; count: number; last: number;
    ipa?: string; sentence?: CardInput["sentence"]; speakerId?: string;
  }>;
  objective: string | null;
  place: {
    zone: string; x: number; z: number; rot: number;
    caveVia?: string;
    boat?: { id: string; x: number; z: number; rot: number; mooring?: { x: number; z: number; rot: number } };
  } | null;
  /** Beach lanchas stay afloat after being launched. */
  launchedLanchas?: Record<string, { x: number; z: number; rot: number }>;
  seenIntro: Record<string, boolean>;
  adsSeen?: import("./adsSeen").AdsSeen;
  started: number;
  /** The 3D town's guide (game/coach.ts): `seen`: the hints shown so far (each comes once, when its thing first
   *  matters); `done`: no more of them (switched off; before 16 Nov 2026: the guide was finished or skipped); `run`:
   *  the hint about running was shown; `view`: the hint beside a conversation's picture / 3D chip was shown
   *  (ui/ViewSwitch.tsx); `rides`: the number of drives, boat trips and swims started. */
  coach?: { done?: boolean; run?: boolean; view?: boolean; seen?: Partial<Record<string, true>>; rides?: number };
  /** How the game is used, for the course's owner: openings, days, minutes in the town and in the pictures, the
   *  radio (state/playStats.ts). */
  play?: import("./playStats").PlayStats;
  /** Puerto Colibrí's grotto (src/game/cave): the glyph stones lit, the aluxes who have let the learner pass. */
  cave?: import("../game/cave/plan").CaveSave;
  /** Saved cue support and route rotation for kit games. */
  miniGameHelp?: Record<string, import("../game/kit/help").HelpProgress>;
  wordGames?: Record<string, import("../game/road/save").WordGameProgress>;
  taxi?: { nextRoute: number; lastFare?: { routeId: string; fare: number; tip: number } };
  pool?: import("../game/pool/store").PoolSave;
  phone?: PhoneProgress;
  texts?: TextProgress;
  photoWalk?: import("../game/photowalk/state").PhotoWalkProgress;
  street?: import("../game/street/memory").StreetMemory;
  /** The surf lesson (game/surf): waves ridden and seconds on them, commands followed of those asked, lessons taken,
   *  and how often each of the instructor's lines has been heard (their help fades with it). */
  surf?: { waves: number; seconds: number; followed: number; asked: number; lessons: number; heard: Record<string, number> };
}

export const PROGRESS_KEY = `${EDITION.storage}-progress-v1`;

export function emptyProgress(): Progress {
  return { version: 1, profile: null, sits: {}, phrases: {}, objective: null, place: null, seenIntro: {}, started: Date.now() };
}

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return emptyProgress();
    const p = JSON.parse(raw);
    if (p?.version !== 1) return emptyProgress();
    const progress: Progress = { ...emptyProgress(), ...p };
    const profile = progress.profile;
    if (profile && typeof profile.name === "string") {
      const name = normalizeLearnerName(profile.name);
      const surname = normalizeLearnerName(typeof profile.surname === "string" ? profile.surname : "");
      if (name !== profile.name || surname !== profile.surname) {
        progress.profile = { ...profile, name, surname };
        saveProgress(progress);
      }
    }
    return progress;
  } catch {
    return emptyProgress();
  }
}

/** The saved situation and hint ID identify candidate personalized phrases. */
export function repairSavedPhraseNames(phrases: Progress["phrases"], sit: SituationDef): Progress["phrases"] {
  let updated = phrases;
  for (const [key, phrase] of Object.entries(phrases)) {
    if (phrase.sitId !== sit.id || !key.startsWith(sit.id + ":")) continue;
    const templates = savedNameTemplates(sit, key.slice(sit.id.length + 1));
    const matches = new Map<string, { en: string; lt: string }>();
    for (const template of templates) {
      const match = repairSavedNamePair(phrase.en, phrase.lt, template);
      if (match) matches.set(JSON.stringify(match), match);
    }
    if (matches.size !== 1) continue;
    const match = matches.values().next().value!;
    if (match.en === phrase.en && match.lt === phrase.lt) continue;
    if (updated === phrases) updated = { ...phrases };
    updated[key] = { ...phrase, ...match };
  }
  return updated;
}

export type SaveProgressResult = "ok" | "full" | "unavailable";

export function isQuotaExceeded(e: unknown): boolean {
  if (!e || typeof e !== "object") return false;
  const err = e as { name?: unknown; code?: unknown; message?: unknown };
  if (typeof err.name === "string" && (err.name === "QuotaExceededError" || err.name === "NS_ERROR_DOM_QUOTA_REACHED" || /quota/i.test(err.name))) return true;
  if (err.code === 22 || err.code === 1014) return true;
  return typeof err.message === "string" && /quota/i.test(err.message);
}

export function saveProgress(p: Progress): SaveProgressResult {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(p));
    return "ok";
  } catch (e) {
    /* storage unavailable or full: progress lives for this session */
    return isQuotaExceeded(e) ? "full" : "unavailable";
  }
}

export function sitProgress(p: Progress, id: string): SitProgress {
  return p.sits[id] ?? { visits: 0, completions: 0, used: [], twists: [], memory: {} };
}

/** Stars: ★ completed · ★★ used 6+ different expressions · ★★★ completed 3 times (or met a twist twice). */
export function stars(sp: SitProgress | undefined): number {
  if (!sp || !sp.completions) return 0;
  let s = 1;
  if (sp.used.length >= 6) s++;
  if (sp.completions >= 3 || (sp.twists.length >= 2 && sp.completions >= 2)) s++;
  return s;
}
