export const IOS_AUDIO_RECOVERY = import.meta.env.VITE_IOS_AUDIO_RECOVERY !== "0";

/** Includes iPads using Safari's desktop user agent. */
export function isIOSAudioDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent ?? "") ||
    (/Macintosh|MacIntel/.test((navigator.userAgent ?? "") + (navigator.platform ?? "")) && navigator.maxTouchPoints > 1);
}
