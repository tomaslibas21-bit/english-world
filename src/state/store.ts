import { isPhoneDevice } from "../game/quality";
import { STYLES_ENABLED } from "../game/worldStyles";
// UI state shared between the React overlay and the game.
import { create } from "zustand";
import { PassingLine, readingHold } from "../game/life/passingLine";
import type { Sentence } from "../convo/compose";
import type { BestPhrase } from "../convo/bestPhrase";
import type { Suggestion, Tip } from "../content/types";
import type { Look } from "../content/npcs";
import type { Guess, Practice } from "../convo/suggest";
import { useSurf } from "../game/surf/store";
import { normalizeLearnerName } from "./learnerName";
import { loadProgress, PROGRESS_KEY, saveProgress, type Progress, type SaveProgressResult } from "./progress";
import { isRuinsChat } from "../content/ruinsChats";
import { L } from "../ui/i18n";
import { advanceTownToasts, enqueueTownToasts, toastDuration, townNote, type TownToast } from "./townNotes";

export type Screen = "loading" | "title" | "create" | "play";

export type PhotoReadingMode = "both" | "target" | "helper";

export interface Settings {
  photoReading: PhotoReadingMode;
  lt: boolean;
  ltNatural: boolean;
  karaokeMeaning: boolean;
  ipa: boolean;
  /** IPA starts on in passing speech until the learner uses an IPA toggle. */
  townIpa: boolean;
  suggestions: boolean;
  hintsOpen: boolean;
  confirmSpeech: boolean;
  slowVoice: boolean;
  volume: number;
  /** How loud the game's sounds are beside the voices: steps, the sea, the town, the effects (0–1; 0: none). */
  sounds: number;
  phoneCalls: boolean;
  textMessages: boolean;
  textSize: number;
  quality: "high" | "low";
  cameraFollow: boolean;
  onDevice: boolean;
  /** Under your suggested answers (the guide and "More phrases"): the Lithuanian translation, and IPA.
   *  lt / ipa above are for what the other person says. */
  sayLt: boolean;
  sayIpa: boolean;
  /** The town's illustrated-scene preference. Light mode always uses available illustrations. */
  scenes?: boolean;
  /** Look of the 3D world (trial styles; "blocks" = the original). */
  worldStyle: WorldStyle;
  /** The 3D town, or the light mode: the situation list and the conversations with their pictures, no 3D. */
  play: PlayMode;
}

export type WorldStyle = "blocks" | "toon" | "storybook" | "realistic" | "cinematic";
export type PlayMode = "town" | "light";

/** The private page with the new look alone (tools/real/briefs/page.md) is built with VITE_DEFAULT_STYLE=cinematic: whoever has
 *  chosen nothing starts in that look, on phones in the 3D town too. Without the variable: the original look. */
const DEFAULT_STYLE = STYLES_ENABLED ? import.meta.env?.VITE_DEFAULT_STYLE as WorldStyle | undefined : undefined;

/** Phones (a touch screen and a narrow one) start in the light mode, other devices in the 3D town. */
function defaultPlayMode(): PlayMode {
  return isPhoneDevice() && !DEFAULT_STYLE ? "light" : "town";
}

export const DEFAULT_SETTINGS: Settings = {
  photoReading: "both",
  lt: true, ltNatural: false, karaokeMeaning: false, ipa: false, townIpa: true, suggestions: false, hintsOpen: false,
  confirmSpeech:false, slowVoice: false, volume: 0.9, sounds: 0.8, phoneCalls: true, textMessages: true,
  textSize: typeof window === "undefined" || window.innerWidth > 900 ? 1.15 : 1,
  quality: "high", cameraFollow: true, onDevice: false, sayLt: true, sayIpa: true, worldStyle: DEFAULT_STYLE || "blocks",
  play: defaultPlayMode(),
};

/** Is a conversation held in front of its picture? The learner's choice if they made one. Without one, the 3D
 *  town talks with the person in 3D and the picture comes when asked for (owner, 15 Nov 2026: "when you get to the
 *  person, you immediately see the images, not the other way around"); the pictures-only mode shows its pictures. */
