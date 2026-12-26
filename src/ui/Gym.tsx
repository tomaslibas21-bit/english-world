import { GameExit } from "./kit/GameExit";
import { useLayoutEffect, useRef, type KeyboardEvent, type SyntheticEvent } from "react";
import { GYM_MOVE_LABELS, GYM_UI as words, learnerLang, type GyMoveId } from "../content/gym";
import { game } from "../game/gameRef";
import { GYM_KEYS } from "../game/gym/round";
import { useGym, type GymView } from "../game/gym/store";
import { L } from "./i18n";
import { Icon } from "./icons";
import { Interlinear } from "./Interlinear";
import { FeedbackBadge } from "./kit/FeedbackBadge";
import { InlineNpcCaption } from "./kit/InlineNpcCaption";
import { useNpcCaption } from "../game/kit/npcCaption";
import { GlossLine } from "./kit/GlossLine";
import { SayIt } from "./kit/SayIt";
import { ScoreCard } from "./kit/ScoreCard";
import { useScreen } from "./useScreen";
import "./gym.css";

const act = (action: string, move?: GyMoveId) => game?.modeAction("gym", action, move);
const stop = (event: SyntheticEvent) => event.stopPropagation();

function keepButtonKeys(event: KeyboardEvent<HTMLElement>) {
  if ((event.key === "Enter" || event.key === " ") && event.target instanceof HTMLButtonElement) {
    event.stopPropagation();
    if (event.repeat) event.preventDefault();
  }
}

const figures: Record<GyMoveId, { head: [number, number]; limbs: string; marks: string }> = {
  jacks: { head: [24, 12], limbs: "M24 18v12M10 6l7 11 7 4 7-4 7-11M24 30 13 42H9m15-12 11 12h4", marks: "M4 15l4 4m36-4-4 4" },
  toes: { head: [36, 24], limbs: "m14 21 18 3m-18-3-2 19h6m-4-19 7 19h6m3-16 1 10-5 7m9-13 2 9-5 4", marks: "M19 15q9 0 14 5" },
  squats: { head: [21, 13], limbs: "m20 19-5 10 16 1-5 11h8m-19-12 10 5-6 7h5m-4-20 12 2 8-2", marks: "M8 20v11m-3-3 3 3 3-3" },
  circles: { head: [24, 12], limbs: "M24 18v13m0-10-14 2m14-2 14 2M24 31l-5 11h-4m9-11 5 11h4", marks: "M10 17a6 6 0 0 0-2 11m30-11a6 6 0 0 1 2 11" },
  run: { head: [29, 9], limbs: "m26 15-6 13 13-4 5 9m-18-5-5 10-7-2m17-19 7 3 4-5m-12 3-9 5-4-4", marks: "M6 11h9m-11 5h5" },
  reach: { head: [24, 17], limbs: "M24 23v10m0-8-5-4-2-15m7 19 5-4 2-15m-7 27-3 10h-3m6-10 3 10h3", marks: "M10 17v-7m28 7v-7" },
  lunges: { head: [22, 10], limbs: "m22 16-1 10 14 1 1 14h6M21 26l-6 12-9 2-2 3m18-25 4 6-4 3m-1-9-4 6 3 3", marks: "M33 22h9m-3-3 3 3-3 3" },
  pushups: { head: [39, 19], limbs: "m33 22-12 4-12 6-2 6m14-12-12 3-4 6m28-13 4 6-5 10h5m-7-14 2 6-5 8h4", marks: "M5 42h36m-20-5v-5" },
};

function MoveGlyph({ move }: { move: GyMoveId }) {
  const { head, limbs, marks } = figures[move];
  return <svg className="gym-glyph" viewBox="0 0 48 48" fill="none" stroke="currentColor"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <circle cx={head[0]} cy={head[1]} r="3.5" />
    <path d={limbs} />
    <path className="gym-motion-mark" d={marks} />
  </svg>;
}

function RepMarks({ marks, total }: Pick<GymView, "marks" | "total">) {
  return <span className="gym-marks" aria-hidden="true">
    {Array.from({ length: total }, (_, slot) => <i key={slot} data-mark={marks[slot]} />)}
  </span>;
}

