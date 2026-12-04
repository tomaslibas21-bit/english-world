import { useCallback } from "react";
import { SEA_UI as words } from "../content/sea";
import { useStore } from "../state/store";
import { game } from "../game/gameRef";
import { seaPointsAnchor, showCrossingTitle, useSea, type CrossingTitle } from "../game/sea/store";
import { WORD_RIDE_TOUCH } from "../content/word-ride";
import { SEA_SECONDS } from "../game/sea/course";
import { HL, L } from "./i18n";
import { EARLY_GATE_PHRASES } from "../game/road/pacer";
import { GateLabels, GatePreviewChoices, WordGateHeader, WordGateResult, WordGateStart } from "./kit/WordGates";
import { WordRideTouch } from "./kit/WordRideTouch";
import "./road.css";
import "./sea.css";

const act = (name: string, value?: string) => game?.modeAction("sea", name, value);
const done = () => game?.modeExit();
const steer = (lane: number) => act("steer", String(lane));
const scoreActions = { again: () => act("again"), done, guide: () => act("guide") };
const pointsAnchor = (node: HTMLElement | null) => { seaPointsAnchor.node = node ?? undefined; };
function SeaCrossingTitle({ crossing }: { crossing: CrossingTitle }) {
  const ref = useCallback((node: HTMLElement | null) => {
    crossing.node = node ?? undefined;
    showCrossingTitle(crossing, crossing.opacity);
  }, [crossing]);
  return <div ref={ref} className="sea-crossing-title" aria-hidden="true">{L(words.title)}</div>;
}

export function SeaOverlay({ touch }: { touch: boolean }) {
  const { phase, way, remaining, points, pointsPop, streak, steered, prompt, cue, cuePending, passing, sayIt, feedback,
    gateId, openingGate, answeredLane, result, crossing, hurryAvailable } = useSea();
  const panel = useStore(state => state.hud.panel);
  if (panel && phase !== "guide") return null;
  const showHint = phase === "drive" && remaining >= SEA_SECONDS - 3;
  const choices = EARLY_GATE_PHRASES && prompt && gateId !== undefined
    ? <GatePreviewChoices key={gateId} mode="sea" id={gateId} prompt={prompt} steer={steer} /> : undefined;
  return <div className="sea-overlay" data-pad-tools={phase === "drive" || undefined} data-guiding={phase === "guide" || undefined} inert={phase === "guide"} lang={HL}>
    {phase === "briefing" && <WordGateStart way={way} start={(choice) => act("start", choice)} done={done} town={words.town} />}
    {(phase === "drive" || phase === "turn") && <>
      <WordGateHeader game="sea" words={words} phrases={way === "phrases"} {...{ prompt, cue, cuePending, sayIt, feedback, remaining, points, streak, showHint }}
        questionSlot={crossing && <SeaCrossingTitle crossing={crossing} />} openingChoices={!EARLY_GATE_PHRASES && openingGate ? steer : undefined}
        previewChoices={choices} reserveTitle={openingGate} home={done} replay={() => act("replay")} />
      {prompt && gateId !== undefined && <GateLabels key={gateId} mode="sea" prompt={prompt} gateId={gateId} steer={steer} answeredLane={answeredLane} early={EARLY_GATE_PHRASES} />}
      {passing && <GateLabels key={passing.gateId} mode="sea" prompt={passing.prompt} gateId={passing.gateId} answeredLane={passing.lane} early />}
      {phase === "drive" && <WordRideTouch mode="sea" act={act} touch={touch} hurryAvailable={hurryAvailable} />}
      {pointsPop && <div className="road-points-anchor" ref={pointsAnchor} aria-hidden="true">
        <b key={pointsPop.gateId} className="road-points-pop">+{pointsPop.amount}{pointsPop.hurried && <small>{L("Greičio premija")}</small>}</b>
      </div>}
      {showHint && <p className="road-controls" data-steered={steered || undefined} data-ride-gesture={touch || undefined}>
        {touch ? WORD_RIDE_TOUCH.seaHint.map((line) => <span key={line}>{line}</span>) : `${L(words.controls)} · ${L("Laikyk ↑, kad greitėtum")}`}
      </p>}
    </>}
    {(phase === "result" || phase === "guide") && result && <WordGateResult result={result} words={words} actions={scoreActions} />}
    {(phase === "loading" || phase === "unavailable") && <div className="sea-unavailable" data-pad-scope="choice">
      <strong>{L(phase === "loading" ? words.title : words.unavailable)}</strong>
      <button className="btn" data-pad-default data-pad-back onClick={done}>{L(words.town)}</button>
    </div>}
  </div>;
}