export const picturesOn = (s: Pick<Settings, "scenes" | "play">): boolean => s.play === "light" || s.scenes === true;

export interface TranscriptLine {
  id: number;
  who: "npc" | "you" | "note";
  npc?: string;
  sentence?: Sentence;
  text?: string;
  understood?: boolean;
  answerDisplay?: "matched" | "clarify" | "retry";
  tips?: Tip[];
  lineKey?: string;
  slow?: boolean;
  /** Presentation and playback share this line's acting status across asynchronous requests. */
  acting?: { at: number; replay: boolean; unavailable: boolean };
  /** How the learner answered (a tiny mic or keyboard in the bubble); "picked": a "Did you mean…?" suggestion;
   *  "helped": chosen from the never-stuck help after two misses (it earns no phrase). */
  via?: "voice" | "typed" | "picked" | "helped";
  heard?: string;
  alternatives?: string[];
}

export type MicStatus = "off" | "unsupported" | "starting" | "listening" | "reconnecting" | "processing" | "denied" | "error" | "nothing";

export interface ConvUI {
  active: boolean;
  sitId: string;
  /** Who is speaking now (changes when a second person talks). */
  npcId: string;
  /** Who the conversation is with (fixed for the whole conversation). */
  hostId: string;
  mode: "talk" | "phone" | "video";
  transcript: TranscriptLine[];
  bestPhrase: BestPhrase | null;
  speechChoices?: string[];
  phase: "npc" | "you" | "thinking" | "ended";
  suggest: Suggestion[];
  hints: string[];
  chosen: Record<string, string>;
  openHint: string | null;
  mic: { status: MicStatus; heard: string; error?: string };
  failures: number;
  /** Answers not understood in a row (never-stuck help after the second, Conversation.tsx). */
  misses: number;
  /** This conversation speaks slowly („Lėčiau“ in the header; remembered per situation). */
  slowMode: boolean;
  lastHeard: string;
  prefix: boolean;
  completed: boolean;
  speaking: number | null;
  reveal: Record<number, boolean>;
  note: { en: string; lt?: string } | null;
  typing: boolean;
  newExpressions: string[];
  /** Mission checklist (see Conversation.checklist). */
  checklist: { id: string; lt: string; done: boolean; current: boolean }[];
  /** Which suggestion the "your turn" guide is showing (index into `suggest`). */
  focus: number;
  /** The step or pending question the conversation is at (drives the phase pictures). */
  stepId: string | null;
  /** Position in the situation’s authored steps, independent of pending questions and checklist labels. */
  stepProgress: { step: number; of: number } | null;
  /** The line the person is saying, or said last (a scene file may give a line its own picture: `lines`). */
  lineKey: string | null;
  /** "Did you mean…?" after an answer that wasn't understood (src/convo/suggest.ts). */
  guess: Guess | null;
  /** "Listen and repeat" of a guide example (practice only, never an answer). */
  practice: Practice | null;
  /** Counts the conversations started, so that per-conversation display state (the scene picture)
   *  starts fresh when the same situation is played again. */
  run: number;
  /** "Slėpti pagalbą": the "your turn" guide (what to do now and model answers) is hidden in this
   *  conversation only; the next one starts with it shown again. */
  guideHidden: boolean;
  /** The scene card (SituationDef.intro, src/ui/SceneIntro.tsx) is open: the person's first line waits for it. */
  introOpen: boolean;
  introOverride?: string;
}

export const EMPTY_CONV: ConvUI = {
  active: false, sitId: "", npcId: "", hostId: "", mode: "talk", transcript: [], bestPhrase: null, phase: "npc", suggest: [], hints: [], chosen: {}, openHint: null,
  mic: { status: "off", heard: "" }, failures: 0, misses: 0, slowMode: false, lastHeard: "", prefix: false, completed: false, speaking: null, reveal: {}, note: null,
  typing: false, newExpressions: [], checklist: [], focus: 0, stepId: null, stepProgress: null, lineKey: null, guess: null, practice: null, run: 0, guideHidden: false, introOpen: false,
};

