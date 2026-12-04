// abort() requests a stop; end disconnects the recognition service. Diagnostics also record
// audioend (capture finished): neither a timeout nor a DOM category proves the physical route.
import { audioDiagnostic, audioDiagnosticsEnabled, audioSessionSnapshot, diagnosticError } from "./audioDiagnostics";
const captures = new Set<Promise<void>>();
export const CAPTURE_RELEASE_TIMEOUT = 1200;
/** A private (strict) capture waits this much longer for the recogniser's real end. iPhones can omit onend
 *  entirely, and a lease that never ends would keep every voice in the game silent (owner, 28 Nov 2026). */
export const STRICT_CAPTURE_RELEASE_TIMEOUT = 2500;
/** iPhone: after the microphone is released the native session is still leaving its call (voice-processing)
 *  mode for a moment; a sentence started inside that window comes out loud, then drops (owner's report, 28 Nov
 *  2026: 21.020 s play vs 20.994 s release). Recorded voices start at least this long after a release. */
export const CAPTURE_SETTLE_MS = 500;
let lastCaptureRelease = Number.NEGATIVE_INFINITY;
/** Milliseconds since the last microphone release (Infinity before the first one). */
export function msSinceCaptureRelease(): number { return Date.now() - lastCaptureRelease; }
let recoveryPending = false;
let playbacks = 0;
let leaseId = 0, unconfirmed = 0;
let lateRideEnd = Number.NEGATIVE_INFINITY;

export const IOS_RIDE_HANDOFF = import.meta.env.VITE_IOS_RIDE_HANDOFF !== "0";

export function msSinceRideCaptureRelease(): number {
  return Math.min(msSinceCaptureRelease(), Date.now() - lateRideEnd);
}

/** A native end can arrive while a recording is loading or settling. Repair only if it is still pending. */
export function recoverRidePlaybackRoute() {
  if (recoveryPending) playbackRoute(true);
}
const confirmedWaiters = new Set<() => void>();
function settleConfirmed() {
  if (captures.size || unconfirmed) return;
  for (const ready of confirmedWaiters) ready();
  confirmedWaiters.clear();
}
/** Private capture owners cannot treat a watchdog as proof that any microphone has released. */
export function waitForConfirmedCaptureRelease(): Promise<void> {
  return captures.size || unconfirmed ? new Promise((resolve) => confirmedWaiters.add(resolve)) : Promise.resolve();
}
export const microphoneHandoffState = () => ({ captures: captures.size, unconfirmed });

const microphoneWatchers = new Set<(listening: boolean) => void>();
/** Told the moment a microphone is asked for, before the audio route changes, and again when the last one is
 *  released. The town's radio stops for it (src/radio/): music never plays into speech recognition. */
export function watchMicrophone(watcher: (listening: boolean) => void) {
  microphoneWatchers.add(watcher);
  return () => { microphoneWatchers.delete(watcher); };
}
function tellMicrophoneWatchers(listening: boolean) {
  for (const watcher of microphoneWatchers) { try { watcher(listening); } catch { /* a watcher never blocks the microphone */ } }
}

/** Protect an output from a late capture-end callback. Releasing does not reconfigure audio:
 *  any pending recovery belongs to the next idle playback start, never an audible sentence. */
export function holdPlaybackRoute() {
  playbacks++;
  let held = true;
  return () => {
    if (!held) return;
    held = false;
    playbacks--;
  };
}

function route(type: "auto" | "playback", reset = false) {
  const diagnostic = audioDiagnosticsEnabled();
  if (diagnostic) audioDiagnostic("session.request", { requested: type, reset, playbacks, recoveryPending, ...microphoneHandoffState(), ...audioSessionSnapshot() });
  try {
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (!session) return true;
    // WebKit skips an unchanged category override. Speech recognition can leave the native
    // session on its quieter capture route even though this DOM property still says playback.
    // Clear that stale override before restoring it; never do this while a newer mic owns audio.
    if (reset && session.type === "playback") session.type = "auto";
    session.type = type;
    if (diagnostic) audioDiagnostic("session.readback", { requested: type, ...audioSessionSnapshot() });
    return true;
  } catch (error) {
    audioDiagnostic("session.error", { requested: type, error: diagnosticError(error) });
    return false;
  }
}

