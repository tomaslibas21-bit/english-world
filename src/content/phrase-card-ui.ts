import { phraseContext } from "./phrase-context";
import { ROAD_UI } from "./road";

export const PHRASE_CARD_UI = {
  add: "Į korteles",
  inCards: "Kortelėse",
  whole: "Visą sakinį",
  wholeInCards: "Sakinys kortelėse",
  phrases: "Frazės",
  translation: "LT",
  translationTitle: "Lietuviškas vertimas (L) · visas sakinys lietuviškai (N)",
  ipa: "IPA",
  ipaTitle: "Tarimas IPA (I)",
  close: "Uždaryti",
  replay: ROAD_UI.replay,
} as const;

export function phraseContextHint(target: string, shown: string): string | undefined {
  const row = phraseContext(target, shown);
  const hint = row && ("base" in row ? row.base : "needsContext" in row ? row.hint : undefined);
  if (!row || !hint) return;
  return "kind" in row && row.kind === "usual" ? `(įprastai: ${hint})` : `(pažod. ${hint})`;
}