export interface Toast {
  id: number;
  kind: "info" | "success" | "tip" | "stamp";
  title: string;
  body?: string;
  better?: string;
  sitId?: string;
  source?: string;
  ms?: number;
  caveApproach?: true;
  caveKeeper?: string;
  rideHint?: "waiting" | "stuck" | "other";
  /** The resolved spoken pair, before the title gets its display punctuation. */
  phrase?: { en: string; lt: string };
  passing?: PassingLine;
  voice?: Promise<boolean>;
}

export interface HudState {
  caveStonePortrait?: boolean;
  zoneName: string;
  zoneBanner: { title: string; sub?: string } | null;
  /** What E / the tap does here; `lt` is a second line (a door's place in Lithuanian and what its name means). */
  prompt: { label: string; lt?: string; npc?: string; libraryDoor?: boolean; librarySeat?: number; adSpotId?: string; anchor?: { x: number; y: number; z: number }; kind: "library" | "library-stand" | "bench" | "read" | "talk" | "enter" | "exit" | "taxi" | "drive" | "boat" | "out" | "climb" | "surf" | "paddle" | "listen" | "barista" | "pool" | "billiards" | "arcade" | "gym" | "cinema" | "movie-tickets" | "phonebooth" | "karaoke" | "passport" } | null;
  /** What the player does instead of walking (game/rides, water.ts SWIM): at a car's wheel, at a boat's helm,
   *  swimming, under water on a dive, or on a surfboard in the surf lesson (game/surf). */
  ride: null | "car" | "boat" | "swim" | "dive" | "surf" | "taxi";
  modeScreen: import("../game/kit/modes").ModeScreen | null;
  /** When the current drive, boat trip or swim started. Diving and resurfacing stay in the same swim. */
  rideStartedAt: number | null;
  /** Standing or walking in shallow water, with the usual walking controls. */
  wading: boolean;
  /** At a wheel or a helm, going fast enough for a slide (the phone's brake button says so). */
  fast: boolean;
  speedLines?: boolean;
  roadApproach?: boolean;
  /** The player is on the move (the task card folds away meanwhile). */
  walking: boolean;
  ruinsFoldedObjective?: string;
  adReadingView?: true;
  objective: { followUp?: true; targetLoc?: string; sitId: string; title: string; goal: string; where: string; dist: number | null; angle: number | null; inside: boolean } | null;
  minimap: { px: number; pz: number; heading: number; targetX?: number; targetZ?: number; zone: string; gates?: number; questX?: number; questZ?: number };
  fade: number;
  fadeOnFrames: boolean;
  phoneCard: string | null;
  textArrival?: string | null;
  textThread?: string | null;
  phoneMissedFocus?: string;
  reaction?: import("../game/life/townReactions").ActiveReactionLine | null;
  ad?: import("../content/ads/types").Ad;
  mapPlace?: string;
  truckAd?: { ad: import("../content/ads/types").Ad; line: number; passing: PassingLine; open: () => void };
  panel: null | "ad" | "noticeboard" | "map" | "journal" | "phone" | "settings" | "phrasebook" | "help" | "scenarios" | "phonebooth" | "passport";
  showTouch: boolean;
  input?: "touch" | "keyboard" | "gamepad";
  /** Puerto Colibrí's chamber and quest card, and the card of the glyph stone the learner is at. */
  cave: import("../game/cave/quest").CaveCard | null;
  caveBearing?: { x: number; z: number };
  glyph: import("../game/cave/quest").GlyphQuiz | null;
  /** The town guide's hint on show (game/coach.ts): which, and `ok` for the moment it was just done. */
  coach: { step: "walk" | "run" | "jump" | "talk" | "list" | "car" | "boat" | "water" | "surf" | "radio"; ok: boolean } | null;
  /** The first visit's look at the town from the air is on (game/flyover.ts): the screen is its own meanwhile. */
  flight: boolean;
}

