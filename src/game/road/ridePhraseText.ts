const CAPITALIZE_RIDE_PHRASES = true;

// Keep leading punctuation and leave numeric phrases as written.
const phraseStart = /^[^\p{L}\p{N}]*\p{L}/u;

export function ridePhraseText(text: string) {
  return CAPITALIZE_RIDE_PHRASES ? text.replace(phraseStart, (start) => start.toUpperCase()) : text;
}

/** Timed and interlinear phrases keep their original word or unit boundaries. */
export function ridePhraseParts(parts: readonly string[]) {
  const first = parts.findIndex((part) => /[\p{L}\p{N}]/u.test(part));
  return parts.map((part, i) => i === first ? ridePhraseText(part) : part);
}
