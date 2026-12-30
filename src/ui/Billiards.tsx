import { GameExit } from "./kit/GameExit";
import { RETURN_TO_ARCADE, useArcade } from "../game/arcade/mode";
import { memo, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { BILLIARDS_SITUATION as situationId } from "../content/billiards-lines";
import { game } from "../game/gameRef";
import { useBilliards, type RackBall } from "../game/billiards/store";
import { ballColor } from "../game/billiards/table";
import type { KitLine } from "../game/kit/dialogue";
import { Icon } from "./icons";
import { FeedbackBadge } from "./kit/FeedbackBadge";
import { GlossLine } from "./kit/GlossLine";
import { PhraseChooser } from "./kit/PhraseChooser";
import { PhraseSave } from "./kit/PhraseSave";
import { SayIt } from "./kit/SayIt";
import { ScoreCard, ScoreNumber } from "./kit/ScoreCard";
import "./billiards.css";

const act = (name: string, value?: string) => game?.modeAction("billiards", name, value);

function BallBadge({ id, down }: RackBall) {
  return <span className={"bl-ball" + (id > 8 ? " striped" : "") + (down ? " down" : "")}
    style={{ "--bl-ball": ballColor(id) } as CSSProperties}><b>{id}</b></span>;
}

function BallRow({ name, balls, active }: { name: string; balls: RackBall[]; active: boolean }) {
  return <div className={"bl-row" + (active ? " current" : "")}>
    <span className="bl-row-name">{name}</span>
    {balls.map((ball) => <BallBadge {...ball} key={ball.id} />)}
    {balls.length > 0 && balls.every((ball) => ball.down) && <BallBadge id={8} down={false} />}
  </div>;
}

const Speech = memo(function Speech({ line }: { line: KitLine }) {
  return <div className="bl-speech phrase-save-row" data-line={line.key}>
    {line.pieces?.length === 2 ? <div className="bl-shot-words">
      {line.pieces.map((piece, i) => <div key={piece.say} data-pocket-word={i === 1 || undefined}>
        <GlossLine sentence={piece} gloss compact />
      </div>)}
    </div> : <GlossLine sentence={line.sentence} gloss compact />}<PhraseSave sentence={line.sentence} situationId={situationId} iconOnly />
  </div>;
});

function CallLabel({ mic }: { mic?: string }) {
  return <span className="bl-confirm-label" data-mic={mic}><Icon name="mic" size={15} />Pasakyk arba bakstelėk:</span>;
}

const CallReservation = memo(function CallReservation({ options }: { options: KitLine[] }) {
  return <div className="bl-confirm-measure" aria-hidden="true" inert>
    <CallLabel />
    <div className="bl-confirm-sizer">
      {options.map(({ key, sentence }) => <GlossLine key={key} sentence={sentence} gloss compact />)}
    </div>
  </div>;
});

function Choice({ line }: { line: KitLine }) {
  return <div className="phrase-save-row">
    <button className="bl-choice" data-line={line.key} onClick={() => act("choice", line.key)}>
      <GlossLine sentence={line.sentence} gloss compact />
    </button>
    <PhraseSave sentence={line.sentence} situationId={situationId} iconOnly />
  </div>;
}

function TablePad({ aiming, usable, correction }: { aiming: boolean; usable: boolean; correction: ReturnType<typeof useBilliards.getState>["correction"] }) {
  const gesture = useRef<{ id: number; x: number; y: number; last: number; dragging: boolean } | null>(null);
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (!usable || gesture.current || e.button !== 0) return;
    gesture.current = { id: e.pointerId, x: e.clientX, y: e.clientY, last: e.clientX, dragging: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    if (Math.hypot(e.clientX - g.x, e.clientY - g.y) > 5) g.dragging = true;
    if (g.dragging && aiming) {
      act("nudge", String((e.clientX - g.last) * 0.15));
      g.last = e.clientX;
    }
  };
  return <div className={"bl-table-pad" + (aiming ? " aiming" : "")}
    onPointerDown={down} onPointerMove={move}
    onPointerUp={(e) => {
      const g = gesture.current;
      if (!g || g.id !== e.pointerId) return;
      gesture.current = null;
      if (!g.dragging) act("tap", `${e.clientX},${e.clientY}`);
    }}
    onLostPointerCapture={(e) => { if (gesture.current?.id === e.pointerId) gesture.current = null; }}>
    {correction && <div className="bl-correction" aria-hidden="true">
      <i data-ring="ball" /><i data-ring="pocket" />
      {correction.answer.ball !== correction.actual.ball && <i data-ring="wrong-ball" />}
      {correction.answer.pocket !== correction.actual.pocket && <i data-ring="wrong-pocket" />}
    </div>}
  </div>;
}

function PowerBar({ power }: { power: number }) {
  const drag = useRef<{ id: number; start: number; pulled: boolean } | null>(null);
  const pull = (e: PointerEvent<HTMLButtonElement>, start: number) => {
    const rect = e.currentTarget.getBoundingClientRect();
    act("power", String(Math.max(0, Math.min(1, (e.clientY - start) / Math.max(1, rect.height - 18)))));
  };
  const cancel = (e: PointerEvent<HTMLButtonElement>) => {
    if (drag.current?.id !== e.pointerId) return;
    drag.current = null;
    act("power-end");
  };
  return <div className="bl-power">
    <span>Jėga</span>
    <button className="bl-power-track" aria-label="Jėga" style={{ "--bl-power": power } as CSSProperties}
      onPointerDown={(e) => {
        if (e.button !== 0 || drag.current) return;
        drag.current = { id: e.pointerId, start: e.clientY, pulled: false };
        e.currentTarget.setPointerCapture(e.pointerId);
        act("power-start");
      }}
      onPointerMove={(e) => {
        const current = drag.current;
        if (!current || current.id !== e.pointerId) return;
        current.pulled ||= e.clientY - current.start > 3;
        pull(e, current.start);
      }}
      onPointerUp={(e) => {
        const current = drag.current;
        if (!current || current.id !== e.pointerId) return;
        drag.current = null;
        if (current.pulled || e.clientY - current.start > 3) { pull(e, current.start); act("shoot"); }
        act("power-end");
      }}
      onPointerCancel={cancel} onLostPointerCapture={cancel} onClick={(e) => { if (e.detail) e.currentTarget.blur(); }}>
      <i className="bl-power-fill" /><i className="bl-power-knob" />
    </button>
    <output className="bl-power-value">{Math.round(power * 100)}%</output>
  </div>;
}

export function BilliardsOverlay({ touch }: { touch: boolean }) {
  const cabinet = useArcade((s) => s.playing === "billiards");
  const handoff = useArcade((s) => s.handoff);
  const returnButton = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (handoff === "waiting") returnButton.current?.focus({ preventScroll: true });
  }, [handoff]);
  const state = useBilliards();
  const { phase, side, line, choices, selection, pockets, available, call, sayIt, reveal, correct, result } = state;
  const aiming = phase === "aim" || phase === "break";
  // Space shoots now: it must not press a button that still has the focus (coming from the arcade, the way out).
  useLayoutEffect(() => { if (aiming) returnButton.current?.blur(); }, [aiming]);
  const picking = phase === "call" || phase === "listen";
  const waitingForTina = side === "tina" && phase === "tina";
  const showCall = !!call && (phase === "feedback" || (phase === "rolling" && side === "tina") || (phase === "listen" || waitingForTina) && reveal);
  const shotOk = phase === "feedback" && correct;
  const [tray, setTray] = useState(false);
  useLayoutEffect(() => { setTray(false); }, [phase]);
  const scoreTitle = result?.winner === "learner" ? "Laimėjai!" : result?.winner === "tina" ? "Laimėjo Tina" : "Lygiosios";
  return <div className="billiards" data-arcade-handoff={handoff ?? undefined}
    data-rich={state.rich || undefined} data-pad-scope={!aiming && phase !== "result" ? "billiards" : undefined} data-pad-phase={phase} data-phase={phase} lang="lt">
    <header className="bl-header">
      <section className="bl-status">
        <div className="bl-turn" aria-live="polite"><i />{side === "learner" ? "Tavo eilė" : "Tinos eilė"}</div>
        <div className="bl-rack">
          <BallRow name="Tu" balls={state.balls.learner} active={side === "learner"} />
          <BallRow name="Tina" balls={state.balls.tina} active={side === "tina"} />
        </div>
      </section>
      {phase !== "result" && <GameExit ref={returnButton} label={cabinet ? RETURN_TO_ARCADE : "Baigti"} onClick={() => game?.modeExit()} />}
    </header>
    <div className="bl-stage" inert={!!handoff}>
      <TablePad aiming={aiming} usable={picking || aiming} correction={state.correction} />
      {aiming && <PowerBar power={state.power} />}
    </div>
    <section className="bl-panel" inert={!!handoff} aria-live={picking ? "off" : "polite"}>
      {phase === "group" && <>
        <h2>Vienspalviai ar dryžuoti?</h2>
        <div className="bl-choices">{choices.map((choice) => <Choice key={choice.key} line={choice} />)}</div>
      </>}
      {picking && <>
        <div className="bl-instruction">
          <h2>{phase === "listen" ? "Ką paskelbė Tina? Pasirink rutulį ir kišenę." : "Paskelbk smūgį: pasirink rutulį ir kišenę."}</h2>
          {phase === "listen" && <div className="bl-listen-actions"><button className="bl-replay" disabled={state.replaying} onClick={() => act("replay")}>
            <Icon name="speaker" size={15} />Klausyti dar kartą
          </button><SayIt game="billiards" cue={state.replaying ? null : sayIt} /></div>}
        </div>
        {showCall && <Speech line={call} />}
        <button type="button" className="bl-choice bl-tray-toggle" aria-expanded={tray}
          aria-controls="bl-tray" onClick={() => setTray(!tray)}>
          <span>Rutulys</span><span aria-hidden="true">·</span><span>Kišenė</span><span aria-hidden="true">{tray ? "▴" : "▾"}</span>
        </button>
        <div className="bl-tray" id="bl-tray" data-open={tray}>
          <div className="bl-chip-heading">Rutulys</div>
          <div className="bl-ball-chips" role="group" aria-label="Rutulys">
            {[...available].sort((a, b) => a - b).map((id) => <button key={id} className="bl-ball-option" data-ball={id} aria-pressed={id === selection.ball}
              disabled={state.replaying} onClick={() => act("ball", String(id))}><BallBadge id={id} down={false} /></button>)}
          </div>
          <div className="bl-chip-heading">Kišenė</div>
          <div className="bl-pocket-options phrase-save-row">
            <div className="bl-pocket-chips" role="group" aria-label="Kišenė">
              {pockets.map(({ id, line }) => <button key={id} data-pocket={id} className="bl-choice" aria-pressed={id === selection.pocket}
                disabled={state.replaying} onClick={() => act("pocket", id)}>
                <GlossLine sentence={{ ...line.sentence, en: line.sentence.en.replace(/\.$/, ""),
                  nat: line.sentence.nat.replace(/\.$/, "") }} gloss compact />
              </button>)}
            </div>
            <PhraseChooser key={phase} entries={pockets.map(({ line }) => ({ sentence: line.sentence, situationId }))} />
          </div>
        </div>
        {phase === "call" && <div className="bl-confirm-actions phrase-save-row">
          <div className="bl-confirm-row">
            <CallReservation options={state.callOptions} />
            {call && <button className="bl-confirm" onClick={() => act("confirm")}>
              <CallLabel mic={state.mic.status} />
              <GlossLine sentence={call.sentence} gloss compact />
            </button>}
          </div>
          {call && <PhraseSave sentence={call.sentence} situationId={situationId} iconOnly />}
        </div>}
      </>}
      {aiming && <>
        {phase === "break" ? <h2>Pradinis smūgis – skelbti nereikia.</h2> : call && <Speech line={call} />}
        <div className="bl-aim">
          <button className="bl-nudge" aria-label="Taikyti kairiau" onClick={(e) => { if (e.detail) e.currentTarget.blur(); act("nudge", "-0.25"); }}>◀</button>
          {state.aimHelp && <p>{touch ? "Vilk pirštu – taikyk. Tada patrauk jėgos juostą ir paleisk."
            : "Spausk ar vilk ant stalo – taikyk. Nuspausk ir laikyk tarpo klavišą arba patrauk jėgos juostą ir paleisk."}</p>}
          <button className="bl-nudge" aria-label="Taikyti dešiniau" onClick={(e) => { if (e.detail) e.currentTarget.blur(); act("nudge", "0.25"); }}>▶</button>
        </div>
        {!touch && state.aimHelp && <small className="bl-key-help">← → – taikyti, tarpas – smūgis</small>}
      </>}
      {phase === "feedback" && <>
        <h2><FeedbackBadge correct={!!shotOk}>{shotOk ? "Teisingai!" : "Tina paskelbė:"}</FeedbackBadge></h2>
        {showCall && <Speech line={call} />}
      </>}
      {phase === "rolling" && showCall && <Speech line={call} />}
      {waitingForTina && (showCall ? <Speech line={call} /> : line && !call && <Speech line={line} />)}
      {(phase === "intro" || phase === "reply") && line && <Speech line={line} />}
      {phase === "reply" && <div className="bl-choices">
        {choices.map((choice) => <Choice key={choice.key} line={choice} />)}
        <button className="bl-replay" onClick={() => act("skip")}>Baigti</button>
      </div>}
    </section>
    {phase === "result" && result && <ScoreCard title={scoreTitle} celebrate={result.winner === "learner"} said={result.said}
      review={state.review}
      ratio={(result.called + result.understood) / Math.max(1, result.shots + result.listens)}
      rows={[
        { label: "Sėkmingi paskelbti smūgiai", value: <><ScoreNumber value={result.called} />/{result.shots}</> },
        { label: "Teisingai suprasti Tinos pranešimai apie smūgius", value: <><ScoreNumber value={result.understood} />/{result.listens}</> },
        { label: "Įmušti tavo rutuliai", value: <><ScoreNumber value={result.sunk} />/4</> },
      ]}
      again={{ label: "Dar vieną partiją", run: () => act("again") }}
      done={{ label: cabinet ? RETURN_TO_ARCADE : "Baigti", run: () => game?.modeExit() }}>
      {line?.key === "bl_rematch" && <Speech line={line} />}
    </ScoreCard>}
  </div>;
}
