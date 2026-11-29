// Keep this normalization shared by the game, the generator, and the audit.
export const contextTokens = (text: string) => text.normalize("NFC").toLowerCase().replace(/[’‘]/g, "'")
  .match(/[\p{L}\p{N}]+(?:'[\p{L}]+)*/gu) ?? [];
export const contextPair = (target: string, shown: string) => JSON.stringify([
  contextTokens(target).join(" "), contextTokens(shown).join(" "),
]);


/** Resolve reviewed variants that differ only in case or punctuation. */
export const contextTextPair = (target: string, shown: string) => JSON.stringify([
  target.trim().normalize("NFC"), shown.trim().normalize("NFC"),
]);
