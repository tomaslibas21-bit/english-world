import { GameExit } from "./kit/GameExit";
import { FeedbackBadge } from "./kit/FeedbackBadge";
import { useMemo, useRef, type PointerEvent } from "react";
import { TAXI_CONVERSATION } from "../content/taxi";
import { priceEn } from "../convo/target";
import { HL, L, TL } from "./i18n";
import { speechSupported } from "../convo/speech";
import { game } from "../game/gameRef";
import { useTaxi } from "../game/taxi/store";
import { phraseEntries } from "../game/kit/phrases";
import { GlossLine } from "./kit/GlossLine";
import { PhraseChooser } from "./kit/PhraseChooser";
import { PhraseSave } from "./kit/PhraseSave";
import { ScoreCard, ScoreNumber } from "./kit/ScoreCard";
import { Icon } from "./icons";
import "./taxi.css";

const act = (name: string, value?: string | boolean) => game?.modeAction("taxi", name, value);
const source = { situationId: TAXI_CONVERSATION.situation };
const actions = {
  left: { label: () => L("← Sukite kairėn"), key: "←" },
  right: { label: () => L("Sukite dešinėn →"), key: "→" },
  straight: { label: () => L("↑ Važiuokite tiesiai"), key: "↑" },
  stop: { label: () => L("Sustokite čia"), key: L("Tarpas") },
};
const actionIcons = { left: "arrowLeft", right: "arrowRight", straight: "arrowUp", stop: "stop" } as const;
const assistKey = (key: string) => key === " " ? "assist-space" : key === "Enter" ? "assist-enter" : null;
const exitLabel = HL === "es" ? "Salir" : HL === "en" ? L("taxi:Baigti") : L("Baigti");

export function TaxiOverlay({ touch }: { touch: boolean }) {
  const { line, action, gloss, revealed, choices, mic, micOn, result, progress, total, feedback, retry, replay } = useTaxi();
  const entries = useMemo(() => phraseEntries(source.situationId, choices), [choices]);
  const pointer = useRef<{ button: HTMLButtonElement; id: number } | null>(null);
  const release = (event: PointerEvent<HTMLButtonElement>) => {
    if (pointer.current?.button !== event.currentTarget || pointer.current.id !== event.pointerId) return;
    pointer.current = null;
    act("assist", false);
  };
  if (result) return <ScoreCard title={L("Kelionė baigta")} ratio={result.points / result.max} review={result.review}
    score={<><ScoreNumber value={result.points} />/{result.max}</>}
    rows={[
      { label: L("Posūkiai iš pirmo karto"), value: `${result.first}/${result.total}` },
      { label: L("Sklandus sustojimas prie durų"), value: `${Number(result.cleanStop)}/1` },
      { label: L("Kelionė be susidūrimų"), value: `${Number(result.crashes === 0)}/1` },
      { label: L("Kaina"), value: priceEn(result.fare) },
      { label: L("Arbatpinigiai"), value: priceEn(result.tip) },
      { label: L("Sustojote"), value: result.onTarget ? L("prie durų") : L("per toli") },
    ]}
    phrases={{ label: L("Frazių kortelės"), count: result.cards }}
    again={{ label: L("Dar kartą"), run: () => act("again") }}
    done={{ label: exitLabel, run: () => game?.modeExit() }}
  />;

  const listening = mic.status === "starting" || mic.status === "listening";
  return (
    <div className="taxi-overlay" data-pad-tools={choices.length ? "" : undefined} data-pad-phase={line?.key}>
      <GameExit corner label={exitLabel} onClick={() => game?.modeExit()} lang={HL} />
      {line && (
        <div className="taxi-cue">
          <div className="taxi-instruction">
            {gloss || revealed === line
              ? <div className="taxi-line phrase-save-row" data-line={line.key} lang={TL}><GlossLine sentence={line.sentence} gloss={gloss || revealed === line} source={source} /><PhraseSave sentence={line.sentence} {...source} /></div>
              : <button className="taxi-line taxi-reveal" data-pad-aux data-line={line.key} onClick={() => act("reveal", line.key)} lang={HL}>
                  <Icon name="speaker" size={20} /><span>{L("Klausyk")}<small>{L("Rodyti tekstą")}</small></span>
                </button>}
            <div className="taxi-route">
              <div className="taxi-pips" aria-hidden="true">
                {Array.from({ length: total }, (_, i) => <span key={i}
                  className={i === total - 1 ? "taxi-stop-pip" : undefined}
                  data-pip={i >= progress.length ? "open" : progress[i] ? "clean" : "recovered"}>
                  {progress[i] && <Icon name="check" size={11} strokeWidth={3} />}
                </span>)}
              </div>
              {feedback && <FeedbackBadge correct />}
              {retry
                ? <button className="taxi-cue-tool" data-pad-aux type="button" aria-label={L("Pabandyk dar kartą")} title={L("Pabandyk dar kartą")} onClick={() => act("retry")}>
                    <Icon name="restart" size={20} />{!touch && <kbd aria-hidden="true">R</kbd>}
                  </button>
                : replay && <button className="taxi-cue-tool" data-pad-aux type="button" aria-label={L("Klausyk")} title={L("Klausyk")} onClick={() => act("replay")}>
                    <Icon name="speaker" size={20} />
                  </button>}
            </div>
          </div>
          {action && <button key={action} type="button" lang={HL} className="taxi-action" data-action={action}
            onPointerDown={(e) => {
              e.preventDefault();
              if (pointer.current?.button === e.currentTarget && e.currentTarget.hasPointerCapture(pointer.current.id)) return;
              pointer.current = { button: e.currentTarget, id: e.pointerId };
              e.currentTarget.setPointerCapture(e.pointerId);
              act("assist", true);
            }}
            onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
            onKeyDown={(e) => {
              const source = assistKey(e.key);
              if (!source) return;
              e.preventDefault();
              e.stopPropagation();
              if (!e.repeat) act(source, true);
            }}
            onKeyUp={(e) => { const source = assistKey(e.key); if (source) act(source, false); }}
            onBlur={() => { pointer.current = null; act("assist-blur"); }}
          >
            <Icon name={actionIcons[action]} className="taxi-action-icon" size={48} strokeWidth={2.5} />
            <span className="taxi-action-label">{actions[action].label().replace(/[←→↑]/g, "").trim()}</span>
            {!touch && <kbd>{actions[action].key}</kbd>}
          </button>}
        </div>
      )}
      {!!choices.length && (
        <div className="taxi-choices" data-pad-scope="choice" data-pad-menu>
          <div className="taxi-turn" lang={HL}>
            {speechSupported() && <button className={`mic${listening ? " listening" : ""}`} aria-label={micOn && listening ? L("Išjungti mikrofoną") : L("Įjungti mikrofoną")}
              onClick={() => act("mic", !(micOn && listening))}><Icon name="mic" size={24} /></button>}
            <div>
              <b>{mic.status === "unclear" ? L("Pabandyk dar kartą") : L("Tavo eilė")}</b>
              <small>{mic.heard ? <span lang={TL}>{mic.heard}</span> : listening ? L("Pasakyk garsiai – klausau") : L("Pasirink atsakymą")}</small>
            </div>
            <PhraseChooser entries={entries} targetOnly={false} />
          </div>
          {choices.map(({ key, sentence }, i) => (
            <button className="taxi-choice" type="button" key={key} data-line={key} data-pad-answer={key} onClick={() => act("choose", key)}>
              {!touch && <kbd>{i + 1}</kbd>}
              <span lang={TL}>{sentence.en}</span>
              <small lang={HL}>{sentence.nat}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
