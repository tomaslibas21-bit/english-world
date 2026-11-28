export const AUDIO_CHECK_KEY = "ew-audio-check";

/** The installed app can opt in without an address bar. A blocked storage read is off. */
export function audioCheckEnabled(search: string, readFlag: () => string | null) {
  if (new URLSearchParams(search).get("audioDebug") === "1") return true;
  try { return readFlag() === "1"; } catch { return false; }
}

/** Rolling three-second window. A completed gesture consumes all five taps. */
export function audioCheckTap(previous: readonly number[], at: number) {
  const taps = [...previous.filter((tap) => tap <= at && at - tap <= 3000), at];
  return taps.length >= 5 ? { taps: [], toggle: true } : { taps, toggle: false };
}

export function toggleAudioCheck(storage: () => Pick<Storage, "getItem" | "setItem" | "removeItem">): boolean | null {
  try {
    const flags = storage();
    const enabled = flags.getItem(AUDIO_CHECK_KEY) !== "1";
    if (enabled) flags.setItem(AUDIO_CHECK_KEY, "1");
    else flags.removeItem(AUDIO_CHECK_KEY);
    return enabled;
  } catch { return null; }
}
