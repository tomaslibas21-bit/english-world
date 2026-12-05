import type { Sentence } from "../../convo/compose";
import type { ComponentPropsWithoutRef } from "react";
import { hasNaturalTip } from "../natTip";
import { HL, TL } from "../i18n";
import { Interlinear, NatTip } from "../Interlinear";
import type { PhraseSource } from "./phraseLine";
import "./glossLine.css";

export function GlossLine({ sentence, unitText, gloss, compact, source, portalHost, interactive, compactNat = interactive !== false }: {
  sentence: Sentence; unitText?: readonly string[]; gloss: boolean; compact?: boolean; source?: PhraseSource; portalHost?: HTMLElement; interactive?: boolean; compactNat?: boolean;
}) {
  if (compact || !sentence.units.length) return <span className="kit-gloss-compact">
    <span lang={TL}>{sentence.en}</span>
    {gloss && <small lang={HL}>{sentence.nat}</small>}
  </span>;
  return <Interlinear s={sentence} unitText={unitText} lt={gloss} ipa={false} compactNat={compactNat} nat={interactive === false && gloss} source={source} portalHost={portalHost} interactive={interactive} />;
}

/** The reading and the answer are separate controls so opening the translation never selects the reply. */
export function GlossChoice({ sentence, gloss, compact = false, children, ...button }: ComponentPropsWithoutRef<"button"> & {
  sentence: Sentence; gloss: boolean; compact?: boolean;
}) {
  return <div className="kit-gloss-choice">
    <button type="button" {...button}>
      {children}
      <GlossLine sentence={sentence} gloss={gloss} compact={compact} interactive={false} compactNat />
    </button>
    {!compact && gloss && hasNaturalTip(sentence) && <NatTip text={sentence.nat} helperLang={HL} />}
  </div>;
}
