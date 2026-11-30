import type { Sentence } from "../../convo/compose";
import { HL, TL } from "../i18n";
import { Interlinear } from "../Interlinear";
import type { PhraseSource } from "./phraseLine";
import "./glossLine.css";

export function GlossLine({ sentence, gloss, compact, source, portalHost, interactive }: {
  sentence: Sentence; gloss: boolean; compact?: boolean; source?: PhraseSource; portalHost?: HTMLElement; interactive?: boolean;
}) {
  if (compact || !sentence.units.length) return <span className="kit-gloss-compact">
    <span lang={TL}>{sentence.en}</span>
    {gloss && <small lang={HL}>{sentence.nat}</small>}
  </span>;
  return <Interlinear s={sentence} lt={gloss} ipa={false} compactNat={interactive !== false} nat={interactive === false && gloss} source={source} portalHost={portalHost} interactive={interactive} />;
}
