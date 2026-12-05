import { ContextHint } from "./ContextHint";
import { useMemo, useState, type ReactNode } from "react";
import type { PhraseReviewEntry, PhraseReviewLabels, ReviewOptions, reviewLine } from "./PhraseReview";
import "./phraseReview.css";

type ReviewLine = NonNullable<ReturnType<typeof reviewLine>>;

export function ReviewRow({ line, children, targetLang = "en", helperLang = "lt" }: Omit<ReviewOptions, "labels"> & {
  line: ReviewLine; children?: ReactNode;
}) {
  return <div className="phrase-review-row">
    {children ?? <div className="phrase-review-line">
      <div lang={targetLang}>{line.target}</div>
      <><small lang={helperLang}>{line.helper}</small><ContextHint en={line.target} lt={line.helper} /></>
    </div>}
    {line.save}
  </div>;
}

export default function PhraseReviewBody({ entries, labels, prepare, targetLang = "en", helperLang = "lt", targetOnly, compact, formatText }: ReviewOptions & {
  entries: readonly PhraseReviewEntry[]; labels: PhraseReviewLabels; prepare: typeof reviewLine;
  targetOnly?: boolean; compact?: boolean;
}) {
  const choices = useMemo(() => {
    const distinct = new Map<string, ReviewLine>();
    for (const entry of entries) {
      const line = prepare(entry, labels, !compact);
      if (line && !distinct.has(line.key)) distinct.set(line.key, formatText
        ? { ...line, target: formatText(line.target), helper: formatText(line.helper) } : line);
    }
    return distinct;
  }, [entries, labels, prepare, compact, formatText]);
  const [selected, setSelected] = useState("");
  const line = choices.get(selected) ?? choices.values().next().value;
  if (!line) return null;

  const select = choices.size > 1 && <select lang={targetLang} aria-label={labels.phrases}
    value={line.key} onChange={(event) => setSelected(event.target.value)}
    onKeyDown={(event) => { if (event.key !== "Escape" && event.key !== "Tab") event.stopPropagation(); }}
    onKeyUp={(event) => { if (event.key === " ") event.stopPropagation(); }}>
    {Array.from(choices.values(), ({ key, target }) => <option key={key} value={key}>{target}</option>)}
  </select>;

  return <ReviewRow line={line} targetLang={targetLang} helperLang={helperLang}>
    {select ? <div className="phrase-review-line">
      {compact ? select : <div className="phrase-review-picker">
        {select}
        <div className="phrase-review-value" lang={targetLang} aria-hidden="true">{line.target}</div>
      </div>}
      {!targetOnly && <><small lang={helperLang}>{line.helper}</small><ContextHint en={line.target} lt={line.helper} /></>}
    </div> : targetOnly ? <div className="phrase-review-line" lang={targetLang}>{line.target}</div> : undefined}
  </ReviewRow>;
}