interface Store {
  screen: Screen;
  settings: Settings;
  progress: Progress;
  conv: ConvUI;
  hud: HudState;
  toasts: Toast[];
  townToasts: TownToast[];
  loadingText: string;
  setScreen(s: Screen): void;
  setSettings(p: Partial<Settings>): void;
  setConv(p: Partial<ConvUI> | ((c: ConvUI) => Partial<ConvUI>)): void;
  setHud(p: Partial<HudState>): void;
  toast(t: Omit<Toast, "id">): void;
  dismissToast(id: number): void;
  dismissCaveApproachToasts(): void;
  dismissCaveKeeperToasts(keeper: string): void;
  dismissRideToasts(only?: Toast["rideHint"]): void;
  updateProgress(f: (p: Progress) => void): void;
  setProfile(p: { name: string; surname: string; gender: "m" | "f"; look: Look; lookId: string }): void;
}

let toastId = 1;
const stackTimers = new Map<number, { timer?: ReturnType<typeof setTimeout>; resumesTown: boolean; deadline: number }>();
const initial = loadProgress();

export function townRide(ride: HudState["ride"]) {
  return ride === "surf" || ride === "taxi" ? null : ride === "dive" ? "swim" : ride;
}

export function usesTownNotes(s: Pick<Store, "screen" | "settings" | "conv" | "hud">) {
  const surf = useSurf.getState();
  const { glyph } = s.hud;
  const reading = glyph && (!glyph.solved || glyph.expanded);
  return s.screen === "play" && s.settings.play === "town" && !s.conv.active && !s.hud.panel && !reading && !s.hud.flight && s.hud.modeScreen?.kind !== "menu" && !surf.active && !surf.picking;
}

/** Saved settings plus new defaults. v2 (owner feedback: a calmer conversation panel): the natural
 *  Lithuanian sentence and the suggestion list start collapsed; both are one tap away.
 *  v3: "Slėpti pagalbą" no longer stays saved (a hidden guide made later conversations look as if
 *  they had no suggestions); it hides the guide for one conversation (ConvUI.guideHidden).
 *  v4 (27 Oct 2026): speech is recognised by the browser's server recogniser, as in the course's flashcards: it
 *  hears accents much better. Recognition on the device became an opt-in (it used to be on whenever installed).
 *  v5: each learner turn starts listening automatically; the former manual-only preference is retired.
 *  v6 (15 Nov 2026): conversations in the 3D town start with the person in 3D. Pictures used to be on unless
 *  switched off, and that "on" was saved with any other setting, so a saved "on" from before says nothing about
 *  what the learner chose: it is forgotten (`picturesOn` then decides by the mode). From v6 on, "on" is saved only
 *  when the learner picks the picture, and it is kept. */
export function migrateSettings(saved?: Record<string, any>): Settings {
  const s = { ...DEFAULT_SETTINGS, ...(saved || {}) } as Settings & { v?: number; guide?: boolean; autoListen?: unknown };
  if ((s.v ?? 1) < 2) { s.ltNatural = false; s.suggestions = false; s.v = 2; }
  if ((s.v ?? 1) < 3) { delete s.guide; s.v = 3; }
  if ((s.v ?? 1) < 4) { s.onDevice = false; s.v = 4; }
  // Legacy saves may contain the old automatic IPA default. Preserve false where a choice cannot be inferred.
  if (typeof saved?.townIpa !== "boolean") s.townIpa = typeof saved?.ipa === "boolean" ? saved.ipa : DEFAULT_SETTINGS.townIpa;
  delete s.autoListen;
  if (s.photoReading !== "target" && s.photoReading !== "helper") s.photoReading = "both";
  if ((s.v ?? 1) < 5) s.v = 5;
  if ((s.v ?? 1) < 6) { if (s.scenes !== false) delete s.scenes; s.v = 6; }
  return s;
}

