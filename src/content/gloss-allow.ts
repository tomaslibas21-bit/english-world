// Whole target columns that can reasonably be taught as a single expression or name.
// Spell these as the audit normalizes them: lowercase, with punctuation only inside words.
export const GLOSS_ALLOW: ReadonlySet<string> = new Set([
  "thank you", "thank you very much", "no problem", "of course", "keep the change",
  "here you go", "here you are", "how's it going", "excuse me", "take a photo", "photo book",
  "not even", "you're welcome", "see you later", "nice to meet you", "on the house",
  "maple harbor", "maple harbor radio", "sunny cup café", "the sunny cup", "harbor bank",
  "center street", "the old oak", "old town road", "united states", "new york", "san diego",
]);
