import { Fragment, useId, useRef, useState, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { PHRASE_CARD_UI } from "../../content/phrase-card-ui";
import { ipaForSentence } from "../../convo/ipa";
import type { Sentence } from "../../convo/compose";
import { captionDetails, extendNpcCaption, saveNpcCaption, type CaptionLine } from "../../game/kit/npcCaption";
import type { PassingLine } from "../../game/life/passingLine";
import { cardKey, useCards } from "../../state/cards";
import { useStore, type PhotoReadingMode } from "../../state/store";
import { HL, L, TL } from "../i18n";
import { NatTip } from "../Interlinear";
import { hasNaturalTip } from "../natTip";
import { Icon } from "../icons";
import { ScrollCue } from "../ScrollCue";
import { PassingLineClose, PassingLinePin, PassingLineTap, usePassingLine } from "../PassingLineTap";
import "../street/street.css";
import "./npcCaption.css";

function keepKey(event: KeyboardEvent) {
  if (event.key === " " || event.key === "Enter") event.stopPropagation();
}

function captionHasNaturalTip(sentence: Sentence): boolean {
  return sentence.units.length ? hasNaturalTip(sentence) : !!sentence.nat.trim();
}

export function CaptionText({ sentence, translation, ipa, prefix, natural = !sentence.units.length, separateTip }: {
  sentence: Sentence; translation: boolean; ipa: boolean; prefix?: ReactNode; natural?: boolean; separateTip?: boolean;
}) {
  const units = sentence.units.length ? sentence.units : sentence.en.split(/\s+/).map((en) => ({ en, lt: "" }));
  const tip = translation && !natural && !separateTip && captionHasNaturalTip(sentence);
  const sounds = ipa ? ipaForSentence(units.map((unit) => unit.en), sentence.say) : [];
  return <>
    <span className={"npc-caption-target" + (prefix ? " passing-line-first-row" : "")} lang={TL}>
      {prefix}
      {!translation && !ipa ? sentence.en : units.map((unit, index) =>
        <Fragment key={index}>{index > 0 && " "}<span className="npc-caption-unit">
          <span>{unit.en}{tip && index === units.length - 1 &&
            <span className="nat-pin"><NatTip key={sentence.en + "|" + sentence.nat} text={sentence.nat} helperLang={HL} /></span>}</span>
          {sounds[index] && <span className="ipa">{sounds[index]}</span>}
          {translation && unit.lt && <span className="lt" lang={HL}>{unit.lt}</span>}
        </span></Fragment>)}
    </span>
    {translation && natural && sentence.nat && <small className="street-tr" lang={HL}>{sentence.nat}</small>}
  </>;
}

type Passing = { line: PassingLine; onTap?(action: "pin" | "dismiss"): void; onDismiss(): void; tool?: string };
type Props = {
  line: CaptionLine;
  className?: string;
  bodyClass?: string;
  passing?: Passing;
  bubbleRef?: Ref<HTMLDivElement>;
  chatter?: string;
  reaction?: string;
  hint?: string;
  scrollableText?: boolean;
  photoClue?: boolean;
};

export function NpcCaption(props: Props) {
  return props.passing ? <PassingCaption {...props} passing={props.passing} /> : <CaptionBubble {...props} />;
}

function PassingCaption(props: Props & { passing: Passing }) {
  usePassingLine(props.passing.line);
  return <CaptionBubble {...props} />;
}

function CaptionBubble({ line, className, bodyClass, passing, bubbleRef, chatter, reaction, hint, scrollableText, photoClue }: Props) {
  const [revealed, setRevealed] = useState(false);
  const copyId = useId();
  const tap = useRef<HTMLButtonElement>(null);
  const natural = useStore((state) => state.settings.ltNatural);
  const lt = useStore((state) => state.settings.lt);
  const townSpeech = !!(line.townSpeech || line.streetMoment || passing);
  const ipa = useStore((state) => townSpeech ? state.settings.townIpa : state.settings.ipa);
  const reading = useStore((state) => photoClue ? state.settings.photoReading : null);
  const showIpa = reading !== "helper" && ipa;
  const showNatural = !reading && (natural || townSpeech);
  const saved = useCards((state) => state.keys.has(cardKey(line.sentence.en)));
  const translation = reading ? reading === "both" && lt
    : captionDetails({ lt, ipa }, passing?.line.translated || revealed).translation;
  const save = () => saveNpcCaption(line);
  const label = saved ? PHRASE_CARD_UI.inCards : PHRASE_CARD_UI.add;
  const textClass = "npc-caption-text street-bubble-text" + (bodyClass ? " " + bodyClass : "");
  const body = <div className={textClass}>
    {passing ? <PassingLineTap line={passing.line} className="npc-caption-tap" tool={passing.tool} labelledBy={copyId} expanded={translation} buttonRef={tap}
      onTap={(action) => { if (action === "pin") save(); passing.onTap?.(action); }} />
      : <button ref={tap} className="npc-caption-tap" type="button" data-pad-aux aria-expanded={translation} aria-labelledby={copyId}
        onClick={() => { save(); if (!reading) setRevealed((value) => !value); extendNpcCaption(line, !revealed); }} />}
    <span id={copyId} className="street-bubble-copy" onClick={() => {
      if (!window.getSelection()?.toString().trim()) tap.current?.click();
    }}>
      {reading === "helper" ? <span lang={HL}>{line.sentence.nat}</span>
        : <CaptionText sentence={line.sentence} translation={translation} ipa={showIpa} natural={showNatural} separateTip
            prefix={passing && <PassingLinePin line={passing.line} />} />}
      {!translation && hint && <small className="street-hint" lang={HL}>{hint}</small>}
    </span>
  </div>;
  return <div className={`npc-caption phrase-save-row${className ? " " + className : ""}`} ref={bubbleRef}
    role="group" aria-expanded={translation} data-npc-caption data-line={line.key}
    data-chatter={chatter} data-reaction={reaction} data-passing-line={passing ? "" : undefined}
    data-caption-details={translation || showIpa || undefined} aria-live="polite" onKeyDown={keepKey} onKeyUp={keepKey}>
    {scrollableText ? <ScrollCue className="npc-caption-reading">
      <div className="npc-caption-scroll" data-scroll-content tabIndex={0}>{body}</div>
    </ScrollCue> : body}
    <CaptionToggles lt={lt} ipa={ipa} reading={reading} onTranslation={() => {
      setRevealed(false);
      if (lt) passing?.line.hideTranslation();
      else extendNpcCaption(line);
    }} onIpa={() => { if (!ipa) extendNpcCaption(line); }} />
    <button type="button" className="btn soft npc-caption-save" data-phrase-save data-icon-only data-pad-aux
      aria-label={label} title={label} onClick={save}><Icon name={saved ? "check" : "plus"} size={16} /></button>
    {translation && !showNatural && captionHasNaturalTip(line.sentence) && <span className="npc-caption-nat" onClick={() => extendNpcCaption(line)}>
      <NatTip key={line.sentence.en + "|" + line.sentence.nat} text={line.sentence.nat} helperLang={HL} />
    </span>}
    {passing && <PassingLineClose line={passing.line} onDismiss={passing.onDismiss} />}
  </div>;
}

export function CaptionToggles({ lt, ipa, reading, onTranslation, onIpa }: {
  lt: boolean; ipa: boolean; reading?: PhotoReadingMode | null; onTranslation?(): void; onIpa?(): void;
}) {
  return <div className="npc-caption-tools" onKeyDown={keepKey} onKeyUp={keepKey}>
    <button type="button" className="toggle" aria-pressed={lt} disabled={!!reading && reading !== "both"} aria-label={L("Vertimas")}
      title={L("Lietuviškas vertimas (L) · visas sakinys lietuviškai (N)")} data-pad-aux onClick={() => {
        useStore.getState().setSettings({ lt: !lt });
        onTranslation?.();
      }}>{L("LT")}</button>
    <button type="button" className="toggle" aria-pressed={ipa} disabled={reading === "helper"} title={L("Tarimas IPA (I)")} data-pad-aux
      onClick={() => { useStore.getState().setSettings({ ipa: !ipa }); onIpa?.(); }}>IPA</button>
  </div>;
}
