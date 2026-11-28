import { GameExit } from "./kit/GameExit";
import { FeedbackBadge } from "./kit/FeedbackBadge";
import { TAXI_CONVERSATION, TAXI_UI as words } from "../content/taxi";
import { speechSupported } from "../convo/speech";
import { game } from "../game/gameRef";
import { useTaxi } from "../game/taxi/store";
import { GlossLine } from "./kit/GlossLine";
import { PhraseSave } from "./kit/PhraseSave";
import { ScoreCard, ScoreNumber } from "./kit/ScoreCard";
import { Icon } from "./icons";
import "./taxi.css";

const cash = (cents: number) => `$${(cents / 100).toFixed(2)}`;
const act = (name: string, value?: string | boolean) => game?.modeAction("taxi", name, value);
const assistKey = (key: string) => key === " " ? "assist-space" : key === "Enter" ? "assist-enter" : null;
const actionIcons = { left: "arrowLeft", right: "arrowRight", straight: "arrowUp", stop: "stop" } as const;
const { situation: situationId } = TAXI_CONVERSATION;
const source = { situationId };

export function TaxiOverlay({ touch }: { touch: boolean }) {
  const { line, revealed, action, gloss, choices, mic, micOn, result, review, progress, total, feedback, retry, replay } = useTaxi();
  if (result) return <div className={result.hotel ? "taxi-hotel-result" : undefined}><ScoreCard title={words.title} ratio={result.points / result.max}
    score={<><ScoreNumber value={result.points} />/{result.max}</>}
    rows={[
      { label: words.turns, value: `${result.first}/${result.total}` },
      { label: words.cleanStop.lt, value: `${Number(result.cleanStop)}/1` },
      { label: words.collisionFree.lt, value: `${Number(result.crashes === 0)}/1` },
      { label: words.fare, value: cash(result.fare) },
      { label: words.tip, value: cash(result.tip) },
      { label: words.stop, value: result.onTarget ? words.atDoor : words.tooFar },
    ]}
    phrases={{ label: words.cards, count: result.cards }}
    review={review}
    again={{ label: words.again, run: () => act("again") }}
    done={{ label: words.done, run: () => game?.modeExit() }}
  /></div>;

  const listening = mic.status === "starting" || mic.status === "listening";
  return (
    <div className="taxi-overlay">
      <GameExit corner label={words.done} onClick={() => game?.modeExit()} lang="lt" />
      {line && (
        <div className="taxi-cue">
          <div className="taxi-instruction">
            {gloss || revealed === line
              ? <div className="taxi-line phrase-save-row" data-line={line.key} lang="en">
                  <GlossLine sentence={line.sentence} gloss={gloss || revealed === line} source={source} />
                  <PhraseSave sentence={line.sentence} {...source} iconOnly />
                </div>
              : <button className="taxi-line taxi-reveal" data-pad-aux data-line={line.key} onClick={() => useTaxi.setState({ revealed: line })} lang="lt">
                  <Icon name="speaker" size={20} /><span>{words.hear}<small>{words.show}</small></span>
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
                ? <button className="taxi-cue-tool" data-pad-aux type="button" aria-label={words.retry} title={words.retry} onClick={() => act("retry")}>
                    <Icon name="restart" size={20} />{!touch && <kbd aria-hidden="true">R</kbd>}
                  </button>
                : replay && <button className="taxi-cue-tool" data-pad-aux type="button" aria-label={words.hear} title={words.hear} onClick={() => act("replay")}>
                    <Icon name="speaker" size={20} />
                  </button>}
            </div>
          </div>
          {action && <button key={action} type="button" lang="lt" className="taxi-action" data-action={action}
            onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); act("assist", true); }}
            onPointerUp={() => act("assist", false)} onPointerCancel={() => act("assist", false)}
            onLostPointerCapture={() => act("assist", false)}
            onKeyDown={(e) => {
              const source = assistKey(e.key);
              if (!source) return;
              e.preventDefault();
              e.stopPropagation();
              if (!e.repeat) act(source, true);
            }}
            onKeyUp={(e) => { const source = assistKey(e.key); if (source) act(source, false); }}
            onBlur={() => act("assist-blur")}
          >
            <Icon name={actionIcons[action]} className="taxi-action-icon" size={48} strokeWidth={2.5} />
            <span>{words.actions[action].label}</span>
            {!touch && <kbd>{words.actions[action].key}</kbd>}
          </button>}
        </div>
      )}
      {!!choices.length && (
        <div className="taxi-choices" data-pad-scope="taxi">
          <div className="taxi-turn" lang="lt">
            {speechSupported() && <button className={`mic${listening ? " listening" : ""}`} aria-label={micOn && listening ? words.micOff : words.micOn}
              onClick={() => act("mic", !(micOn && listening))}><Icon name="mic" size={24} /></button>}
            <div>
              <b>{mic.status === "unclear" ? words.retry : words.turn}</b>
              <small>{mic.heard ? <span lang="en">„{mic.heard}“</span> : listening ? words.listen : words.answer}</small>
            </div>
          </div>
          {choices.map(({ key, sentence }, i) => (
            <div className="phrase-save-row" key={key}>
              <button className="taxi-choice" type="button" data-line={key} onClick={() => act("choose", key)}>
                {!touch && <kbd>{i + 1}</kbd>}
                <span lang="en">{sentence.en}</span>
                <small lang="lt">{sentence.nat}</small>
              </button>
              <PhraseSave sentence={sentence} situationId={situationId} iconOnly />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
