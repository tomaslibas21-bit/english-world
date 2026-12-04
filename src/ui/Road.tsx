import { GameExit } from "./kit/GameExit";
import { useEffect, useRef } from "react";
import { RETURN_TO_ARCADE, useArcade } from "../game/arcade/mode";
import { ROAD_EDITION, ROAD_UI as nativeWords } from "../content/road";
import { WORD_RIDE_TOUCH } from "../content/word-ride";
import { speechSupported } from "../convo/speech";
import { game } from "../game/gameRef";
import { DRIVE_SECONDS, EARLY_GATE_PHRASES } from "../game/road/pacer";
import { useHurryHelp } from "../game/kit/wordRideControls";
import { roadMissAnchor, roadPointsAnchor, useRoad } from "../game/road/store";
import { Icon } from "./icons";
import { GlossLine } from "./kit/GlossLine";
import { PhraseSave } from "./kit/PhraseSave";
import { GateLabels, GatePreviewChoices, WordGateHeader, WordGateResult, WordGateStart } from "./kit/WordGates";
import { WordRideTouch } from "./kit/WordRideTouch";
import "./road.css";

function useRoadWords() {
  const cabinet = useArcade((s) => s.playing === "road");
  return cabinet ? { ...nativeWords, town: RETURN_TO_ARCADE } : nativeWords;
}

const act = (name: string, value?: string | boolean) => game?.modeAction("road", name, value);
const steer = (lane: number) => act("steer", String(lane));
const done = () => game?.modeExit();
const missAnchor = (node: HTMLElement | null) => { roadMissAnchor.node = node ?? undefined; };
const pointsAnchor = (node: HTMLElement | null) => { roadPointsAnchor.node = node ?? undefined; };
const { situation: situationId } = ROAD_EDITION.driver;
const source = { situationId };

function LiftLine() {
  const line = useRoad((s) => s.line);
  if (!line) return null;
  return <div className="road-lift-line phrase-save-row" data-line={line.key}>
    <GlossLine sentence={line.sentence} gloss source={source} /><PhraseSave sentence={line.sentence} {...source} iconOnly />
  </div>;
}

function LiftOffer({ touch }: { touch: boolean }) {
  const words = useRoadWords();
  const choices = useRoad((s) => s.choices);
  const mic = useRoad((s) => s.mic);
  const micOn = useRoad((s) => s.micOn);
  const listening = mic.status === "starting" || mic.status === "listening";
  return <div className="road-lift">
    <LiftLine />
    {!!choices.length && <div className="road-choices" data-pad-scope="road-offer">
      {speechSupported() && <div className="road-mic">
        <button className={`mic${listening ? " listening" : ""}`} type="button" aria-label={micOn && listening ? words.micOff : words.micOn}
          onClick={() => act("mic", !(micOn && listening))}><Icon name="mic" size={23} /></button>
        {mic.heard && <span lang="en">{mic.heard}</span>}
      </div>}
      {choices.map(({ key, sentence }, i) => <div className="phrase-save-row" key={key}>
        <button className="road-choice" type="button" data-line={key} onClick={() => act("choose", key)}>
          {!touch && <kbd>{i + 1}</kbd>}
          <span lang="en">{sentence.en}</span>
          <small lang="lt">{sentence.nat}</small>
        </button>
        <PhraseSave sentence={sentence} situationId={situationId} iconOnly />
      </div>)}
    </div>}
  </div>;
}

