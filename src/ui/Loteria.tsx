import { activityExitLabel, GameExit } from "./kit/GameExit";
import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { LOTERIA_SITUATION, LOTERIA_UI as words, TONA_LT, type LoteriaCard, type LoteriaRound } from "../editions/es/content/loteria";
import { speechSupported } from "../convo/speech";
import { game } from "../game/gameRef";
import type { KitLine } from "../game/kit/dialogue";
import { phraseEntries } from "../game/kit/phrases";
import { BOARD_SIZE, CORNERS, SIDE } from "../game/loteria/logic";
import { loteriaPicture } from "../game/loteria/location";
import { loteriaNames, useLoteria, type CardLabel } from "../game/loteria/store";
import { Icon } from "./icons";
import { HL, L, TL } from "./i18n";
import { InlineNpcCaption } from "./kit/InlineNpcCaption";
import { GlossLine } from "./kit/GlossLine";
import { PhraseChooser } from "./kit/PhraseChooser";
import { PhraseSave } from "./kit/PhraseSave";
import { SayIt } from "./kit/SayIt";
import { ScoreCard, ScoreNumber } from "./kit/ScoreCard";
import { STRINGS } from "./strings";
import "./loteria.css";

const act = (name: string, value?: string | boolean) => game?.modeAction("loteria", name, value);
const source = { situationId: LOTERIA_SITUATION };
const nextCard = L("Kita korta");
const palette = ["#f2d3ac", "#e2bbbd", "#c8dcbd", "#c3d8df", "#e5ccdd", "#ecdba0"];
const isCorner = (index: number) => CORNERS.some((corner) => corner === index);

const missingPictures = new Set<string>();
/** The deck's own back (public/loteria/back.webp) over the drawn pattern, which shows if the picture is missing. */
const BACK_ART = { "--card-back-art": `url("${loteriaPicture("back")}")` } as CSSProperties;

export function LoteriaTile({ card, label, pictureUrl, bean, compact }: {
  card: LoteriaCard;
  label: CardLabel;
  pictureUrl?: string;
  bean?: ReactNode;
  compact?: boolean;
}) {
  const [missing, setMissing] = useState<string>();
  return (
    <span className="loteria-tile">
      <span className="loteria-art" style={{ backgroundColor: palette[(card.n - 1) % palette.length] }}>
        {!compact && <span className="loteria-number">{card.n}</span>}
        {pictureUrl && missing !== pictureUrl && !missingPictures.has(pictureUrl)
          ? <img src={pictureUrl} alt="" decoding="async" onError={() => { missingPictures.add(pictureUrl); setMissing(pictureUrl); }} />
          : <span className="loteria-icon" aria-hidden="true">{card.icon}</span>}
        {bean}
      </span>
      <strong lang={TL}>{label.name}</strong>
      {!compact && <small lang={HL}>{label.gloss}</small>}
    </span>
  );
}

function Line({ line, kind }: { line: KitLine | null; kind: "caller" | "verse" | "neighbor" }) {
  return line && <div className={`loteria-line loteria-${kind}`} data-line={line.key}
    data-card-name={kind === "caller" && line.key.startsWith("lt_c_") || undefined}>
    {kind === "neighbor" && <b className="loteria-speaker">{TONA_LT.nom}</b>}
    <div className="phrase-save-row">
      <InlineNpcCaption key={line.key} line={{ ...line, ...source }} />
    </div>
  </div>;
}

function WinningEdge({ kind, cells }: { kind: LoteriaRound; cells: readonly number[] }) {
  if (!cells.length) return null;
  const first = cells[0], stride = cells[1] - first;
  const diagonal = "M2 2H100V90L110 100H200V190L210 200H300V290L310 300H398V398H300V310L290 300H200V210L190 200H100V110L90 100H2Z";
  const outline = kind === "esquinas"
    ? "M2 29V2H29 M371 2H398V29 M398 371V398H371 M29 398H2V371"
    : kind === "llena" ? "M2 2H398V398H2Z"
    : stride === 1 ? `M2 ${first / SIDE * 100 + 2}h396v96H2Z`
    : stride === SIDE ? `M${first * 100 + 2} 2h96v396h-96Z`
    : diagonal;
  return <svg className="loteria-winning-edge" viewBox="0 0 400 400" preserveAspectRatio="none" aria-hidden="true">
    <g transform={kind === "linea" && stride === SIDE - 1 ? "translate(400 0) scale(-1 1)" : undefined}>
      <path d={outline} vectorEffect="non-scaling-stroke" />
      <path d={outline} vectorEffect="non-scaling-stroke" />
    </g>
  </svg>;
}

function Shortcut({ children, touch }: { children: ReactNode; touch: boolean }) {
  return !touch && <kbd aria-hidden="true">{children}</kbd>;
}

