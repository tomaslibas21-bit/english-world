import { dropsPhrase } from "../../content/phrase-context";
import { phraseHelper } from "./phraseLine";
import type { Sentence } from "../../convo/compose";
import type { KeyboardEvent } from "react";
import { PHRASE_CARD_UI } from "../../content/phrase-card-ui";
import { cardKey, sentenceInput, useCards, type CardInput } from "../../state/cards";
import { Icon } from "../icons";
import "./phraseSave.css";

export type PhraseSource = Pick<CardInput, "situationId" | "sourceLabel" | "speakerId">;
export type PhraseSaveLabels = { add: string; inCards: string };

export type PhraseSaveProps = PhraseSource & {
  sentence: Sentence;
  onSaved?: (persisted: boolean) => void;
  popover?: "primary" | "soft";
  labels?: PhraseSaveLabels;
  iconOnly?: boolean;
  stableLabel?: boolean;
  describedBy?: string;
};

function saveKey(event: KeyboardEvent) {
  if (event.key === " " || event.key === "Enter") event.stopPropagation();
}

export function PhraseSave({ sentence, situationId, sourceLabel, speakerId, onSaved, popover, labels, iconOnly, stableLabel, describedBy }: PhraseSaveProps) {
  const key = cardKey(sentence.en);
  const saved = useCards((cards) => cards.keys.has(key));
  if (dropsPhrase(sentence.en, phraseHelper(sentence))) return null;
  const words = labels ?? PHRASE_CARD_UI;
  const icon = saved ? <Icon name="check" size={16} strokeWidth={2.25} /> : <Icon name="plus" size={16} />;
  const label = popover ? (saved ? PHRASE_CARD_UI.wholeInCards : PHRASE_CARD_UI.whole) : (saved ? words.inCards : words.add);
  if (popover && saved) return <span className="wpop-in">{icon}{" " + label}</span>;

  return <button type="button" className={popover === "primary" ? "btn small" : popover ? "btn small soft" : "btn soft"}
    data-phrase-save={popover ? undefined : ""}
    data-icon-only={iconOnly || undefined} title={popover ? undefined : label} aria-label={popover ? undefined : label}
    aria-describedby={describedBy}
    onKeyDown={saveKey} onKeyUp={saveKey}
    onClick={(event) => {
      event.stopPropagation();
      useCards.getState().add({ ...sentenceInput(sentence, situationId), sourceLabel, speakerId }, onSaved);
    }}>{icon}{!iconOnly && (stableLabel ? <span className="phrase-save-label">
      <span>{label}</span>
      <span aria-hidden="true">{saved ? words.add : words.inCards}</span>
    </span> : " " + label)}</button>;
}