function DriveOverlay({ touch }: { touch: boolean }) {
  const words = useRoadWords();
  const prompt = useRoad((s) => s.prompt);
  const sayIt = useRoad((s) => s.sayIt);
  const choosing = useRoad((s) => s.choosing);
  const hurryAvailable = useRoad((s) => s.hurryAvailable);
  const usedHurry = useHurryHelp((state) => state.used);
  const roadAnswer = useRoad((s) => s.answer);
  const score = useRoad((s) => s.points);
  const points = useRoad((s) => s.pointsPop);
  const gateId = useRoad((s) => s.gateId);
  const feedback = useRoad((s) => s.feedback);
  const remaining = useRoad((s) => s.remaining);
  const streak = useRoad((s) => s.streak);
  const checkpoints = useRoad((s) => s.checkpointsPassed);
  const ghost = useRoad((s) => s.ghost);
  const cue = useRoad((s) => s.cue);
  const cuePending = useRoad((s) => s.cuePending);
  const passing = useRoad((s) => s.passing);
  const way = useRoad((s) => s.way);
  const brakePointer = useRef<number | null>(null);
  useEffect(() => () => {
    if (brakePointer.current === null) return;
    brakePointer.current = null;
    game?.hold(false);
  }, [touch]);
  const choices = EARLY_GATE_PHRASES && prompt && gateId !== undefined
    ? <GatePreviewChoices key={gateId} mode="road" id={gateId} prompt={prompt} steer={steer} choosing={choosing} /> : undefined;
  return <>
    <WordGateHeader game="road" words={words} phrases={way === "phrases"} {...{ prompt, cue, sayIt, feedback, remaining, streak }} points={score} showHint={remaining >= 147}
      home={done} replay={() => act("replay")} previewChoices={choices} cuePending={cuePending}
      timerMark={checkpoints > 0 && <i key={checkpoints} className="road-checkpoint-count" aria-hidden="true">{checkpoints}/2</i>}
      progressLine={<span className="road-progress" aria-hidden="true">
        <i style={{ width: `${100 * (1 - remaining / DRIVE_SECONDS)}%` }} />
        {[1, 2].map((check) => <b key={check} className="road-progress-tick" data-reached={check <= checkpoints || undefined}
          data-just-reached={check === checkpoints || undefined} />)}
      </span>}
      extraMeter={ghost && <span className="road-ghost">{words.ghost}</span>}
      extraButton={!touch && <button className="road-icon" aria-label={words.horn} title={words.horn} onClick={() => act("horn")}><Icon name="horn" size={21} /></button>} />
    {prompt && gateId !== undefined && <GateLabels key={gateId} mode="road" prompt={prompt} gateId={gateId} steer={steer}
      choosing={choosing} early={EARLY_GATE_PHRASES} roadAnswer={EARLY_GATE_PHRASES ? undefined : roadAnswer} />}
    {passing && <GateLabels key={passing.gateId} mode="road" prompt={passing.prompt} gateId={passing.gateId} roadAnswer={passing.answer} early />}
    {roadAnswer && !roadAnswer.correct && <div ref={missAnchor} className="road-miss-anchor" aria-hidden="true" data-lane={roadAnswer.lane}>
      <b key={passing?.gateId ?? gateId} className="road-miss-mark">×</b>
    </div>}
    {points && <div className="road-points-anchor" ref={pointsAnchor} aria-hidden="true">
      <b key={points.gateId} className="road-points-pop">+{points.amount}{points.hurried && <small>{"Greičio premija"}</small>}</b>
    </div>}
    <WordRideTouch mode="road" act={act} touch={touch} hurryAvailable={hurryAvailable}>
      <button type="button" className="road-icon" data-pad-aux aria-label={words.horn} onClick={() => act("horn")}><Icon name="horn" size={23} /></button>
      <button type="button" className="road-icon ride-brake" aria-label={words.drift}
        onPointerDown={(event) => {
          if (event.button !== 0 || brakePointer.current !== null) return;
          event.preventDefault();
          brakePointer.current = event.pointerId;
          event.currentTarget.setPointerCapture(event.pointerId);
          game?.hold(true);
        }} onLostPointerCapture={(event) => {
          if (brakePointer.current !== event.pointerId) return;
          brakePointer.current = null;
          game?.hold(false);
        }}>{words.drift}</button>
    </WordRideTouch>
    {!touch ? <div className="road-controls">{words.controls} · Laikyk ↑, kad greitėtum</div>
      : !usedHurry && remaining >= DRIVE_SECONDS - 3 && <p className="road-controls" data-ride-gesture>{WORD_RIDE_TOUCH.seaHint[0]}</p>}
  </>;
}

const scoreActions = { again: () => act("again"), done, guide: () => act("guide") };

export function RoadOverlay({ touch }: { touch: boolean }) {
  const words = useRoadWords();
  const phase = useRoad((s) => s.phase);
  const result = useRoad((s) => s.result);
  const way = useRoad((s) => s.way);
  return <div className="road-overlay" lang="lt">
    {phase === "lift" && <>
      <GameExit corner label={words.town} aria-keyshortcuts="Escape" onClick={done} />
      <LiftOffer touch={touch} />
    </>}
    {phase === "briefing" && <WordGateStart way={way} start={(choice) => act("start", choice)} done={done} town={words.town} />}
    {phase === "drive" && <DriveOverlay touch={touch} />}
    {phase === "result" && result && <WordGateResult result={result} words={words} actions={scoreActions}><LiftLine /></WordGateResult>}
    {(phase === "loading" || phase === "unavailable") && <div className="road-lift road-loading" data-pad-scope="road-status">
      <strong>{phase === "loading" ? words.title : words.unavailable}</strong>
      <button className="btn" data-pad-back onClick={done}>{words.town}</button>
    </div>}
  </div>;
}