const initialSettings = migrateSettings(initial.settings);
if (initial.settings) initial.settings = initialSettings;

export const useStore = create<Store>((set, get) => ({
  screen: "loading",
  settings: initialSettings,
  progress: initial,
  conv: EMPTY_CONV,
  hud: {
    zoneName: "", zoneBanner: null, prompt: null, ride: null, modeScreen: null, rideStartedAt: null, wading: false, fast: false, walking: false, objective: null, minimap: { px: 0, pz: 0, heading: 0, zone: "town" }, fade: 0, fadeOnFrames: false, phoneCard: null, panel: null,
    showTouch: typeof window !== "undefined" && (("ontouchstart" in window) || navigator.maxTouchPoints > 0),
    coach: null, flight: false, cave: null, glyph: null,
  },
  toasts: [],
  townToasts: [],
  loadingText: "",
  setScreen: (screen) => set({ screen }),
  setSettings: (p) => {
    const settings = { ...get().settings, ...p } as Settings & { autoListen?: unknown };
    if (typeof p.ipa === "boolean") settings.townIpa = p.ipa;
    delete settings.autoListen;
    set({ settings });
    get().updateProgress((pr) => { pr.settings = settings; });
  },
  setConv: (p) => set((st) => ({ conv: { ...st.conv, ...(typeof p === "function" ? p(st.conv) : p) } })),
  setHud: (p) => set((st) => {
    const hud = { ...st.hud, ...p };
    if (hud.panel !== "ad") hud.ad = undefined;
    if (hud.panel !== "map") hud.mapPlace = undefined;
    if (hud.panel !== "phone") { hud.textThread = null; hud.phoneMissedFocus = undefined; }
    if (p.fade !== undefined) hud.fadeOnFrames = p.fadeOnFrames ?? false;
    const ride = townRide(hud.ride);
    if (ride === townRide(st.hud.ride)) return { hud };
    hud.rideStartedAt = ride ? Date.now() : null;
    if (!ride || st.settings.play !== "town") return { hud };
    const progress = { ...st.progress, coach: { ...st.progress.coach, rides: (st.progress.coach?.rides ?? 0) + 1 } };
    const saved = saveProgress(progress);
    queueMicrotask(() => noteSaveResult(saved));
    return { hud, progress };
  }),
  toast: (t) => {
    const toast = { ...t, id: toastId++ };
    if (t.phrase) {
      const { en, lt } = t.phrase;
      const hold = readingHold(en, get().settings.lt ? lt : "");
      toast.passing = new PassingLine(en, lt, Date.now() / 1000, false, hold);
    }
    if (toast.passing) {
      toast.passing.trackVoice(t.voice, () => Date.now() / 1000);
      passingToastWatches.set(toast.id, toast.passing.subscribe(() => refreshPassingToast(toast.id)));
    }
    if (usesTownNotes(get())) {
      set((st) => ({ townToasts: enqueueTownToasts(st.townToasts, [toast], Date.now()) }));
    } else {
      toast.passing?.show(Date.now() / 1000);
      timeStackToast(toast, toastDuration(toast));
      set((st) => ({ toasts: appendStackToast(st.toasts, toast) }));
    }
  },
  dismissToast: (id) => {
    stopStackTimer(id);
    passingToastWatches.get(id)?.();
    passingToastWatches.delete(id);
    set((st) => ({ toasts: st.toasts.filter((x) => x.id !== id), townToasts: st.townToasts.filter((x) => x.toast.id !== id) }));
  },
  dismissCaveApproachToasts: () => dismissMatchingToasts((toast) => toast.caveApproach === true),
  dismissCaveKeeperToasts: (keeper) => dismissMatchingToasts((toast) => toast.caveKeeper === keeper),
  dismissRideToasts: (only) => dismissMatchingToasts((toast) =>
    !!toast.rideHint && (only === undefined || toast.rideHint === only)),
  updateProgress: (f) => {
    const p = structuredClone(get().progress);
    f(p);
    set({ progress: p });
    noteSaveResult(saveProgress(p));
  },
  setProfile: (prof) => get().updateProgress((p) => {
    p.profile = { ...p.profile, ...prof, name: normalizeLearnerName(prof.name), surname: normalizeLearnerName(prof.surname) };
  }),
}));