export function LoteriaOverlay({ touch }: { touch: boolean }) {
  const {
    phase, kind, next, labels, board, covered, current, called, faceDown, caller, verse, neighbor,
    focus, glow, bounce, tip, ready, shoutSentence, winningCells, replay, canAdvance, landedCall, sayIt, choices, read, mic, micOn, result,
  } = useLoteria();
  // (after a silence or an error the microphone is off by itself: its button listens again, it doesn't switch off)
  const listening = mic.status === "listening" || mic.status === "starting";
  const names = useMemo(() => phraseEntries(source.situationId, loteriaNames([...board, ...called], labels)), [board, called, labels]);
  const grid = useRef<HTMLDivElement>(null);
  // A controller moves its focus ring over the cells (src/ui/gamepad.ts, "padfocus"): the board's cursor follows it.
  // Keyboard arrows, Tab and taps keep their own behavior; nothing here runs before a controller focuses a cell.
  useLayoutEffect(() => {
    const board = grid.current;
    if (!board) return;
    const follow = (event: Event) => {
      const index = Array.prototype.indexOf.call(board.children, event.target);
      if (index >= 0) act("focus", String(index));
    };
    board.addEventListener("padfocus", follow);
    return () => board.removeEventListener("padfocus", follow);
  }, []);
  // …and when the board moves its cursor (a called card), a cell the controller holds moves with it.
  useLayoutEffect(() => {
    const current = document.activeElement;
    if (!current?.matches(".loteria-cell[data-pad-focus]") || !grid.current?.contains(current)) return;
    const target = grid.current.children[focus];
    if (target instanceof HTMLButtonElement && target !== current && !target.disabled) target.focus({ preventScroll: true });
  }, [focus]);

  if (result && phase === "score") return (
    <div className="loteria-score" lang={HL}>
      <div className="loteria-score-scene" aria-hidden="true" />
      <ScoreCard title={L(words.title)} said={result.said} celebrate={result.winner === "learner"} score={result.winner === "learner" ? L(words.won) : L(words.wonBy, { nom: TONA_LT.nom })}
        rows={[
          { label: L(words.calls), value: <ScoreNumber value={result.calls} /> },
          { label: L(words.marked), value: L("{n} iš {of}", { n: result.covered, of: BOARD_SIZE }) },
          { label: L(words.heard), value: <ScoreNumber value={result.heard} /> },
        ]}
        phrases={{ label: L(words.cards), count: result.phrases }} review={result.review}
        again={{ label: STRINGS[`loteria:${words.again}`] ?? words.again, run: () => act("again") }}
        done={{ label: activityExitLabel, run: () => act("exit") }}>
        {winningCells.length === 4 && <div className="loteria-score-winning">
          <div>{winningCells.map((i) => <LoteriaTile key={i} card={board[i]} label={labels[board[i].id]}
            pictureUrl={loteriaPicture(board[i].id)} compact />)}</div>
          <button type="button" className="btn" onClick={() => act("practice")}>{L(words.readOut)}</button>
        </div>}
        <p className="loteria-next">{L(words.next, { round: L(words.round[next]).toLowerCase() })}</p>
      </ScoreCard>
    </div>
  );
  if (!board.length) return null;

  const playable = phase === "calling" || phase === "waiting";
  const reading = phase === "reading";
  const hint = ready ? L(words.tipShout) : tip ? L(words[tip]) : "";
  const showCard = current && !reading && phase !== "leaving";
  const visibleCaller = faceDown && caller?.key.startsWith("lt_c_") ? null : caller;
  return (
    <main className="loteria-play" data-phase={phase} data-pad-scope="choice" lang={HL}>
      <GameExit corner label={activityExitLabel} aria-keyshortcuts="Escape" showEscape={!touch} onClick={() => act("exit")} />
      <div className="loteria-stage">
        <div className="loteria-scene" aria-hidden="true" />
        <div className="loteria-stage-actions">
          <PhraseChooser entries={names} targetOnly={false} />
        </div>
      </div>
      <section className="loteria-draw" aria-live="polite">
        {showCard && <div className="loteria-current" data-face-down={faceDown}>
          {faceDown ? <span className="loteria-card-back" role="img" aria-label={L(words.listenFirst)} style={BACK_ART} />
            : <LoteriaTile key={current.id} card={current} label={labels[current.id]} pictureUrl={loteriaPicture(current.id)} />}
        </div>}
        <div className="loteria-spoken">
          {reading ? <>
            <div className="loteria-read-heading"><b>{L(words.readOut)}</b><span>{L(words.tipRead)}</span></div>
            <div className="loteria-read">
              {read.map((card) => {
                const i = choices.findIndex((choice) => choice.key === `lt_c_${card.id}`);
                return <button type="button" key={card.id} className="loteria-read-chip" data-pad-answer
                  data-line={`lt_c_${card.id}`} disabled={i < 0} onClick={() => act("read", `lt_c_${card.id}`)}>
                  <Icon name="speaker" size={15} /><span lang={TL}>{labels[card.id].name}</span>
                  {i >= 0 && <Shortcut touch={touch}>{i + 1}</Shortcut>}
                </button>;
              })}
            </div>
          </> : <>
            <div className="loteria-caption">
              <div className="loteria-caption-scroll" key={verse?.key ?? neighbor?.key ?? current?.id}
                tabIndex={verse || neighbor || visibleCaller ? 0 : undefined}
                onKeyDown={(event) => {
                  if (event.currentTarget === event.target && ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"].includes(event.key)) event.stopPropagation();
                }}>
                {showCard && faceDown && <div className="loteria-listen-first">{L(words.listenFirst)}</div>}
                {neighbor ? <Line line={neighbor} kind="neighbor" /> : <Line line={verse} kind="verse" />}
                {!neighbor && !verse && <Line line={visibleCaller} kind="caller" />}
                {!neighbor && verse && <Line line={visibleCaller} kind="caller" />}
              </div>
            </div>
            <div className="loteria-replay">
              <button type="button" className="loteria-small-button" disabled={!replay} onClick={() => act("replay")}>
                <Icon name="speaker" size={16} /> {L("Klausyti dar kartą")} <Shortcut touch={touch}>R</Shortcut>
              </button>
              <SayIt game="loteria" cue={sayIt} />
              <button type="button" className="loteria-stack" aria-label={nextCard} title={nextCard}
                disabled={!canAdvance} aria-keyshortcuts={touch ? undefined : "N"} onClick={() => act("next-card")}
                onKeyDown={(event) => {
                  if (event.key !== "Enter" && event.key !== " ") return;
                  event.stopPropagation();
                  if (event.repeat) event.preventDefault();
                }}>
                <span className="loteria-stack-icon" aria-hidden="true">
                  <span className="loteria-card-back" style={BACK_ART} /><span className="loteria-deal-arrow">↦</span>
                </span>
                <span className="loteria-stack-label">{nextCard}</span>
                {!!landedCall && <span className="loteria-stack-landing" key={landedCall} aria-hidden="true" />}
              </button>
            </div>
          </>}
        </div>
      </section>
      <section className="loteria-board-panel">
        <header className="loteria-board-heading">
          <span>{L(words.board)}</span>
          <strong>{L(words.round[kind])}</strong>
        </header>
        <p className="loteria-help" role="status">
          {phase === "opening" ? L(words.roundHelp[kind]) : hint}
        </p>
        <div ref={grid} className="loteria-board" data-perimeter={kind === "llena" && winningCells.length === BOARD_SIZE} data-pad-grid="loteria" role="group" aria-label={L(words.board)}>
          {board.map((card, index) => {
            const marked = covered.includes(index);
            return <button type="button" key={card.id} className="loteria-cell" data-card={card.id}
              data-pad-default={playable && focus === index || undefined}
              data-focus={!touch && focus === index} data-glow={glow === index} data-winning={winningCells.includes(index)}
              style={{ "--lot-win-order": winningCells.indexOf(index) } as CSSProperties} data-corner={kind === "esquinas" && isCorner(index)}
              aria-pressed={marked} disabled={!playable} onClick={(event) => { if (event.detail) event.currentTarget.blur(); act("cover", String(index)); }}>
              <LoteriaTile card={card} label={labels[card.id]} pictureUrl={loteriaPicture(card.id)} bean={marked
                ? <span className="loteria-bean loteria-settle" aria-hidden="true" />
                : bounce?.index === index && <span key={bounce.count} className="loteria-bean loteria-bounce" aria-hidden="true" />} />
            </button>;
          })}
          <WinningEdge kind={kind} cells={winningCells} />
        </div>
        <footer className="loteria-footer">
          <div className="loteria-history">
            <span>{L(words.calledCount, { n: called.length })}</span>
            <div tabIndex={called.length ? 0 : undefined} className="loteria-history-strip" data-pad-scroll
              aria-label={L(words.called)} onKeyDown={(e) => { if (e.key.startsWith("Arrow")) e.stopPropagation(); }}>
              {called.map((card) => <span key={card.id} title={labels[card.id].name} aria-label={labels[card.id].name}>{card.icon}</span>)}
            </div>
          </div>
          {speechSupported() && reading &&
            <button type="button" className="loteria-mic" aria-pressed={micOn && listening} aria-label={micOn && listening ? L("Išjungti mikrofoną") : L("Įjungti mikrofoną")}
              data-listening={listening} onClick={() => act("mic", !(micOn && listening))}>
              <Icon name="mic" size={19} />
            </button>}
          {shoutSentence && <PhraseSave sentence={shoutSentence} {...source} className="loteria-shout-save" />}
          <button type="button" className="loteria-shout" data-ready={ready} disabled={!playable}
            onClick={() => act("shout")}>{L(words.shout)} <Shortcut touch={touch}>L</Shortcut></button>
        </footer>
        <div className="loteria-keys">{!touch && <><kbd>← ↑ ↓ →</kbd><kbd>{L("Tarpas")} / Enter</kbd></>}</div>
      </section>
    </main>
  );
}