/** False while a recogniser still owns audio. A real media start may recover a stale native route. */
export function playbackRoute(recoverCaptureRoute = false): boolean {
  if (captures.size) return false;
  if (playbacks) {
    audioDiagnostic("session.deferred", { requested: "playback", playbacks, recoveryPending });
    return true;
  }
  const reset = recoverCaptureRoute && recoveryPending;
  if (route("playback", reset) && reset) recoveryPending = false;
  return true;
}

export const microphoneHasStarted = () => leaseId > 0;

export async function waitForCaptureRelease() {
  while (captures.size) await Promise.all([...captures]);
}

export async function waitForMicrophone() {
  if (captures.size) await waitForCaptureRelease();
  playbackRoute();
}

export function captureAudio(recognizerId?: number, options: { requireEnd?: boolean; onUncertain?(): void } = {}) {
  const id = ++leaseId;
  const detail = () => ({ leaseId: id, recognizerId, ...microphoneHandoffState() });
  tellMicrophoneWatchers(true);
  recoveryPending = true;
  route("auto"); // "playback" is incompatible with capture on Safari.
  let resolve!: () => void;
  const done = new Promise<void>((r) => { resolve = r; });
  captures.add(done);
  audioDiagnostic("capture.acquire", detail());
  let timer: ReturnType<typeof setTimeout> | undefined;
  let strictTimer: ReturnType<typeof setTimeout> | undefined;
  let released = false;
  let ended = false;
  let timedOut = false;
  let abortFailed = false;
  const release = (reason: "recognition-end" | "timeout-unknown" | "abort-error-unknown") => {
    if (released) return;
    released = true;
    clearTimeout(timer);
    clearTimeout(strictTimer);
    captures.delete(done);
    lastCaptureRelease = Date.now();
    if (!captures.size) tellMicrophoneWatchers(false);
    if (reason !== "recognition-end") { timedOut = true; unconfirmed++; }
    settleConfirmed();
    audioDiagnostic("capture.release", { ...detail(), reason });
    // An old recogniser ending must not change a newer recogniser's capture route.
    // Restore the requested category, but keep the one-shot recovery for the actual
    // media start: the native capture service may finish after this callback.
    playbackRoute();
    resolve();
  };
  const uncertain = (reason: "timeout-unknown" | "abort-error-unknown") => {
    if (!options.requireEnd) { release(reason); return; }
    options.onUncertain?.();
    // Still uncertain after the longer wait: release as unconfirmed (a late real end still counts it down).
    strictTimer ??= setTimeout(() => release(reason), STRICT_CAPTURE_RELEASE_TIMEOUT);
  };
  return {
    /** Strict owners keep their silence lease until this actual capture release. */
    released: done,
    ended() {
      if (ended) return;
      ended = true;
      if (timedOut) { timedOut = false; unconfirmed--; }
      settleConfirmed();
      audioDiagnostic("capture.recognition-end", detail());
      // A timeout only unblocks the UI. A late real end can invalidate the native route,
      // but changing category during playback can reconfigure active iOS audio.
      // Mark the next idle start for recovery; a newer microphone keeps its ownership.
      if (released) {
        if (IOS_RIDE_HANDOFF && id === leaseId) lateRideEnd = Date.now();
        recoveryPending = true;
        playbackRoute();
      } else release("recognition-end");
    },
    failed(error?: unknown) {
      abortFailed = true;
      audioDiagnostic("capture.abort-error", { ...detail(), error: diagnosticError(error) });
      if (!released && timer === undefined) timer = setTimeout(() => uncertain("abort-error-unknown"), CAPTURE_RELEASE_TIMEOUT);
    },
    stopping() {
      // Some engines never send onend after denial/abort. Bound the handoff without adding
      // a fixed delay to browsers that do release promptly.
      if (!released && timer === undefined) {
        audioDiagnostic("capture.stop-request", detail());
        timer = setTimeout(() => uncertain(abortFailed ? "abort-error-unknown" : "timeout-unknown"), CAPTURE_RELEASE_TIMEOUT);
      }
    },
  };
}