let townToastTimer: ReturnType<typeof setTimeout> | undefined;
let townToastDeadline: number | null = null;
let townToastsHeld = false;
let warnedFullStorage = false;
const passingToastWatches = new Map<number, () => void>();

function noteSaveResult(res: SaveProgressResult) {
  if (res === "ok") { warnedFullStorage = false; return; }
  if (res !== "full" || warnedFullStorage) return;
  warnedFullStorage = true;
  useStore.getState().toast({
    kind: "info",
    title: L("Naršyklės atmintis pilna"),
    body: L("Šio apsilankymo pažanga neišsisaugos, kol neatlaisvinsi vietos naršyklėje."),
  });
}

function appendStackToast(toasts: Toast[], toast: Toast) {
  const recent = toasts.filter((item) => !item.passing).slice(-3);
  return [...toasts.filter((item) => item.passing || recent.includes(item)), toast];
}

function refreshPassingToast(id: number) {
  const st = useStore.getState();
  const toast = st.toasts.find((item) => item.id === id) ?? st.townToasts.find((item) => item.toast.id === id)?.toast;
  if (!toast) { passingToastWatches.get(id)?.(); passingToastWatches.delete(id); return; }
  if (toast.passing?.dismissed) { st.dismissToast(id); return; }
  const timer = stackTimers.get(id);
  if (st.toasts.includes(toast)) timeStackToast(toast, 0, timer?.resumesTown);
  useStore.setState({
    toasts: st.toasts.map((item) => item.id === id ? { ...item } : item),
    townToasts: st.townToasts.map((item) => item.toast.id === id ? { ...item, toast: { ...toast } } : item),
  });
}

export function holdTownToasts(held: boolean) {
  if (townToastsHeld === held) return;
  townToastsHeld = held;
  syncTownToasts();
}

function stopStackTimer(id: number) {
  clearTimeout(stackTimers.get(id)?.timer);
  stackTimers.delete(id);
}

function dismissMatchingToasts(matches: (toast: Toast) => boolean) {
  const { toasts, townToasts } = useStore.getState();
  const visible = toasts.some(matches);
  const queued = townToasts.some(({ toast }) => matches(toast));
  if (!visible && !queued) return;
  for (const toast of toasts) if (matches(toast)) stopStackTimer(toast.id);
  useStore.setState({
    toasts: visible ? toasts.filter((toast) => !matches(toast)) : toasts,
    townToasts: queued ? townToasts.filter(({ toast }) => !matches(toast)) : townToasts,
  });
}

function timeStackToast(toast: Toast, ms: number, resumesTown = false) {
  stopStackTimer(toast.id);
  const now = Date.now();
  const deadline = toast.passing ? toast.passing.end * 1000 : now + ms;
  const timer = Number.isFinite(deadline) ? setTimeout(() => useStore.getState().dismissToast(toast.id), Math.max(0, deadline - now)) : undefined;
  stackTimers.set(toast.id, { timer, resumesTown, deadline });
}

