import { useState } from "react";
import type { Sentence } from "../../convo/compose";
import { speechSupported } from "../../convo/speech";
import { useStreet } from "../../game/street/StreetLife";
import type { StreetProp } from "../../game/street/types";
import { STREET_WORDS as words } from "../../game/street/words";
import { cardKey } from "../../state/cards";
import { picturesOn, useStore } from "../../state/store";
import { Icon, type IconName } from "../icons";
import { HL, L, TL } from "../i18n";
import { InlineNpcCaption } from "../kit/InlineNpcCaption";
import { GlossChoice, GlossLine } from "../kit/GlossLine";
import { PhraseSave } from "../kit/PhraseSave";
import { sceneUrl } from "../scenes";
import "./street.css";

const propIcons: Partial<Record<StreetProp, IconName>> = {
  coffee_cup: "coffee", postcard: "card", pie: "restaurant", bracelet: "ring", fruit_cup: "restaurant",
  wallet: "wallet", keys: "key", glove: "glove", sunglasses: "sunglasses", map: "map", phone: "smartphone",
  guidebook: "bookOpen", camera: "clapper", tablet: "laptop", guitar: "radio", small_guitar: "radio",
  easel: "frame", kite: "arrowUp", clipboard: "clipboard", microphone: "mic",
  water_bottle: "bottle", water_jug: "bottle", mailbag: "bag", market_bags: "bag",
  box: "package", package: "package", cake_box: "gift", fruit: "bag",
};

export function StreetTextButton({ sentence, hint = false }: { sentence: Sentence; hint?: boolean }) {
  const [translated, setTranslated] = useState(false);
  return (
    <button type="button" className="street-line" aria-expanded={translated} onClick={() => setTranslated(true)}>
      <GlossLine sentence={sentence} gloss={false} compact />
      {translated ? <small className="street-tr" lang={HL}>{sentence.nat}</small>
        : hint ? <small className="street-hint" lang={HL}>{words.translation}</small> : null}
    </button>
  );
}

export function StreetIconButton({ icon, label, onClick }: { icon: IconName; label: string; onClick(): void }) {
  return <button type="button" className="street-icon-btn" aria-label={label} title={label} onClick={onClick}>
    <Icon name={icon} size={19} />
  </button>;
}

function StreetPicture({ id, cast, prop }: { id: string; cast: string; prop?: StreetProp }) {
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="street-picture" aria-hidden="true">
      {!loaded && <div className="street-picture-art">
        <span><Icon name="walk" size={28} /></span>
        {prop && <span><Icon name={propIcons[prop] ?? "bag"} size={28} /></span>}
      </div>}
      {attempt < 2 && <img key={attempt} src={sceneUrl(`street/${id}${attempt === 0 ? `-${cast}` : ""}`)} alt=""
        hidden={!loaded} onLoad={() => setLoaded(true)} onError={() => setAttempt((index) => index + 1)} />}
    </div>
  );
}

export function StreetCard({ light = false, compact = false }: { light?: boolean; compact?: boolean }) {
  const view = useStreet((s) => s.moment);
  const illustrated = useStore((s) => picturesOn(s.settings));
  const sayLt = useStore((s) => s.settings.sayLt);
  if (!view) return null;
  const { cast, moment, scriptName } = view.draw;
  const { line, reward, role, choices } = view;
  const sameReward = !!reward && !!line && cardKey(reward.en) === cardKey(line.sentence.en);
  const listening = view.mic.status === "listening" || view.mic.status === "starting";
  const mic = choices.length > 0 && speechSupported() && <button type="button" className={`street-icon-btn${listening ? " listening" : ""}`}
    aria-label={listening ? L("Išjungti mikrofoną") : L("Įjungti mikrofoną")} aria-pressed={listening} onClick={view.toggleMic}>
    <Icon name="mic" size={21} />
  </button>;
  return (
    <section className={"street-card" + (light ? " street-light" : "")} key={view.key} data-pad-scope="street" data-moment={moment.id}
      data-cast={cast.id} data-script={scriptName} data-step={view.step} data-exchange={view.exchange} data-kind={moment.kind}
      aria-label={light ? words.light : view.role}>
      {light && <h2>{words.light}</h2>}
      {(light || (illustrated && !reward)) && <StreetPicture id={moment.id} cast={cast.id} prop={cast.prop} />}
      <header className="street-head">
        <span className="street-face" aria-hidden="true"><Icon name="walk" size={23} /></span>
        <strong lang={HL}>{view.named && cast.name ? <><span lang={TL}>{cast.name}</span> · {view.role}</> : view.role}</strong>
        <StreetIconButton icon="close" label={words.dismiss} onClick={view.dismiss} />
        {compact && mic}
      </header>
      {view.scene && !reward && <p className="street-scene" lang={HL}>{view.scene}</p>}
      {line && <div className="street-current" aria-live="polite" data-street-reward={sameReward ? "" : undefined}>
        {line.learner ? sayLt && line.sentence.units.length
          ? <div className="street-line" data-line={line.key} data-speaker="learner">
              <GlossLine key={line.key} sentence={line.sentence} gloss />
            </div>
          : <StreetTextButton key={line.key} sentence={line.sentence} hint={view.hint} />
          : <InlineNpcCaption key={line.key} bodyClass="street-line" hint={view.hint ? words.translation : undefined}
              line={{ ...line, situationId: "street", sourceLabel: role }} />}
        <StreetIconButton icon="speaker" label={words.replay} onClick={view.replay} />
        {line.learner && <PhraseSave sentence={sameReward ? reward : line.sentence} situationId="street" sourceLabel={role} />}
      </div>}
      {reward && !sameReward && <div className="street-reward phrase-save-row" data-street-reward="">
        <GlossLine sentence={reward} gloss compact />
        <PhraseSave sentence={reward} situationId="street" sourceLabel={role} />
      </div>}
      {!!choices.length && <div className="street-turn">
        <div className="street-choices" role="group" aria-label={words.answer}>
          {choices.map(({ key, sentence }) => <div className="phrase-save-row" key={key}>
            <GlossChoice className="btn soft street-choice" data-line={key} data-pad-answer data-translated={sayLt || undefined}
              sentence={sentence} gloss={sayLt} onClick={() => view.choose(key)} />
            <PhraseSave sentence={sentence} situationId="street" sourceLabel={role} />
          </div>)}
        </div>
        {!compact && mic}
      </div>}
      {view.mic.heard && <small className="street-heard" lang={TL} aria-live="polite">{view.mic.heard}</small>}
    </section>
  );
}
