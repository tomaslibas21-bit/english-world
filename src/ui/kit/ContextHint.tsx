import { phraseContextHint } from "../../content/phrase-card-ui";
import { HL } from "../i18n";
import "./contextHint.css";

export function ContextHint({ en, lt }: { en: string; lt: string }) {
  const hint = phraseContextHint(en, lt);
  return hint ? <small className="phrase-context-hint" lang={HL}>{hint}</small> : null;
}