function GymRoundView({ view, touch }: { view: GymView; touch: boolean }) {
  const viewport = useRef<HTMLDivElement>(null);
  const header = useRef<HTMLElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const { portraitPhone, sidewaysPhone } = useScreen();
  const compact = portraitPhone || sidewaysPhone;
  const spoken = useNpcCaption((s) => s.caption?.mode === "gym" ? s.caption.line : undefined);
  const { phase, caption, line, feedback, picked, highlight, index, total, options, observeFrame,
    retryTarget, keyAccent, repeat, repeatQueued, marks, contact } = view;
  useLayoutEffect(() => {
    if (viewport.current) return observeFrame(viewport.current, header.current, dock.current);
  }, [observeFrame]);

  const call = options.length > 0;
  const choose = phase === "choose";
  return (
    <div className="gym-overlay" ref={viewport} data-phase={phase} data-touch={touch || undefined}
      data-compact={compact || undefined} data-sideways={sidewaysPhone || undefined} lang={learnerLang}
      onPointerDown={stop} onPointerUp={stop} onPointerCancel={stop} onClick={stop} onKeyDown={keepButtonKeys}>
      <header className="gym-header" ref={header}>
        <div className="gym-header-bar">
          {(call || phase === "closing" || phase === "score") && <div className="gym-progress gym-paper">
            {phase !== "score" && <strong>{words.progress(index, total)}</strong>}
            <RepMarks marks={marks} total={total} />
          </div>}
          <GameExit label={words.exit} aria-keyshortcuts="Escape" data-gym-action="exit"
            onClick={() => marks.length === total ? act("done") : game?.modeExit()} />
        </div>
        <div className="gym-cue-lane" data-call={call || undefined} aria-live="polite" aria-atomic="true">
          {spoken && <div className="gym-cue gym-paper" data-gym-target={spoken.sentence.en}>
            <InlineNpcCaption key={spoken.key} line={spoken} />
          </div>}
          {!spoken && caption && !feedback && <div className="gym-cue gym-paper" data-line={caption.line.key} data-gym-target={caption.line.sentence.en}
            data-gym-gloss={caption.detail === "full" ? caption.line.sentence.nat : undefined}>
            {view.revealed ? <Interlinear s={caption.line.sentence} lt ipa={false} nat />
              : <GlossLine sentence={caption.line.sentence} gloss={caption.detail === "full"} />}
          </div>}
          {!spoken && line && <div className="gym-cue" data-line={line.key}>
            {feedback ? <div className="gym-feedback-copy gym-paper" data-feedback={feedback}><GlossLine sentence={line.sentence} compact gloss /></div>
              : <div className="gym-paper gym-opening-line"><GlossLine sentence={line.sentence} gloss /></div>}
          </div>}
        </div>
      </header>
      {contact && <span key={contact.beat} className="gym-contact" aria-hidden="true"
        style={{ left: `${contact.x * 100}%`, top: `${contact.y * 100}%` }} />}

      <div className="gym-bottom" ref={dock}>
        {phase === "ready" && <section className="gym-ready gym-paper">
          <h2>{words.readyTitle}</h2>
          <p>{L(touch ? words.readyTouch : words.readyKeys)}</p>
          <button className="btn" type="button" data-gym-action="start" onClick={() => act("start")}>{words.start}</button>
        </section>}
        {call && <div className="gym-dock gym-paper">
          <div className="gym-choices" role="group" aria-label={words.choices}>
            {options.map((move, slot) => {
              const [number, arrow, glyph] = GYM_KEYS[slot];
              return <button key={slot} type="button" aria-label={GYM_MOVE_LABELS[move]} aria-keyshortcuts={`${number} ${arrow}`}
                aria-description={repeat === move ? words.again : undefined}
                data-slot={number} data-move={move} data-hint={highlight === move || undefined}
                data-result={picked === move ? feedback : undefined} data-requested={retryTarget === move || undefined}
                data-repeat={repeat === move || undefined} data-repeat-queued={repeatQueued === move || undefined}
                data-key-accent={keyAccent === move || undefined}
                disabled={!choose && repeat !== move} onClick={() => act("pick", move)}>
                <MoveGlyph move={move} />
                {picked === move && feedback && <span className="gym-tile-badge" aria-hidden="true"><FeedbackBadge correct={feedback === "right"} /></span>}
                {(repeat === move || repeatQueued === move) && <span className="gym-repeat" aria-hidden="true"><Icon name="restart" size={18} /></span>}
                <kbd className="gym-keys" aria-hidden="true">{number} / {glyph}</kbd>
              </button>;
            })}
          </div>
          <div className="gym-actions">
            <button type="button" data-gym-action="replay" disabled={!choose} onClick={() => act("replay")}>
              <Icon name="speaker" size={17} /> <span>{words.replay}</span>
            </button>
            <button type="button" data-gym-action="reveal" aria-pressed={view.revealed}
              disabled={view.revealed || (!choose && phase !== "listen")} onClick={() => act("reveal")}>
              <span>{words.reveal}</span>
            </button>
            <div className="gym-mic">
              <SayIt game="gym" cue={view.sayIt} feedback={{ tip: L(words.sayItTip), miss: L(words.sayItMiss) }} />
            </div>
          </div>
        </div>}
        {phase === "score" && <div className="gym-result">
          <ScoreCard title={words.scoreTitle} ratio={view.ratio} said={view.score.said} rows={[
            { label: words.completed, value: `${view.score.completed}/${total}` },
            { label: words.firstTry, value: `${view.score.firstTry}/${total}` },
          ]} actions={<>
            <button className="btn" type="button" data-pad-default onClick={() => act("again")}>{words.again}</button>
            <button className="btn soft" type="button" onClick={() => act("done")}>{words.done}</button>
          </>} />
        </div>}
      </div>
    </div>
  );
}

export default function GymOverlay({ touch }: { touch: boolean }) {
  const view = useGym((state) => state.view);
  return view ? <GymRoundView view={view} touch={touch} />
    : <GameExit corner label={words.exit} data-gym-action="exit" aria-keyshortcuts="Escape" onClick={() => game?.modeExit()} />;
}
