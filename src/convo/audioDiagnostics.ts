// Opt-in evidence for a physical-device audio test. Never records speech or sends a report.
import { AUDIO_CHECK_KEY, audioCheckEnabled } from "./audioCheck";
import { IOS_AUDIO_RECOVERY, isIOSAudioDevice } from "./iosAudio";
export const AUDIO_DIAGNOSTICS_VERSION = "2026-12-04-ios-recovery-1";
export const AUDIO_DIAGNOSTICS_LIMIT = 400;

const RECOVERY_OPT_IN = "ew-audio-recovery-opt-in";

export function recoveryLogOptedIn() {
  try { return localStorage.getItem(RECOVERY_OPT_IN) === "1"; } catch { return false; }
}

export function setRecoveryLogOptIn(enabled: boolean) {
  try {
    if (enabled) localStorage.setItem(RECOVERY_OPT_IN, "1");
    else {
      localStorage.removeItem(RECOVERY_OPT_IN);
      localStorage.removeItem(RELAUNCH_KEY);
      previousLaunch = [];
      relaunchEvents.length = 0;
      entries.length = 0;
      sequence = 0;
    }
  } catch { /* local storage can be disabled */ }
  return recoveryLogOptedIn();
}

export function audioDiagnosticsEnabled() {
  let search = "";
  try { search = location.search; } catch {}
  return (IOS_AUDIO_RECOVERY && isIOSAudioDevice() && recoveryLogOptedIn())
    || audioCheckEnabled(search, () => localStorage.getItem(AUDIO_CHECK_KEY));
}

type Value = string | number | boolean | null;
export interface AudioDiagnosticEntry {
  sequence: number;
  ms: number;
  event: string;
  detail: Record<string, Value>;
}
const fields = new Set([
  "recognizerId",
  "leaseId",
  "captures",
  "playbacks",
  "recoveryPending",
  "unconfirmed",
  "reason",
  "requested",
  "type",
  "state",
  "reset",
  "supported",
  "error",
  "clipId",
  "pipeline",
  "volume",
  "muted",
  "currentTime",
  "readyState",
  "playbackRate",
  "duration",
  "sampleRate",
  "contextTime",
  "contextState",
  "paused",
  "ended",
  "hidden",
  "elapsed",
  "mediaError",
  "bytes",
  "audibility",
  "stage",
  "resultIndex",
  "resultSlots",
  "finalSlots",
  "interimSlots",
  "recordingPresent",
  "manifestReady",
  "clockDelta",
  "outcome",
  "hush",
  "worldGain",
  "fxGain",
  "rideGain",
  "turnId",
]);
const entries: AudioDiagnosticEntry[] = [];
const RELAUNCH_KEY = "ew-audio-recovery-log";
const RELAUNCH_LIMIT = 64;
const relaunchEvents: AudioDiagnosticEntry[] = [];
let previousLaunch: AudioDiagnosticEntry[] | undefined;
const recoveryEvent = /^(recovery\.|capture\.|dialogue\.recovery|buffer\.(?:blocked|playing|unavailable)|session\.deferred)/;
const safeWord = /^[a-zA-Z0-9_.-]{1,64}$/;

function readPreviousLaunch() {
  if (previousLaunch) return previousLaunch;
  previousLaunch = [];
  try {
    const raw = localStorage.getItem(RELAUNCH_KEY);
    if (!raw || raw.length > 24000) return previousLaunch;
    const saved: unknown = JSON.parse(raw);
    if (Array.isArray(saved)) for (const entry of saved.slice(-RELAUNCH_LIMIT)) {
      if (!entry || typeof entry.event !== "string" || !safeWord.test(entry.event) || !recoveryEvent.test(entry.event)
        || !Number.isFinite(entry.sequence) || !Number.isFinite(entry.ms) || !entry.detail || typeof entry.detail !== "object") continue;
      previousLaunch.push({ event: entry.event, sequence: entry.sequence, ms: entry.ms, detail: safeDetail(entry.detail) });
    }
  } catch { /* local storage can be disabled */ }
  return previousLaunch;
}

const subscribers = new Set<() => void>();
let sequence = 0,
  origin = 0,
  recognitionId = 0,
  paused = false;
const now = () =>
  typeof performance !== "undefined" ? performance.now() : Date.now();
export const diagnosticError = (error: unknown) => {
  const name =
    typeof error === "string"
      ? error
      : (error as { name?: unknown } | null)?.name;
  return typeof name === "string" && /^[a-zA-Z][\w-]{0,47}$/.test(name)
    ? name
    : "unknown";
};

function safeDetail(detail: Record<string, unknown>) {
  const safe: Record<string, Value> = {};
  for (const [key, value] of Object.entries(detail)) {
    if (!fields.has(key)) continue;
    if (typeof value === "number" && Number.isFinite(value))
      safe[key] = Math.round(value * 1000) / 1000;
    else if (typeof value === "boolean" || value === null) safe[key] = value;
    // No whitespace, slashes, queries or arbitrary exception text can enter an event.
    else if (typeof value === "string" && safeWord.test(value))
      safe[key] = value;
  }
  return safe;
}