function syncTownToasts() {
  const st = useStore.getState();
  const inTown = usesTownNotes(st);
  const now = Date.now();
  const deferStamp = (toast: Toast) => st.conv.active && isRuinsChat(st.conv.sitId)
    && toast.kind === "stamp" && toast.sitId !== st.conv.sitId;
  const previous = st.toasts.filter(deferStamp);
  if (previous.length) {
    const paused = previous.flatMap((toast) => {
      const remaining = (stackTimers.get(toast.id)?.deadline ?? now) - now;
      stopStackTimer(toast.id);
      return remaining > 0 ? [{ toast, queuedAt: null, startedAt: null, remaining }] : [];
    });
    useStore.setState({ toasts: st.toasts.filter((toast) => !deferStamp(toast)),
      townToasts: [...st.townToasts, ...paused] });
    return;
  }
  // A toast already on screen can stay up as a panel or conversation opens or closes.
  const active = st.townToasts[0];
  if (!inTown && active?.startedAt != null && !deferStamp(active.toast)) {
    const remaining = active.toast.passing ? active.toast.passing.remaining(now / 1000) * 1000 : active.startedAt + active.remaining - now;
    if (remaining > 0) {
      timeStackToast(active.toast, remaining, true);
      useStore.setState({ toasts: appendStackToast(st.toasts, active.toast), townToasts: st.townToasts.slice(1) });
      return;
    }
  }
  const carry = inTown && st.toasts.length > 0;
  let queue = st.townToasts;
  if (carry) {
    const resuming = st.toasts.find((toast) => stackTimers.get(toast.id)?.resumesTown);
    queue = enqueueTownToasts(queue, st.toasts.filter((toast) => toast !== resuming), now);
    if (resuming) {
      const remaining = stackTimers.get(resuming.id)!.deadline - now;
      if (remaining > 0) queue = [{ toast: resuming, queuedAt: null, startedAt: null, remaining }, ...queue];
    }
  }
  const next = advanceTownToasts(queue, inTown && townNote(st.hud) === "toast" && !townToastsHeld, now);
  if (carry || next !== queue) {
    if (carry) for (const toast of st.toasts) stopStackTimer(toast.id);
    useStore.setState(carry ? { townToasts: next, toasts: [] } : { townToasts: next });
    return;
  }

  const first = next[0];
  const end = first?.startedAt != null ? (first.toast.passing?.end ?? (first.startedAt + first.remaining) / 1000) : Infinity;
  const deadline = Number.isFinite(end) ? end * 1000 : null;
  if (deadline === townToastDeadline) return;
  clearTimeout(townToastTimer);
  townToastDeadline = deadline;
  if (deadline !== null) townToastTimer = setTimeout(() => {
    townToastDeadline = null;
    syncTownToasts();
  }, Math.max(0, deadline - now));
}

useStore.subscribe((s, prev) => {
  // (whom to walk up to is said for the walk there: not over a talk that has begun)
  if (s.conv.active && !prev.conv.active) dismissMatchingToasts((toast) => toast.kind === "info" && !!toast.sitId);
  if (s.townToasts !== prev.townToasts || s.toasts !== prev.toasts) {
    const present = new Set([...s.toasts.map((toast) => toast.id), ...s.townToasts.map(({ toast }) => toast.id)]);
    for (const [id, stop] of passingToastWatches) if (!present.has(id)) { stop(); passingToastWatches.delete(id); }
  }
  if (s.townToasts !== prev.townToasts || s.toasts !== prev.toasts || usesTownNotes(s) !== usesTownNotes(prev) || townNote(s.hud) !== townNote(prev.hud)
    || (s.conv.active && isRuinsChat(s.conv.sitId) && s.conv.sitId !== prev.conv.sitId)) syncTownToasts();
});
useSurf.subscribe((s, prev) => {
  if (s.active !== prev.active || s.picking !== prev.picking) syncTownToasts();
});

// another tab of the game saved progress: go on from there, or this tab's next save (even as it closes) would put the older
// progress back. (Not a game older than this one: a tab left open after another one started over.)
try {
  if (typeof window !== "undefined") window.addEventListener("storage", (e) => {
    if (e.key !== PROGRESS_KEY || !e.newValue) return;
    const progress = loadProgress(), { screen, progress: own } = useStore.getState();
    if (!progress.profile || !(progress.started >= own.started)) return;
    // (in a running town the task stays the one on this tab's card: the arrow would lead to another)
    if (screen === "play") progress.objective = own.objective;
    useStore.setState({ progress });
  });
} catch { /* no window events: this tab only */ }
