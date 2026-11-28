import { useCallback, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { WORD_GATE_UI } from "../../content/road";
import { SITUATION_BY_ID } from "../../content/situations/catalog";
import { boardFaces, BOARD_FONT, faceHeight, FACE_WIDTH, WIDE_BOARD_VIEW, type FaceMode } from "../../game/kit/boardFaces";
import { SayIt } from "./SayIt";
import type { SayItCue } from "../../game/kit/sayIt";
import { karaoke } from "../../game/road/karaoke";
import { gateOptions, gatePhraseEntry } from "../../game/road/phraseEntries";
import type { PlayWay } from "../../game/road/save";
import type { GateFeedback, RoadResult } from "../../game/road/store";
import type { GateWord, Prompt } from "../../game/road/words";
import { EndDestination } from "../Conversation";
import { Interlinear } from "../Interlinear";
import { Icon } from "../icons";
import { HL, L, TL } from "../i18n";
import { FeedbackBadge } from "./FeedbackBadge";
import { LANE_PAINT } from "../../game/road/gates";
import { SEA_LANE_PAINT } from "../../game/sea/buoys";
import { GlossLine } from "./GlossLine";
import { PhraseChooser } from "./PhraseChooser";
import { PhraseSave } from "./PhraseSave";
import { phraseHelper, type PhraseReviewEntry } from "./phraseLine";
import { ScoreCard, ScoreNumber } from "./ScoreCard";
import "./wordGates.css";

const km = new Intl.NumberFormat(HL, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const clockText = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

type CueWords = Record<"title" | "time" | "streak" | "right" | "wrong" | "gap" | "hear" | "hint" | "replay" | "town", string>;
type ScoreWords = Record<"finish" | "points" | "correct" | "bestStreak" | "distance" | "cards" | "again" | "town" | "record" | "missed" | "from" | "guide", string>;

let textMeasure: CanvasRenderingContext2D | null | undefined;

const fontFamily = `"${BOARD_FONT}", Arial, sans-serif`;
function typeset(text: string, width: number, height: number, maxLines: number, maxSize: number) {
  textMeasure ??= globalThis.document?.createElement("canvas").getContext("2d");
  if (textMeasure) textMeasure.font = `800 100px ${fontFamily}`;
  const words = text.split(/\s+/);
  const splits = [[text]];
  for (let first = 1; first < words.length; first++) {
    const start = words.slice(0, first).join(" ");
    splits.push([start, words.slice(first).join(" ")]);
    if (maxLines < 3) continue;
    for (let second = first + 1; second < words.length; second++)
      splits.push([start, words.slice(first, second).join(" "), words.slice(second).join(" ")]);
  }
  const widths = new Map<string, number>();
  return splits.map((lines) => {
    const ink = Math.max(...lines.map((line) => {
      if (!widths.has(line)) {
        const m = textMeasure?.measureText(line);
        const advance = m?.width ?? line.length * 57;
        widths.set(line, Math.max(advance,
          2 * ((m?.actualBoundingBoxLeft ?? 0) + advance / 2),
          2 * ((m?.actualBoundingBoxRight ?? advance) - advance / 2)));
      }
      return widths.get(line)!;
    }));
    const fit = width * 100 / ink, lineHeight = lines.length === 3 ? 1 : 1.08;
    return { lines, fit, lineHeight, heightFit: Math.min(maxSize, height / (lines.length * lineHeight)) };
  });
}

function gateLayouts(prompt: Prompt, width: number, height: number, maxSize: number, minSize: number, compress = true) {
  const candidates = prompt.options.map((text) => {
    const layouts = typeset(text, width, height, prompt.phrase && text.length > 34 ? 3 : 2, maxSize);
    const minScale = !compress || layouts.some(({ fit, heightFit }) => Math.min(fit, heightFit) >= minSize) ? 1 : 0.85;
    return layouts.map((layout) => ({ ...layout, size: Math.min(layout.fit / minScale, layout.heightFit) }));
  });
  const size = Math.min(...candidates.map((layouts) => Math.max(...layouts.map((layout) => layout.size))));
  return candidates.map((layouts) => {
    const fit = layouts.filter((layout) => layout.size >= size - 1e-6);
    const layout = fit.sort((a, b) => b.lines.length === a.lines.length
      ? b.fit - a.fit : a.lines.length - b.lines.length)[0];
    return { ...layout, size, scale: compress ? Math.min(1, layout.fit / size) : 1 };
  });
}

type Layout = ReturnType<typeof gateLayouts>[number];
const probes = ["tl", "tr", "bl", "br", "center", "em"];

function GateLabel({ mode, id, lane, text, layout, width, height, steer, card = false, reaction, locked = false }: {
  mode: FaceMode; id: number; lane: number; text: string; layout: Layout;
  width: number; height: number; steer?: (lane: number) => void; card?: boolean; reaction?: "right" | "missed" | "reveal"; locked?: boolean;
}) {
  const kind = card ? "card" : "board";
  const ref = useCallback((node: HTMLElement | null) => boardFaces[mode].register(id, lane, node, kind), [mode, id, lane, kind]);
  useLayoutEffect(() => boardFaces[mode].setFontSize(id, lane, kind, layout.size), [mode, id, lane, kind, layout.size]);
  const paint = (mode === "road" ? LANE_PAINT : SEA_LANE_PAINT)[lane];
  const style = { width, height, fontSize: layout.size, fontFamily, lineHeight: layout.lineHeight, "--gate-paint": paint };
  const props = { ref, className: card ? "road-gate-card" : "road-gate", "data-lane": lane, "aria-label": text, "data-reaction": reaction, style };
  const content = <>
    {layout.lines.map((line, i) => <span key={i} style={{ transform: `scaleX(${layout.scale})` }}>{line}</span>)}
    {(reaction === "right" || reaction === "reveal") && <i className="road-board-tick" aria-hidden="true" />}
    {probes.map((probe) => <i key={probe} aria-hidden data-face-probe={probe} />)}
  </>;
  return steer ? <button type="button" disabled={locked} data-pad-aux data-pad-answer={mode === "sea" && !locked ? lane : undefined}
    {...props} onClick={() => steer(lane)}>{content}</button> : <div {...props}>{content}</div>;
}

export function GateLabels({ mode, prompt, gateId, steer, answeredLane, choosing, roadAnswer }: {
  mode: FaceMode; prompt: Prompt; gateId: number; steer?: (lane: number) => void; answeredLane?: number; choosing?: boolean; roadAnswer?: { lane: number; correct: boolean };
}) {
  const band = useRef<HTMLDivElement>(null);
  const [cardSize, setCardSize] = useState({ width: 0, height: 0, wide: false, portrait: false });
  const tall = !!prompt.phrase && prompt.options.some((text) => text.length > 34);
  useLayoutEffect(() => {
    const row = band.current;
    const header = row?.parentElement?.parentElement?.querySelector(".road-header");
    if (!row || !header) return;
    const measure = () => {
      const root = row.parentElement!.getBoundingClientRect();
      const dash = header.getBoundingClientRect();
      const gap = mode === "road" ? Number.parseFloat(getComputedStyle(row).getPropertyValue("--road-card-gap")) || 5 : 5;
      row.style.top = `${dash.bottom - root.top + gap}px`;
      const wide = window.innerWidth >= WIDE_BOARD_VIEW && window.innerHeight > 520;
      const portrait = mode === "road" && window.innerHeight > window.innerWidth;
      for (const [lane, element] of Array.from(row.children).entries()) {
        const rect = element.getBoundingClientRect();
        boardFaces[mode].setCardRect(gateId, lane, { left: rect.left - root.left, top: rect.top - root.top, width: rect.width, height: rect.height });
        if (lane === 0) setCardSize((old) => old.width === rect.width && old.height === rect.height && old.wide === wide && old.portrait === portrait
          ? old : { width: rect.width, height: rect.height, wide, portrait });
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    observer.observe(row);
    window.addEventListener("resize", measure);
    return () => { observer.disconnect(); window.removeEventListener("resize", measure); };
  }, [gateId, mode, tall]);
  const board = useMemo(() => gateLayouts(prompt, FACE_WIDTH - 5, faceHeight(mode) - 3, cardSize.portrait ? 36 : 32, 22), [prompt, mode, cardSize.portrait]);
  const cards = useMemo(() => cardSize.width > 0 && gateLayouts(prompt, cardSize.width - 8, cardSize.height - 12, cardSize.wide ? 34 : cardSize.portrait ? 22 : 25, cardSize.wide ? 20 : 16, mode !== "road"),
    [prompt, cardSize, mode]);
  return <div className="road-gates" data-choosing={choosing || undefined} data-gate-id={gateId} lang={prompt.gap || prompt.phrase ? TL : HL}>
    <div ref={band} className={`gate-card-band${tall ? " three-lines" : ""}`} aria-hidden="true"><i /><i /><i /></div>
    {prompt.options.map((text, lane) => (answeredLane === undefined || lane === answeredLane) && <GateLabel
      key={lane} mode={mode} id={gateId} lane={lane} text={text} layout={board[lane]} width={FACE_WIDTH} height={faceHeight(mode)} steer={steer}
      locked={answeredLane !== undefined || !!roadAnswer}
      reaction={roadAnswer && (lane === roadAnswer.lane ? (roadAnswer.correct ? "right" : "missed")
        : lane === prompt.right ? "reveal" : undefined)} />)}
    {cards && !roadAnswer && answeredLane === undefined && prompt.options.map((text, lane) => <GateLabel key={`card-${lane}`}
      mode={mode} id={gateId} lane={lane} text={text} layout={cards[lane]} width={cardSize.width} height={cardSize.height} steer={steer} card />)}
  </div>;
}

export function WordGateStart({ way, start, done, town }: {
  way: PlayWay; start(way: PlayWay): void; done(): void; town: string;
}) {
  const ways: PlayWay[] = [way, way === "words" ? "phrases" : "words"];
  return <div className="word-gate-start">
    <section data-pad-scope="word-setup" role="dialog" aria-labelledby="word-gate-start-title">
      <h2 id="word-gate-start-title">{L(WORD_GATE_UI.heading)}</h2>
      <div className="word-gate-ways">
        {ways.map((id) => <button key={id} type="button" data-way={id}
          data-pad-default={id === way || undefined} aria-current={id === way || undefined} autoFocus={id === way} onClick={() => start(id)}>
          <strong>{L(WORD_GATE_UI[id].title)}</strong><small>{L(WORD_GATE_UI[id].line)}</small>
        </button>)}
      </div>
      <button className="btn soft" data-pad-back onClick={done}>{L(town)}</button>
    </section>
  </div>;
}

export function GateKaraoke({ mode, wrong }: { mode: FaceMode; wrong: string }) {
  return <div ref={karaoke[mode].attach} className="road-karaoke" aria-live="polite" hidden>
    <FeedbackBadge correct={false}>{L(wrong)}</FeedbackBadge>
    <span className="road-karaoke-line" lang={TL} />
  </div>;
}

function KaraokeSave({ mode, title }: { mode: FaceMode; title: string }) {
  const player = karaoke[mode];
  const phrase = useSyncExternalStore(player.subscribe, player.snapshot, player.snapshot);
  return phrase && <PhraseSave {...gatePhraseEntry(phrase, title)} />;
}

export function WordGateHeader({ game, sayIt, words, prompt, feedback, remaining, streak, showHint, home, replay, extraButton, extraMeter, questionSlot, progressLine, timerMark }: {
  game: FaceMode; sayIt?: SayItCue;
  words: CueWords; prompt?: Prompt; feedback?: GateFeedback;
  remaining: number; streak: number; showHint: boolean; home(): void; replay(): void;
  extraButton?: ReactNode; extraMeter?: ReactNode; questionSlot?: ReactNode; progressLine?: ReactNode; timerMark?: ReactNode;
}) {
  const title = L(words.title);
  const showTargets = !!prompt && (!!prompt.phrase || (!!prompt.gap && !feedback));
  const entries = useMemo(() => prompt && showTargets ? gateOptions(prompt, title) : undefined, [prompt, showTargets, title]);
  return <header className="road-header" data-pad-aux>
      <div className="road-dash">
        <button className="road-icon" data-pad-back aria-label={L(words.town)} title={L(words.town)} onClick={home}><Icon name="home" size={21} /></button>
        <h1>{L(words.title)}</h1>
        <div className="road-meters">
          <span>{L(words.time)} <b className={game === "road" ? "road-timer-value" : undefined}>
            {clockText(remaining)}{game === "road" && <span className="road-timer-mark">{timerMark}</span>}
          </b></span>
          <span>{L(words.streak)} <b key={game === "road" ? streak : undefined}
            data-road-pop={game === "road" && (streak === 3 || streak === 5 || streak === 8) || undefined}>{streak}</b></span>
          {extraMeter}
        </div>
        {!questionSlot && (entries || feedback?.options) && <PhraseChooser entries={entries ?? feedback?.options ?? []} targetOnly={!!entries} />}
        <KaraokeSave mode={game} title={title} />
        {extraButton}
      </div>
      {questionSlot ?? (feedback?.correcting && !feedback.comparison ? null : feedback ? <div className={`road-feedback ${feedback.correct ? "correct" : "wrong"}`} aria-live="polite">
        {!feedback.correcting && <FeedbackBadge correct={feedback.correct}>{L(feedback.correct ? words.right : words.wrong)}</FeedbackBadge>}
        {feedback.comparison ? <span className="road-miss-comparison" lang={feedback.comparison.lang}>
          <b aria-hidden="true">×</b> {feedback.comparison.chosen} · <b aria-hidden="true">✓</b> {feedback.comparison.expected}
        </span> : (feedback.saveWord || !feedback.correct) && <span className="road-feedback-word">
          <span lang={TL}>{feedback.entry.sentence.en}</span> · {phraseHelper(feedback.entry.sentence)}
        </span>}
        {!feedback.correcting && feedback.saveWord && <PhraseSave {...feedback.entry} />}
        {!feedback.correcting && feedback.gapEntry && <div className="road-gap-review phrase-save-row">
          <div><strong lang={TL}>{feedback.gapEntry.sentence.en}</strong><small lang={HL}>{phraseHelper(feedback.gapEntry.sentence)}</small></div>
          <PhraseSave {...feedback.gapEntry} />
        </div>}
      </div> : prompt && (!prompt.phrase || sayIt) && <div className={`road-cue${prompt.phrase ? " phrase-cue" : ""}`}>
        <div className="road-question">
          <strong>{prompt.phrase?.p ?? L(prompt.gap ? words.gap : words.hear)}</strong>
          {!prompt.gap && <button className="road-icon road-replay" aria-label={L(words.replay)} title={L(words.replay)} onClick={replay}><Icon name="speaker" size={21} /></button>}
          <SayIt game={game} cue={sayIt} />
        </div>
        {prompt.gap && <div className="road-gap">
          <Interlinear s={prompt.gap.sentence} lt ipa={false} partial={TL === "es"} source={{ situationId: prompt.gap.word.situation }} />
        </div>}
        {showHint && <p className="road-hint">{L(words.hint)}</p>}
      </div>)}
      {progressLine}
    </header>
}

const sameWord = (a: GateWord, b: GateWord) => a.en === b.en && a.situation === b.situation;
const Comeback = () => <small className="road-comeback">{L(WORD_GATE_UI.recovered)}</small>;

function PracticeSelection({ items, index, choose, entries, label, labelledBy }: {
  items: GateWord[]; index: number; choose(index: number): void;
  entries?: readonly PhraseReviewEntry[]; label?: string; labelledBy?: string;
}) {
  const pair = (i: number) => {
    const entry = entries?.[i];
    return entry ? { en: entry.sentence.en, lt: phraseHelper(entry.sentence) } : items[i];
  };
  const { en, lt } = pair(index);
  const entry = entries?.[index];
  const text = <><strong lang={TL}>{en}</strong> <span lang={HL}>· {lt}</span></>;
  return <div className="phrase-save-row">
    {items.length === 1 ? <div>{text}</div> : <div className="road-practice-picker">
      <select data-pad-adjust aria-label={label} aria-labelledby={labelledBy} value={index} onChange={(event) => choose(Number(event.target.value))}
        onKeyDown={(event) => { if (event.key !== "Escape" && event.key !== "Tab") event.stopPropagation(); }}>
        {items.map(({ en, situation }, i) => {
          const option = pair(i);
          return <option key={`${situation}|${en}`} value={i}>{option.en} · {option.lt}</option>;
        })}
      </select>
      <div className="road-practice-value" aria-hidden="true">{text}</div>
    </div>}
    {entry && <PhraseSave {...entry} />}
  </div>;
}

function PracticeItems({ items, recovered, label, entries }: { items: GateWord[]; recovered: GateWord[]; label: string; entries?: readonly PhraseReviewEntry[] }) {
  const [index, setIndex] = useState(0);
  return <section className="road-missed road-practice">
    <article>
      <PracticeSelection items={items} index={index} choose={setIndex} label={label} entries={entries} />
      {recovered.some((other) => sameWord(items[index], other)) && <Comeback />}
    </article>
  </section>;
}

export function WordGateResult({ result, words, actions, children }: {
  result: RoadResult; words: ScoreWords;
  actions: { again(): void; done(): void; guide(): void }; children?: ReactNode;
}) {
  const [missedIndex, setMissedIndex] = useState(0);
  const word = result.missed[missedIndex];
  const sit = word && SITUATION_BY_ID[word.situation];
  const practiced = result.phrases ?? result.recovered.filter((item) => !result.missed.some((other) => sameWord(item, other)));
  return <div className="road-result">
    <ScoreCard title={L(words.finish)} ratio={result.right / Math.max(1, result.total)} said={result.said} review={result.review}
      score={<><small>{L(words.points)}</small> <ScoreNumber value={result.points} /></>}
      rows={[
        { label: L(words.correct), value: `${result.right}/${result.total}` },
        { label: L(words.bestStreak), value: result.streak },
        { label: L(words.distance), value: `${km.format(result.distance / 1000)} km` },
      ]}
      phrases={{ label: L(words.cards), count: result.cards }}
      again={{ label: L(words.again), run: actions.again }}
      done={{ label: L(words.town), run: actions.done }}>
        {result.record && <b className="road-record">{L(words.record)}</b>}
        {children}
        {!!practiced.length && <PracticeItems items={practiced} recovered={result.recovered} entries={result.practiceEntries} label={L(result.phrases ? words.cards : words.missed)} />}
        {word && <section className="road-missed">
          <h3 id="road-missed-title">{L(words.missed)}</h3>
          <article>
            <PracticeSelection items={result.missed} index={missedIndex} choose={setMissedIndex}
              labelledBy="road-missed-title" entries={result.missedEntries} />
            {result.recovered.some((item) => sameWord(item, word)) && <Comeback />}
            {sit && <><small>{L(words.from)}</small><EndDestination sit={sit} label={L(words.guide)} close={actions.guide} /></>}
          </article>
        </section>}
    </ScoreCard>
  </div>;
}

