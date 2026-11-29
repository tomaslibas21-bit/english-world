import { phraseContext } from "./phrase-context";
import { L } from "../ui/i18n";

export const PHRASE_CARD_UI = {
  add: L("Į korteles"),
  inCards: L("Kortelėse"),
  whole: L("Visą sakinį"),
  wholeInCards: L("Sakinys kortelėse"),
  phrases: L("Frazės"),
  translation: L("LT"),
  translationTitle: L("Lietuviškas vertimas (L) · visas sakinys lietuviškai (N)"),
  ipa: L("IPA"),
  ipaTitle: L("Tarimas IPA (I)"),
  close: L("Uždaryti"),
  replay: L("Klausyti dar kartą"),
  roadSource: L("Kelias per dykumą"),
  seaSource: L("Atvira jūra"),
  overheardSource: L("Išgirsta gatvėje"),
} as const;

export function phraseContextHint(target: string, shown: string): string | undefined {
  const row = phraseContext(target, shown);
  const hint = row && ("base" in row ? row.base : "needsContext" in row ? row.hint : undefined);
  if (!row || !hint) return;
  return "kind" in row && row.kind === "usual" ? L("(įprastai: {hint})", { hint }) : L("(pažod. {hint})", { hint });
}
