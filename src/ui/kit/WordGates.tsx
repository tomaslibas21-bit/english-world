import { hasNaturalTip } from "../natTip";
import { NatTip } from "../Interlinear";
import { useCallback, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { GATE_SAY_IT_MESSAGES } from "../../content/say-it";
import { SITUATION_BY_ID } from "../../content/situations/catalog";
import { boardFaces, BOARD_FONT, faceHeight, FACE_WIDTH, WIDE_BOARD_VIEW, type FaceMode } from "../../game/kit/boardFaces";
import type { ResolvedPhrase } from "../../game/kit/phrases";
import type { SayItCue } from "../../game/kit/sayIt";
import { LANE_PAINT } from "../../game/road/gates";
import { SEA_LANE_PAINT } from "../../game/sea/buoys";
import { karaoke } from "../../game/road/karaoke";
import { ridePhraseText } from "../../game/road/ridePhraseText";
import { gatePhraseOptions, gateWordEntry } from "../../game/road/phraseEntries";
import type { PlayWay } from "../../game/road/save";
import type { GateFeedback, RoadResult } from "../../game/road/store";
import type { GateWord, Prompt } from "../../game/road/words";
import { EndDestination } from "../Conversation";
import { Icon } from "../icons";
import { FeedbackBadge } from "./FeedbackBadge";
import { GateInk } from "./GateInk";
import { targetLang } from "../../content/gym";
import { EARLY_GATE_PHRASES, type CueClock } from "../../game/road/pacer";
import { PhraseChooser } from "./PhraseChooser";
import { reviewLine } from "./PhraseReview";
import { ContextHint } from "./ContextHint";
import "./phraseReview.css";
import { PhraseSave } from "./PhraseSave";
import { SayIt } from "./SayIt";
import { ScoreCard, ScoreNumber } from "./ScoreCard";
import "./wordGates.css";

const LARGE_RIDE_PROMPT = true;

const km = new Intl.NumberFormat("lt-LT", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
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

function gateLayouts(options: readonly string[], phrase: boolean, width: number, height: number, maxSize: number, minSize: number, compress = true) {
  const candidates = options.map((text) => {
    const layouts = typeset(text, width, height, phrase && text.length > 34 ? 3 : 2, maxSize);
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

function GateLabel({ mode, id, lane, text, layout, width, height, steer, card = false, reaction }: {
  mode: FaceMode; id: number; lane: number; text: string; layout: Layout;
  width: number; height: number; steer?: (lane: number) => void; card?: boolean; reaction?: "right" | "missed" | "reveal";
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
  return steer ? <button type="button" {...props} onClick={() => steer(lane)}>{content}</button> : <div {...props}>{content}</div>;
}

export function GateLabels({ mode, prompt, gateId, steer, answeredLane, choosing, roadAnswer, early = false }: {
  mode: FaceMode; prompt: Prompt; gateId: number; steer?: (lane: number) => void; answeredLane?: number; choosing?: boolean; roadAnswer?: { lane: number; correct: boolean };
  early?: boolean;
}) {
  const band = useRef<HTMLDivElement>(null);
  const [cardSize, setCardSize] = useState({ width: 0, height: 0, wide: false, portrait: false });
  const options = useMemo(() => prompt.options.map(ridePhraseText), [prompt.options]);
  const tall = !!prompt.phrase && options.some((text) => text.length > 34);
  useLayoutEffect(() => {
    if (mode !== "road" || early) return;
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
  }, [gateId, mode, tall, early]);
  const board = useMemo(() => gateLayouts(options, !!prompt.phrase, FACE_WIDTH - 5, faceHeight(mode) - 3, cardSize.portrait ? 36 : 32, 22), [options, prompt.phrase, mode, cardSize.portrait]);
  const cards = useMemo(() => mode === "road" && cardSize.width > 0 && gateLayouts(options, !!prompt.phrase, cardSize.width - 8, cardSize.height - 12, cardSize.wide ? 34 : cardSize.portrait ? 22 : 25, cardSize.wide ? 20 : 16, false),
    [options, prompt.phrase, cardSize, mode]);
  return <div className="road-gates" data-choosing={choosing || undefined} data-gate-id={gateId} lang={prompt.gap || prompt.phrase ? "en" : "lt"}>
    {mode === "road" && !early && <div ref={band} className={`gate-card-band${tall ? " three-lines" : ""}`} aria-hidden="true"><i /><i /><i /></div>}
    {options.map((text, lane) => (answeredLane === undefined || lane === answeredLane) && <GateLabel
      key={lane} mode={mode} id={gateId} lane={lane} text={text} layout={board[lane]} width={FACE_WIDTH} height={faceHeight(mode)} steer={steer}
      reaction={roadAnswer && (lane === roadAnswer.lane ? (roadAnswer.correct ? "right" : "missed")
        : lane === prompt.right ? "reveal" : undefined)} />)}
    {cards && !roadAnswer && answeredLane === undefined && options.map((text, lane) => <GateLabel key={`card-${lane}`}
      mode={mode} id={gateId} lane={lane} text={text} layout={cards[lane]} width={cardSize.width} height={cardSize.height} steer={steer} card />)}
  </div>;
}

function PreviewChoice({ mode, id, lane, text, steer }: {
  mode: FaceMode; id: number; lane: number; text: string; steer(lane: number): void;
}) {
  const ref = useCallback((node: HTMLButtonElement | null) => boardFaces[mode].register(id, lane, node, "card"), [mode, id, lane]);
  const paint = (mode === "road" ? LANE_PAINT : SEA_LANE_PAINT)[lane];
  return <button ref={ref} type="button" disabled data-pad-answer={lane} data-lane={lane}
    className={mode === "road" ? "road-gate-card" : undefined} onClick={() => steer(lane)}
    style={{ borderColor: paint, "--gate-paint": paint } as CSSProperties}>{text}</button>;
}

export function GatePreviewChoices({ mode, id, prompt, steer, choosing, cuePending }: {
  mode: FaceMode; id: number; prompt: Prompt; steer(lane: number): void; choosing?: boolean; cuePending?: boolean;
}) {
  const row = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = row.current;
    const header = node?.parentElement;
    if (!node || !header) return;
    const cue = mode === "sea" && !cuePending ? header.querySelector(".road-cue") : null;
    const measure = () => {
      for (const [lane, card] of Array.from(node.children).entries()) {
        const { left, top, width, height } = card.getBoundingClientRect();
        boardFaces[mode].setFontSize(id, lane, "card", Number.parseFloat(getComputedStyle(card).fontSize));
        boardFaces[mode].setCardRect(id, lane, { left, top, width, height });
      }
      boardFaces[mode].presentPreviewLayout(id, header.getBoundingClientRect().bottom, cue?.getBoundingClientRect());
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    observer.observe(header);
    if (cue) observer.observe(cue);
    window.addEventListener("resize", measure);
    return () => { observer.disconnect(); window.removeEventListener("resize", measure); };
  }, [id, mode, prompt, cuePending]);
  return <div ref={row} className={`ride-preview-choices ${mode === "road" ? "road-preview-cards" : "sea-opening-choices"}`}
    data-gate-id={id} data-choosing={choosing || undefined}
    lang={prompt.phrase || prompt.gap ? targetLang : "lt"}>
    {prompt.options.map((text, lane) => <PreviewChoice key={lane} {...{ mode, id, lane, steer }} text={ridePhraseText(text)} />)}
  </div>;
}

const ways = [
  { id: "words", title: "Žodžiai", line: "Išgirsk angliškai, pasirink reikšmę" },
  { id: "phrases", title: "Frazės", line: "Išgirsk lietuviškai, pasirink angliškai" },
] as const;

export function WordGateStart({ way, start, done, town }: {
  way: PlayWay; start(way: PlayWay): void; done(): void; town: string;
}) {
  return <div className="word-gate-start">
    <section data-pad-scope="word-setup" role="dialog" aria-labelledby="word-gate-start-title">
      <h2 id="word-gate-start-title">Kaip žaisime?</h2>
      <div className="word-gate-ways">
        {ways.map(({ id, title, line }) => <button key={id} type="button" data-way={id}
          data-pad-default={id === way || undefined} aria-current={id === way || undefined} autoFocus={id === way} onClick={() => start(id)}>
          <strong>{title}</strong><small>{line}</small>
        </button>)}
      </div>
      <button className="btn soft" data-pad-back onClick={done}>{town}</button>
    </section>
  </div>;
}

function GateFeedbackLine({ mode, feedback, words, cue, phrases }: {
  mode: FaceMode; feedback?: GateFeedback; words: CueWords; cue?: CueClock; phrases: boolean;
}) {
  const entry = feedback && gateWordEntry(feedback.word, words.title);
  const timed = feedback && (feedback.correct || (phrases && feedback.correcting));
  const sentence = entry?.sentence;
  const notes = [...new Set(sentence?.units.flatMap(({ flag }) => flag ? [flag] : []) ?? [])];
  const natural = sentence?.units.length && hasNaturalTip(sentence) ? sentence.nat : "";
  return <div className={`road-feedback ${feedback?.correct ? "correct" : "wrong"}`} hidden={!feedback} data-timed={timed || undefined} aria-live="polite">
    <div className="phrase-save-row">
      <div className="road-karaoke-panel">
        {feedback && <FeedbackBadge correct={feedback.correct}>{feedback.correct ? words.right : words.wrong}</FeedbackBadge>}
        <div className="road-karaoke-row">
          <div ref={karaoke[mode].attach} id={`${mode}-karaoke`} lang={targetLang} className="road-karaoke" hidden />
          {timed && (natural || notes.length > 0) && <NatTip text={natural} notes={notes} />}
        </div>
        {!timed && entry && <GateInk text={entry.sentence.en} cue={cue} answered={!phrases} />}
        {entry && <>{(!timed || !entry.sentence.units.length) && <small className="gate-meaning" lang="lt">{ridePhraseText(entry.sentence.nat)}</small>}
          <ContextHint en={entry.sentence.en} lt={entry.sentence.nat} /></>}
        {feedback?.comparison && <div className="road-miss-comparison" lang={feedback.comparison.lang}>
          <b aria-hidden="true">×</b> {ridePhraseText(feedback.comparison.chosen)} · <b aria-hidden="true">✓</b> {ridePhraseText(feedback.comparison.expected)}
        </div>}
      </div>
      {entry && <PhraseSave {...entry} iconOnly />}
    </div>
  </div>;
}

export function WordGateHeader({ game, cue, phrases, sayIt, words, prompt, feedback, remaining, streak, points, showHint, home, replay, extraButton, extraMeter, questionSlot, progressLine, timerMark, openingChoices, previewChoices, cuePending }: {
  game: FaceMode; cue?: CueClock; phrases: boolean; sayIt?: SayItCue;
  words: CueWords & Partial<Pick<ScoreWords, "points">>; prompt?: Prompt; feedback?: GateFeedback;
  points?: number;
  remaining: number; streak: number; showHint: boolean; home(): void; replay(): void;
  openingChoices?: (lane: number) => void;
  previewChoices?: ReactNode; cuePending?: boolean;
  extraButton?: ReactNode; extraMeter?: ReactNode; questionSlot?: ReactNode; progressLine?: ReactNode; timerMark?: ReactNode;
}) {
  const writtenWord = prompt && !prompt.phrase && !prompt.gap ? prompt.word.en : undefined;
  const options = useMemo(() => prompt?.phrase ? gatePhraseOptions(prompt, words.title) : [], [prompt, words.title]);
  const reserveTitle = EARLY_GATE_PHRASES && game === "sea";
  const [compactHint, setCompactHint] = useState(false);
  useLayoutEffect(() => {
    const media = window.matchMedia("(orientation: portrait) and (max-width: 375px) and (max-height: 667px)");
    const update = () => setCompactHint(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return <header className="road-header" data-pad-aux data-early-gates={EARLY_GATE_PHRASES || undefined}>
      <div className="road-dash">
        <button className="road-icon" data-pad-back aria-label={words.town} title={words.town} aria-keyshortcuts="Escape" onClick={home}><Icon name="close" size={21} /></button>
        <h1>{words.title}</h1>
        <div className="road-meters" data-points={points !== undefined || undefined}>
          <span>{words.time} <b className={game === "road" ? "road-timer-value" : undefined}>
            {clockText(remaining)}{game === "road" && <span className="road-timer-mark">{timerMark}</span>}
          </b></span>
          <span>{words.streak} <b key={streak}
            data-road-pop={streak === 3 || streak === 5 || streak === 8 || undefined}>{streak}</b></span>
          {points !== undefined && <span>{words.points} <b className="road-points-value" key={points}
            data-road-pop={points > 0 || undefined}>{points}</b></span>}
          {extraMeter}
        </div>
        {extraButton}
        {EARLY_GATE_PHRASES ? (phrases && <div data-preview-deck inert={cuePending || !options.length}>
          <PhraseChooser formatText={ridePhraseText} key={prompt?.phrase?.id} entries={options} />
        </div>) : (!questionSlot && !feedback && sayIt && !!options.length &&
          <PhraseChooser formatText={ridePhraseText} key={prompt?.phrase?.id} entries={options} />)}
        {EARLY_GATE_PHRASES && progressLine}
      </div>
      {reserveTitle && <div className="ride-preview-title">{questionSlot}</div>}
      {previewChoices}
      <GateFeedbackLine mode={game} feedback={feedback} words={words} cue={cue} phrases={phrases} />
      {(reserveTitle ? undefined : questionSlot) ?? ((!feedback || previewChoices) && prompt &&
        <div className={`road-cue${prompt.phrase ? " phrase-cue" : ""}`} data-cue-pending={cuePending || undefined} inert={cuePending}>
        <div className="road-question">
          <div className="gate-question-copy" aria-live="polite">
            {writtenWord ? <strong lang={targetLang} data-large-prompt={LARGE_RIDE_PROMPT || undefined} data-gate-translation>{ridePhraseText(writtenWord)}</strong>
              : <strong data-large-prompt={LARGE_RIDE_PROMPT && !!prompt.phrase || undefined}>{prompt.phrase ? ridePhraseText(prompt.phrase.p) : (prompt.gap ? words.gap : words.hear)}</strong>}
          </div>
          {!prompt.gap && <button className="road-icon road-replay" aria-label={words.replay} title={words.replay} onClick={replay}><Icon name="speaker" size={21} /></button>}
          <SayIt game={game} cue={sayIt} messages={compactHint ? GATE_SAY_IT_MESSAGES : undefined} />
        </div>
        {prompt.gap && <GateInk text={prompt.gap.sentence.en} gap={prompt.gap.sentence} cue={cue} />}
        {openingChoices && <div className="sea-opening-choices" lang={prompt.phrase ? targetLang : "lt"}>
          {prompt.options.map((option, lane) => <button key={lane} type="button" data-pad-answer={lane}
            onClick={() => openingChoices(lane)} style={{ borderColor: SEA_LANE_PAINT[lane] }}>{ridePhraseText(option)}</button>)}
        </div>}
        {showHint && <p className="road-hint">{words.hint}</p>}
      </div>)}
      {!EARLY_GATE_PHRASES && progressLine}
    </header>
}

const sameWord = (a: GateWord, b: GateWord) => a.en === b.en && a.situation === b.situation;
const Comeback = () => <small className="road-comeback">Šįkart pataikei!</small>;

function PracticeItems({ items, entries, recovered, label, title, missed, guide }: {
  items: GateWord[]; recovered: GateWord[]; label: string; title: string; missed?: boolean;
  entries?: readonly ResolvedPhrase[];
  guide?: { from: string; label: string; run(): void };
}) {
  const [index, setIndex] = useState(0);
  const item = items[index];
  if (!item) return null;
  const entry = entries?.[index] ?? gateWordEntry(item, title);
  const sit = guide && SITUATION_BY_ID[item.situation];
  const full = entry.sentence.en !== item.en;
  const line = reviewLine(entry);
  const pair = <div className="road-pair">
    {items.length === 1 ? <><strong lang="en">{ridePhraseText(item.en)}</strong> · {ridePhraseText(item.lt)}</> :
      <select data-pad-adjust aria-label={missed ? undefined : label} aria-labelledby={missed ? "road-missed-title" : undefined}
        value={index} onChange={(e) => setIndex(Number(e.target.value))}
        onKeyDown={(e) => { if (e.key !== "Escape" && e.key !== "Tab") e.stopPropagation(); }}
        onKeyUp={(e) => { if (e.key === " ") e.stopPropagation(); }}>
        {items.map(({ en, lt, situation }, i) => <option key={`${situation}|${en}`} value={i}>{ridePhraseText(en)} · {ridePhraseText(lt)}</option>)}
      </select>}
  </div>;
  return <section className={missed ? "road-missed" : "road-missed road-practice"}>
    {missed && <h3 id="road-missed-title">{label}</h3>}
    <article>
      {/* The word chooser keeps one place in the tree whichever item is picked (a word met in a longer line shows
          that line under it): moving it between rows remounted the focused <select> and the controller lost it. */}
      <div className="phrase-review-row">
        <div className="road-pair-cell">
          {pair}
          <ContextHint en={item.en} lt={item.lt} />
          {full && line && <div className="phrase-review-line"><div lang="en">{ridePhraseText(line.target)}</div><small lang="lt">{ridePhraseText(line.helper)}</small>
            <ContextHint en={line.target} lt={line.helper} /></div>}
        </div>
        {line?.save}
      </div>
      {recovered.some((other) => sameWord(item, other)) && <Comeback />}
      {guide && sit && <><small>{guide.from}</small><EndDestination sit={sit} label={guide.label} close={guide.run} /></>}
    </article>
  </section>;
}

export function WordGateResult({ result, words, actions, children }: {
  result: RoadResult; words: ScoreWords & { title: string };
  actions: { again(): void; done(): void; guide(): void }; children?: ReactNode;
}) {
  const practiced = result.phrases ?? result.recovered.filter((item) => !result.missed.some((other) => sameWord(item, other)));
  return <div className="road-result">
    <ScoreCard title={words.finish} ratio={result.right / result.total} said={result.said}
      score={<><small>{words.points}</small> <ScoreNumber value={result.points} /></>}
      rows={[
        { label: words.correct, value: `${result.right}/${result.total}` },
        { label: words.bestStreak, value: result.streak },
        ...(result.speedBonus ? [{ label: "Greičio premija", value: `+${result.speedBonus}` }] : []),
        { label: words.distance, value: `${km.format(result.distance / 1000)} km` },
      ]}
      phrases={{ label: words.cards, count: result.cards }}
      review={result.review} formatReviewText={ridePhraseText}
      again={{ label: words.again, run: actions.again }}
      done={{ label: words.town, run: actions.done }}>
        {result.record && <b className="road-record">{words.record}</b>}
        {children}
        {!!practiced.length && <PracticeItems items={practiced} recovered={result.recovered} title={words.title}
          entries={result.practicedReview} label={result.phrases ? words.cards : words.missed} />}
        {!!result.missed.length && <PracticeItems missed items={result.missed} recovered={result.recovered} title={words.title}
          entries={result.missedReview} label={words.missed} guide={{ from: words.from, label: words.guide, run: actions.guide }} />}
    </ScoreCard>
  </div>;
}

