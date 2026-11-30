import { useId, useRef, useState } from "react";
import type { Sentence } from "../../convo/compose";
import { speechSupported } from "../../convo/speech";
import { PHRASE_CARD_UI } from "../../content/phrase-card-ui";
import { TAXI_UI } from "../../content/taxi";
import type { KitLine } from "../../game/kit/dialogue";
import { useStreet } from "../../game/street/StreetLife";
import type { StreetProp } from "../../game/street/types";
import { STREET_WORDS as words } from "../../game/street/words";
import { cardKey } from "../../state/cards";
import { picturesOn, useStore } from "../../state/store";
import { Icon, type IconName } from "../icons";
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
      {translated ? <small className="street-tr" lang="lt">{sentence.nat}</small>
        : hint ? <small className="street-hint" lang="lt">{words.translation}</small> : null}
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

function StreetChoiceSaves({ choices, role, sayLt }: { choices: KitLine[]; role: string; sayLt: boolean }) {
  const id = useId();
  const panel = useRef<HTMLDialogElement>(null);
  return <>
    <button type="button" className="street-icon-btn" aria-haspopup="dialog" aria-controls={id}
      aria-label={PHRASE_CARD_UI.add} title={PHRASE_CARD_UI.add} onClick={(event) => {
        event.currentTarget.focus();
        panel.current?.showModal();
      }}>
      <Icon name="card" size={19} />
    </button>
    <dialog ref={panel} id={id} className="street-save-panel" aria-label={PHRASE_CARD_UI.add}
      onKeyDown={(event) => event.stopPropagation()}>
      <div className="street-save-panel-head">
        <b lang="lt">{PHRASE_CARD_UI.add}</b>
        <button type="button" className="street-icon-btn" aria-label={PHRASE_CARD_UI.close} onClick={() => panel.current?.close()}>
          <Icon name="close" size={19} />
        </button>
      </div>
      {choices.map(({ key, sentence }, index) => <div key={key} className="phrase-save-row">
        <div id={`${id}-${index}`}><GlossLine sentence={sentence} gloss={sayLt} compact /></div>
        <PhraseSave sentence={sentence} situationId="street" sourceLabel={role} iconOnly describedBy={`${id}-${index}`} />
      </div>)}
    </dialog>
  </>;
}

export function StreetCard({ light = false, compactChoices = false }: { light?: boolean; compactChoices?: boolean }) {
  const view = useStreet((s) => s.moment);
  const illustrated = useStore((s) => picturesOn(s.settings));
  const sayLt = useStore((s) => s.settings.sayLt);
  if (!view) return null;
  const { cast, moment, scriptName } = view.draw;
  const { line, reward, role } = view;
  const sameReward = !!reward && !!line && cardKey(reward.en) === cardKey(line.sentence.en);
  const listening = view.mic.status === "listening" || view.mic.status === "starting";
  const hasChoices = view.choices.length > 0;
  const compact = compactChoices && hasChoices;
  const mic = hasChoices && speechSupported() && <button type="button" className={`street-icon-btn${listening ? " listening" : ""}`}
    aria-label={listening ? TAXI_UI.micOff : TAXI_UI.micOn} aria-pressed={listening} onClick={view.toggleMic}>
    <Icon name="mic" size={21} />
  </button>;
  return (
    <section className={"street-card" + (light ? " street-light" : "")} key={view.key} data-moment={moment.id}
      data-cast={cast.id} data-script={scriptName} data-step={view.step} data-exchange={view.exchange} data-kind={moment.kind}
      data-compact-choices={compact || undefined} aria-label={light ? words.light : view.role}>
      {light && <h2>{words.light}</h2>}
      {(light || illustrated) && <StreetPicture id={moment.id} cast={cast.id} prop={cast.prop} />}
      <header className="street-head">
        <span className="street-face" aria-hidden="true"><Icon name="walk" size={23} /></span>
        <strong lang="lt">{view.named && cast.name ? `${cast.name} · ${view.role}` : view.role}</strong>
        <StreetIconButton icon="close" label={words.dismiss} onClick={view.dismiss} />
        {compact && <StreetChoiceSaves key={view.exchange} choices={view.choices} role={role} sayLt={sayLt} />}
        {compact && mic}
      </header>
      {view.scene && !reward && <p className="street-scene" lang="lt">{view.scene}</p>}
      {line && <div className="street-current" aria-live="polite" data-street-reward={sameReward ? "" : undefined}>
        {line.learner ? sayLt && line.sentence.units.length
          ? <div className="street-line" data-line={line.key} data-speaker="learner">
              <GlossLine key={line.key} sentence={line.sentence} gloss />
            </div>
          : <StreetTextButton key={line.key} sentence={line.sentence} hint={view.hint} />
          : <InlineNpcCaption key={line.key} bodyClass="street-line" hint={view.hint ? words.translation : undefined}
              line={{ ...line, situationId: "street", sourceLabel: role }} />}
        <StreetIconButton icon="speaker" label={words.replay} onClick={view.replay} />
        {line.learner && <PhraseSave key={`save:${line.key}`} sentence={sameReward ? reward : line.sentence} situationId="street" sourceLabel={role} iconOnly />}
      </div>}
      {reward && !sameReward && <div className="phrase-save-row street-reward" data-street-reward="">
        <GlossLine sentence={reward} gloss compact />
        <PhraseSave sentence={reward} situationId="street" sourceLabel={role} iconOnly />
      </div>}
      {hasChoices && <div className="street-turn">
        <div className="street-choices" role="group" aria-label={words.answer}>
          {view.choices.map(({ key, sentence }) => <div className={compact ? undefined : "phrase-save-row"} key={key}>
            <GlossChoice className="btn soft street-choice" data-line={key} data-translated={sayLt || undefined}
              sentence={sentence} gloss={sayLt} onClick={() => view.choose(key)} />
            {!compact && <PhraseSave sentence={sentence} situationId="street" sourceLabel={role} iconOnly />}
          </div>)}
        </div>
        {!compact && mic}
      </div>}
      {view.mic.heard && <small className="street-heard" lang="en" aria-live="polite">{view.mic.heard}</small>}
    </section>
  );
}
