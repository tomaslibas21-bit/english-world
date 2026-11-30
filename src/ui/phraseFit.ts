/** Available width excludes the controls and their gap. Star and dot extents start at the phrase's left edge. */
export function phraseFitsInline(availableWidth: number, phraseWidth: number, gap: number, starEnd = 0, savedDotEnd = 0): boolean {
  return Math.max(phraseWidth, starEnd, savedDotEnd) + gap <= availableWidth;
}
