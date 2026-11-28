import type { Sentence } from "../../convo/compose";
import type { ReactNode } from "react";
import { Interlinear } from "../Interlinear";
import type { PhraseSource } from "./PhraseSave";
import "./glossLine.css";

export function GlossLine({ sentence, gloss, compact, source, compactPrefix }: {
  sentence: Sentence; gloss: boolean; compact?: boolean; source?: PhraseSource; compactPrefix?: ReactNode;
}) {
  if (compact || !sentence.units.length) return <span className="kit-gloss-compact">
    <span lang="en">{compactPrefix}{sentence.en}</span>
    {gloss && <small lang="lt">{sentence.nat}</small>}
  </span>;
  const bare = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const same = bare(sentence.units.map((unit) => unit.lt).join(" ")) === bare(sentence.nat ?? "");
  return <Interlinear s={sentence} lt={gloss} ipa={false} nat={gloss && !same} source={source} />;
}
