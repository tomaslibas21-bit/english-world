import type { Sentence } from "../../convo/compose";
import { hasNaturalTip } from "../natTip";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { Interlinear, NatTip } from "../Interlinear";
import type { PhraseSource } from "./PhraseSave";
import "./glossLine.css";

export function GlossLine({ sentence, unitText, gloss, compact, source, compactPrefix, interactive }: {
  sentence: Sentence; unitText?: readonly string[]; gloss: boolean; compact?: boolean; source?: PhraseSource; compactPrefix?: ReactNode; interactive?: boolean;
}) {
  if (compact || !sentence.units.length) return <span className="kit-gloss-compact">
    <span lang="en">{compactPrefix}{sentence.en}</span>
    {gloss && <small lang="lt">{sentence.nat}</small>}
  </span>;
  return <Interlinear s={sentence} unitText={unitText} lt={gloss} ipa={false} compactNat source={source} interactive={interactive} />;
}

/** The reading and the answer are separate controls so opening the translation never selects the reply. */
export function GlossChoice({ sentence, gloss, compact = false, children, ...button }: ComponentPropsWithoutRef<"button"> & {
  sentence: Sentence; gloss: boolean; compact?: boolean;
}) {
  return <div className="kit-gloss-choice">
    <button type="button" {...button}>
      {children}
      <GlossLine sentence={sentence} gloss={gloss} compact={compact} interactive={false} />
    </button>
    {!compact && gloss && hasNaturalTip(sentence) && <NatTip text={sentence.nat} />}
  </div>;
}