export function audioDiagnostic(
  event: string,
  detail: Record<string, unknown> = {},
) {
  if (!audioDiagnosticsEnabled() || !/^[a-z][a-z0-9.-]{0,63}$/.test(event))
    return;
  if (!sequence) origin = now();
  const entry = { sequence: ++sequence, ms: Math.round(now() - origin), event, detail: safeDetail(detail) };
  entries.push(entry);
  if (entries.length > AUDIO_DIAGNOSTICS_LIMIT) entries.shift();
  if (IOS_AUDIO_RECOVERY && isIOSAudioDevice() && recoveryEvent.test(event)) {
    readPreviousLaunch();
    relaunchEvents.push(entry);
    if (relaunchEvents.length > RELAUNCH_LIMIT) relaunchEvents.shift();
    try { localStorage.setItem(RELAUNCH_KEY, JSON.stringify(relaunchEvents)); } catch {}
  }
  for (const listener of subscribers) listener();
}

export function audioSessionSnapshot() {
  const result: Record<string, unknown> = {};
  try {
    const session = (
      navigator as Navigator & {
        audioSession?: { type?: string; state?: string };
      }
    ).audioSession;
    result.supported = !!session;
    if (session) {
      result.type = session.type ?? "unavailable";
      result.state = session.state ?? "unavailable";
    }
  } catch (error) {
    result.error = diagnosticError(error);
  }
  return result;
}

type MicLogEntry = { time: number; id: number; source: string; event: string; reason?: string; error?: string; finalSlots?: number; interimSlots?: number };
const micLog: MicLogEntry[] = [];
if (typeof window !== "undefined") (window as Window & { __micLog?: MicLogEntry[] }).__micLog = micLog;

export function createRecognitionDiagnostics(source = "speech") {
  const id = ++recognitionId;
  return {
    id,
    event(
      name: string,
      detail?: {
        error?: string;
        reason?: string;
        resultIndex?: number;
        resultSlots?: number;
        finalSlots?: number;
        interimSlots?: number;
      },
    ) {
      micLog.push({ time: Date.now(), id, source, event: name, ...detail });
      if (micLog.length > 40) micLog.shift();
      if (!audioDiagnosticsEnabled()) return;
      if (
        ![
          "create",
          "start",
          "service-start",
          "abort",
          "audiostart",
          "audioend",
          "speechstart",
          "speechend",
          "end",
          "error",
          "result",
        ].includes(name)
      )
        return;
      audioDiagnostic(`recognition.${name}`, {
        recognizerId: id,
        source,
        ...audioSessionSnapshot(),
        ...detail,
        ...(detail?.error ? { error: diagnosticError(detail.error) } : {}),
      });
    },
  };
}

export const audioDiagnosticsPaused = () => audioDiagnosticsEnabled() && paused;
export function pauseAudioDiagnostics(value: boolean) {
  paused = audioDiagnosticsEnabled() && value;
  audioDiagnostic("diagnostic.panel", { paused });
}
export const subscribeAudioDiagnostics = (listener: () => void) => {
  subscribers.add(listener);
  return () => {
    subscribers.delete(listener);
  };
};
export const audioDiagnosticsCount = () => sequence;
export function audioDiagnosticsReport() {
  const standalone =
    (typeof navigator !== "undefined" && (navigator as Navigator & { standalone?: boolean }).standalone === true) ||
    (typeof window !== "undefined" && window.matchMedia?.("(display-mode: standalone)").matches === true);
  return {
    version: AUDIO_DIAGNOSTICS_VERSION,
    standalone,
    userAgent:
      typeof navigator === "undefined"
        ? "unavailable"
        : navigator.userAgent?.slice(0, 240),
    note: "Local event timings only. API state does not establish the physical speaker route or audible volume.",
    totalEvents: sequence,
    retainedEvents: entries.length,
    ...(IOS_AUDIO_RECOVERY && isIOSAudioDevice() && audioDiagnosticsEnabled()
      ? { previousLaunch: readPreviousLaunch().map((entry) => ({ ...entry, detail: { ...entry.detail } })) } : {}),
    events: entries.map((entry) => ({ ...entry, detail: { ...entry.detail } })),
  };
}

export function observeAudioDiagnostics() {
  if (!audioDiagnosticsEnabled() || typeof document === "undefined")
    return () => {};
  audioDiagnostic("diagnostic.open", audioSessionSnapshot());
  const visibility = () =>
    audioDiagnostic("document.visibility", { hidden: document.hidden });
  let session: EventTarget | undefined;
  try {
    session = (navigator as Navigator & { audioSession?: EventTarget })
      .audioSession;
  } catch {
    /* already recorded by snapshot */
  }
  const state = () => audioDiagnostic("session.state", audioSessionSnapshot());
  document.addEventListener("visibilitychange", visibility);
  session?.addEventListener?.("statechange", state);
  return () => {
    document.removeEventListener("visibilitychange", visibility);
    session?.removeEventListener?.("statechange", state);
  };
}
