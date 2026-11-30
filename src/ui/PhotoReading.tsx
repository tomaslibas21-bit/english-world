import { useId } from "react";
import { PHOTO_WALK_SITUATION } from "../content/photo-walk-lines";
import { PHRASE_CARD_UI } from "../content/phrase-card-ui";
import type { Sentence } from "../convo/compose";
import { saveNpcCaption } from "../game/kit/npcCaption";
import { cardKey, useCards } from "../state/cards";
import { useStore, type PhotoReadingMode } from "../state/store";
import { CaptionText } from "./kit/NpcCaption";
import { Icon } from "./icons";
import { HL, L, TL } from "./i18n";

export function usePhotoLabel(sentence: Pick<Sentence, "en" | "nat">) {
  return useStore((s) => s.settings.photoReading === "helper" ? sentence.nat : sentence.en);
}

export function PhotoName({ target, helper, heading = false }: { target: string; helper: string; heading?: boolean }) {
  const mode = useStore((s) => s.settings.photoReading);
  const translation = useStore((s) => s.settings.lt);
  const Primary = heading ? "h3" : "strong";
  return <>
    <Primary lang={mode === "helper" ? HL : TL}>{mode === "helper" ? helper : target}</Primary>
    {mode === "both" && translation && <span className="photo-name-helper" lang={HL}>{helper}</span>}
  </>;
}

export function PhotoText({ sentence, control }: { sentence: Sentence; control?: boolean }) {
  const mode = useStore((s) => s.settings.photoReading);
  const translation = useStore((s) => s.settings.lt);
  const ipa = useStore((s) => s.settings.ipa);
  if (mode === "helper") return <span lang={HL}>{sentence.nat}</span>;
  if (control) {
    if (mode !== "both" || !translation) return <span lang={TL}>{sentence.en}</span>;
    return <span className="photo-button-copy">{sentence.units.map(({ en, lt }, index) =>
      <span key={index}><span lang={TL}>{en}</span>{lt !== "—" && <small lang={HL}>{lt}</small>}</span>)}</span>;
  }
  return <CaptionText sentence={sentence} translation={mode === "both" && translation} ipa={ipa} natural={false} />;
}

export function PhotoClue({ id, sentence }: { id: string; sentence: Sentence }) {
  const saved = useCards((s) => s.keys.has(cardKey(sentence.en)));
  const textId = useId();
  const label = saved ? PHRASE_CARD_UI.inCards : PHRASE_CARD_UI.add;
  return <div className="photo-where" data-photo-clue={id}>
    <button type="button" className="photo-clue-tap" aria-label={label} aria-describedby={textId} title={label} aria-pressed={saved}
      onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") event.stopPropagation(); }}
      onClick={() => saveNpcCaption({ key: `pw_card_${id}`, situationId: PHOTO_WALK_SITUATION, sentence })}>
      <Icon name={saved ? "check" : "plus"} size={15} />
    </button>
    <span id={textId} className="photo-clue-text"><PhotoText sentence={sentence} /></span>
  </div>;
}

export function PhotoReadingTools() {
  const mode = useStore((s) => s.settings.photoReading);
  const lt = useStore((s) => s.settings.lt);
  const ipa = useStore((s) => s.settings.ipa);
  const target = TL.toUpperCase(), helper = HL.toUpperCase();
  return <div className="photo-reading-tools">
    <select value={mode} aria-label={L("Užduoties kalba")} onKeyDown={(event) => {
      // Native menus handle their own Escape. When the selector is closed, let the walk handle it.
      if (event.key !== "Escape" || (CSS.supports("selector(:open)") && event.currentTarget.matches(":open"))) {
        event.stopPropagation();
      }
    }}
      onChange={(event) => {
        const photoReading = event.currentTarget.value as PhotoReadingMode;
        useStore.getState().setSettings(photoReading === "both" ? { photoReading, lt: true } : { photoReading });
      }}>
      <option value="both">{target} + {helper}</option>
      <option value="target">{target}</option>
      <option value="helper">{helper}</option>
    </select>
    <button type="button" aria-label={L("Vertimas")} aria-pressed={lt} disabled={mode !== "both"}
      onClick={() => useStore.getState().setSettings({ lt: !lt })}>{helper}</button>
    <button type="button" aria-label={L("Tarimas IPA")} aria-pressed={ipa} disabled={mode === "helper"}
      onClick={() => useStore.getState().setSettings({ ipa: !ipa })}>IPA</button>
  </div>;
}
