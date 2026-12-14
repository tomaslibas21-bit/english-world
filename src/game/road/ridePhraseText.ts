const CAPITALIZE_RIDE_PHRASES = true;
// Owner, 14 Dec 2026: "capitalizing first letter everywhere and removing punctuation after". A ride phrase ends
// without a comma, semicolon, colon, full stop, ellipsis or dash; a question or exclamation keeps its mark. Display
// only: the phrase decks, the answers and the recordings' text stay as written.
const TRIM_RIDE_PHRASE_ENDS = true;

// Keep leading punctuation and leave numeric phrases as written.
const phraseStart = /^[^\p{L}\p{N}]*\p{L}/u;
const phraseEnd = /[\s,;:.…—–]+$/u;
const hasText = (part: string) => /[\p{L}\p{N}]/u.test(part);

function trimEnd(text: string) {
  if (!TRIM_RIDE_PHRASE_ENDS) return text;
  const trimmed = text.replace(phraseEnd, "");
  return hasText(trimmed) ? trimmed : text;
}

function capitalize(text: string) {
  return CAPITALIZE_RIDE_PHRASES ? text.replace(phraseStart, (start) => start.toUpperCase()) : text;
}

export function ridePhraseText(text: string) {
  return capitalize(trimEnd(text));
}

/** Timed and interlinear phrases keep their original word or unit boundaries. */
export function ridePhraseParts(parts: readonly string[]) {
  const first = parts.findIndex(hasText);
  let last = -1;
  for (let i = parts.length - 1; i >= 0; i--) if (hasText(parts[i])) { last = i; break; }
  return parts.map((part, i) => {
    const end = i === last ? trimEnd(part) : part;
    return i === first ? capitalize(end) : end;
  });
}
