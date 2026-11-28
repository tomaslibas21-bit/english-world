import { GameExit } from "./kit/GameExit";
import { Fragment, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent } from "react";
import { KARAOKE_SIGN, KARAOKE_UI as words } from "../content/karaokeCopy";
import { LOCATIONS } from "../content/locations";
import { game } from "../game/gameRef";
import { lineGap, type EchoCall, type KaraokeCues, type WordGap } from "../game/karaoke/practice";
import type { KaraokeSession, KaraokeState } from "../radio/karaokeSession";
import { karaokeReading, karaokeWordAt, karaokeWordTiming, type Timeline } from "../radio/lyrics";
import type { SongLine } from "../radio/songs";
import { EDITION } from "../edition";
import { Confetti } from "./Confetti";
import { PORTRAIT_PHONE, SIDEWAYS_PHONE } from "../game/kit/miniGameFeel";
import { useStore } from "../state/store";

export type KaraokeAction = (name: string, value?: string | boolean) => void;
const action: KaraokeAction = (name, value) => game?.modeAction("karaoke", name, value);

export function karaokeStatus(take: KaraokeState) {
  if (take.status === "loading") return words.preparing;
  if (take.status === "error") return take.issue === "timing" ? words.timingError : words.audioError;
  if (take.held) return words.held;
  return "";
}

export function karaokeDialogKeys(event: KeyboardEvent<HTMLElement>, act: KaraokeAction) {
  event.stopPropagation();
  if (event.key === "Escape") { event.preventDefault(); act("back"); }
  if (event.key !== "Tab") return;
  const controls = [...event.currentTarget.querySelectorAll<HTMLElement>("button:not(:disabled), select:not(:disabled), input:not(:disabled)")];
  const first = controls[0], last = controls.at(-1);
  // Reveal focuses the readable sentence. Its following meaning control remains next in native Tab order.
  if (!controls.includes(document.activeElement as HTMLElement) && document.activeElement !== event.currentTarget
    && event.currentTarget.contains(document.activeElement)) return;
  if (!controls.includes(document.activeElement as HTMLElement)) { event.preventDefault(); (event.shiftKey ? last : first)?.focus(); }
  else if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
}

interface LyricFrame { current: number; next: number; word: number; atEnd: boolean; clap: KaraokeCues["clap"]; clapLead: number; clapActive: boolean; dots: number; lit: number }
const emptyFrame: LyricFrame = { current: -1, next: -1, word: -1, atEnd: false, clap: "rest", clapLead: 0, clapActive: false, dots: 0, lit: 0 };
function lyricFrame(session: KaraokeSession, timeline: Timeline | null, turn?: EchoCall | null): LyricFrame {
  if (!timeline) return emptyFrame;
  const time = session.position();
  const cues = session.cues();
  const current = turn?.rows[0] ?? (session.curtainRow >= 0 ? session.curtainRow : cues?.phrase?.row);
  const reading = current === undefined ? karaokeReading(timeline, time) : {
    current, next: turn || session.curtainRow >= 0 || current + 1 >= timeline.lines.length ? -1 : current + 1,
  };
  const word = reading.current >= 0 && !turn ? karaokeWordAt(timeline.lines[reading.current], time) : -1;
  return { ...reading, word, atEnd: reading.current >= 0 && time >= timeline.lines[reading.current].e,
    clap: cues?.clap ?? "rest", clapLead: Math.round((cues?.clapLead ?? 0) * 16) / 16, clapActive: !!cues,
    dots: cues?.dots ?? 0, lit: cues?.lit ?? 0 };
}

function useLyricFrame(session: KaraokeSession, timeline: Timeline | null, turn: EchoCall | null | undefined, playing: boolean) {
  // A seek/pause is a store update, not another playing frame. Read its settled clock in that render too.
  const frame = lyricFrame(session, timeline, turn);
  const [, setFrame] = useState<LyricFrame>(frame);
  useEffect(() => {
    if (!timeline || !playing) return;
    let request = 0;
    const read = () => {
      const next = lyricFrame(session, timeline, turn);
      setFrame((previous) => previous.current === next.current && previous.next === next.next && previous.word === next.word && previous.atEnd === next.atEnd
        && previous.clap === next.clap && previous.clapLead === next.clapLead && previous.clapActive === next.clapActive
        && previous.dots === next.dots && previous.lit === next.lit
        ? previous : next);
      request = requestAnimationFrame(read);
    };
    read();
    return () => cancelAnimationFrame(request);
  }, [session, timeline, turn, playing]);
  return frame;
}

const compact = () => typeof window !== "undefined" && [PORTRAIT_PHONE, SIDEWAYS_PHONE].some((query) => window.matchMedia(query).matches);
function watchCompact(notify: () => void) {
  const queries = [PORTRAIT_PHONE, SIDEWAYS_PHONE].map((query) => window.matchMedia(query));
  for (const query of queries) query.addEventListener("change", notify);
  return () => { for (const query of queries) query.removeEventListener("change", notify); };
}

function KaraokeCountIn({ dots, lit }: Pick<LyricFrame, "dots" | "lit">) {
  return <div className="karaoke-count-in" data-lit={lit} aria-hidden>
    {Array.from({ length: dots }, (_, index) => <i key={index} data-on={index < lit} />)}
  </div>;
}

function takeIsRunning(take: KaraokeState) {
  return take.status === "playing" || (!!take.practice?.turn && !take.turnPaused) || (!!take.curtain && !take.curtainPaused);
}

/** Word spans are decorative. A stable sentence remains available in reading order. */
export function KaraokeLyricLine({ line, word, meaning, gap, heard = [] }: { line: SongLine; word: number; meaning: boolean; gap?: { gap: WordGap; hidden: boolean }; heard?: readonly number[] }) {
  const lang = line.part === "translation" ? EDITION.helper : EDITION.target;
  const timed = karaokeWordTiming(line);
  const spans = timed && line.u.every((unit) => Number.isInteger(unit[2]) && unit[2] > 0)
    && line.u.reduce((sum, unit) => sum + unit[2], 0) === line.wt.length;
  let offset = 0;
  return <div className="karaoke-current-line" data-line={line.i} data-word={word}>
    <p className="karaoke-accessible" lang={lang}><LyricText line={line} gap={gap?.hidden ? gap.gap : undefined} /></p>
    <div className="karaoke-units" aria-hidden>
      {spans ? line.u.map((unit, index) => {
        const from = offset;
        offset += unit[2];
        return <Fragment key={index}>{index > 0 && " "}<span className="karaoke-unit">
          <span className="karaoke-unit-words" lang={lang}>{line.wt.slice(from, offset).map((text, w) =>
            <span className={"karaoke-word" + (from + w === word ? " now" : "") + (heard.includes(from + w) ? " heard" : "")} key={from + w}>{w > 0 && " "}{gap?.gap.word === from + w
              ? <>{gap.gap.prefix}<span className={"karaoke-word-slot" + (gap.hidden ? " karaoke-blank" : " karaoke-revealed")}
                style={{ width: `${Math.max(2, Array.from(gap.gap.answer).length)}ch` }}>{gap.hidden ? "\u00a0" : gap.gap.answer}</span>{gap.gap.suffix}</> : text}</span>)}</span>
          {meaning && !gap?.hidden && line.part !== "translation" && <small lang={EDITION.helper}>{unit[1]}</small>}
        </span></Fragment>;
      }) : <span lang={lang}><LyricText line={line} gap={gap?.hidden ? gap.gap : undefined} /></span>}
    </div>
    {meaning && !gap?.hidden && line.part !== "translation" && <>
      <dl className={spans ? "karaoke-accessible" : "karaoke-gloss-fallback"}>
        {line.u.map((unit, index) => <div key={index}><dt lang={lang}>{unit[0]}</dt><dd lang={EDITION.helper}>{unit[1]}</dd></div>)}
      </dl>
      {line.lt && <p className="karaoke-natural" lang={EDITION.helper}>{line.lt}</p>}
    </>}
  </div>;
}

function LyricText({ line, gap }: { line: SongLine; gap?: WordGap }) {
  if (!gap) return line.src;
  return <>{line.wt.slice(0, gap.word).join(" ")}{gap.word > 0 && " "}{gap.prefix}<span lang={EDITION.helper}>{words.missing}</span>{gap.suffix}
    {gap.word < line.wt.length - 1 && " "}{line.wt.slice(gap.word + 1).join(" ")}</>;
}

/** Kept separate so no unmasked source or helper sentence can sneak into a challenge preview. */
export function KaraokeNextLine({ take, row, seconds }: { take: KaraokeState; row: number; seconds: number }) {
  const line = take.timeline?.lines[row];
  if (!line) return null;
  const target = take.timeline?.lines[row + 1];
  if (line.part === "translation" && target && lineGap(target, row + 1, take.practice, seconds)?.hidden) return null;
  const gap = lineGap(line, row, take.practice, seconds);
  if (gap?.hidden) return null;
  return <p className="karaoke-next" aria-label={words.next} lang={line.part === "translation" ? EDITION.helper : EDITION.target}>{line.src}</p>;
}

export function KaraokeSpeed({ take, act }: { take: KaraokeState; act: KaraokeAction }) {
  const label = (rate: number) => `${new Intl.NumberFormat(EDITION.helper, { maximumFractionDigits: 1 }).format(rate)}×`;
  return <div className="karaoke-rate">
    <label className="karaoke-speed">{words.speed}<select data-pad-adjust aria-label={words.speed} value={take.rate ?? 1}
      disabled={!take.canSlow || take.status === "loading"} aria-describedby={!take.canSlow ? "karaoke-normal-only" : undefined}
      onChange={(event) => act("rate", event.target.value)}>
      <option value="1">{label(1)}</option>{take.canSlow && <option value="0.8">{label(0.8)}</option>}
    </select></label>
    {!take.canSlow && <small id="karaoke-normal-only">{words.normalOnly}</small>}
  </div>;
}

export function KaraokeMic({ take, act }: { take: KaraokeState; act: KaraokeAction }) {
  const mic = take.microphone;
  if (!take.practice?.turn || !mic) return null;
  const busy = ["starting", "listening", "stopping", "waiting"].includes(mic.phase);
  if (!mic.available && !busy && !mic.matches.length && mic.phase !== "unavailable") return null;
  return <div className="karaoke-microphone">
    {mic.available && !mic.used && <>
      <button type="button" disabled={take.held} aria-describedby="karaoke-mic-privacy" onFocus={() => act("microphone-focus", true)}
        onBlur={() => act("microphone-focus", false)} onClick={() => act("microphone")}>{words.microphone}</button>
      <p id="karaoke-mic-privacy">{words.privacy}</p>
    </>}
    {busy && <p role="status">{mic.phase === "starting" || mic.phase === "listening" ? words.listening : words.held}</p>}
    {(mic.phase === "starting" || mic.phase === "listening") && <button type="button" data-pad-back onClick={() => act("microphone-stop")}>{words.stopMicrophone}</button>}
    {mic.matches.length > 0 && <p className="karaoke-heard" role="status">{words.heard}</p>}
    {mic.phase === "unavailable" && <p role="status">{words.microphoneOff}</p>}
  </div>;
}

export function karaokeCountdown(seconds: number) {
  return words.seconds(new Intl.NumberFormat(EDITION.helper).format(Math.ceil(seconds)));
}

export function KaraokeMore({ take, act, close }: { take: KaraokeState; act: KaraokeAction; close(): void }) {
  const panel = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { panel.current?.querySelector<HTMLElement>("[data-pad-default]")?.focus({ preventScroll: true }); }, []);
  const running = !!take.practice?.turn && !take.turnPaused;
  return <div ref={panel} id="karaoke-more" className="karaoke-more" role="group" aria-label={words.more}
    data-pad-scope="karaoke-more" onKeyDown={(event) => karaokeDialogKeys(event, close)}>
    <button type="button" data-pad-default onClick={() => act("another")}>{words.another}</button>
    {take.practice?.turn && <button type="button" disabled={take.held} onClick={() => { act(running ? "pause" : "resume"); close(); }}>{running ? words.pause : words.resume}</button>}
    {!take.canSlow && <p>{words.normalOnly}</p>}
    <button type="button" data-pad-back onClick={close}>{words.back}</button>
  </div>;
}

/** The controls keep their positions as practice turns and repairs change the primary action. */
export function KaraokeTransport({ take, hasLine, act, clap = "rest", clapLead = 0, clapActive = take.status === "playing",
  pickup = 0, focusPrimary, showTouch, handoff }: {
  take: KaraokeState; hasLine: boolean; act: KaraokeAction; clap?: KaraokeCues["clap"]; clapLead?: number; clapActive?: boolean;
  pickup?: number; focusPrimary?: boolean; showTouch?: boolean; handoff?: boolean;
}) {
  const [more, setMore] = useState(false);
  const [clapPressed, setClapPressed] = useState(false);
  const clapRelease = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(clapRelease.current), []);
  const toggle = useRef<HTMLButtonElement>(null), root = useRef<HTMLDivElement>(null);
  const turn = take.practice?.turn;
  const running = takeIsRunning(take);
  const primary = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => { if (focusPrimary) primary.current?.focus({ preventScroll: true }); }, [focusPrimary]);
  const blocked = take.status === "loading" || take.held;
  const close = () => { setMore(false); toggle.current?.focus({ preventScroll: true }); };
  useEffect(() => {
    if (!more) return;
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setMore(false); };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [more]);
  return <div ref={root} className="karaoke-transport" data-handoff={handoff || undefined}>
    <div className="karaoke-transport-grid">
      <button type="button" className="karaoke-transport-replay" disabled={!hasLine || take.status === "loading" || take.held} onClick={() => act("replay")}>{words.replay}</button>
      <button type="button" className="karaoke-clap" data-clap={clap} aria-label={words.clap} title={words.clap}
        aria-disabled={!clapActive} data-pressed={clapActive && clapPressed || undefined}
        style={{ "--kk-clap-fill": `${clapLead}turn` } as CSSProperties}
        onClick={() => {
          if (!clapActive) return;
          setClapPressed(true);
          clearTimeout(clapRelease.current);
          clapRelease.current = setTimeout(() => setClapPressed(false), 180);
          act("clap");
        }}>
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M4 13l3.7 4.5a5.6 5.6 0 0 0 8.6.6l2-2.3a1.25 1.25 0 0 0-1.9-1.6l-1 1-4-6.6a1.1 1.1 0 0 0-1.9 1.1l2.2 4.1-3-4.2a1.1 1.1 0 0 0-1.8 1.3l2.7 4.1-3.5-3.4A1.2 1.2 0 0 0 4 13Z M14 4.2l.8 2.2M18 4.4l-.9 2.1M21 7l-2.1 1.1" />
        </svg>
        {pickup > 0 && <i key={pickup} className="karaoke-pickup" data-accent={pickup} aria-hidden />}
        {!showTouch && <kbd aria-hidden>␣</kbd>}
      </button>
      <button ref={primary} type="button" className="karaoke-primary karaoke-transport-primary" data-pad-default aria-disabled={blocked} aria-live="polite"
        onClick={() => { if (!blocked) act(take.status === "error" ? "retry" : turn ? "continue" : running ? "pause" : "resume"); }}>
        {take.status === "loading" ? words.preparing : take.status === "error" ? words.retry : turn ? words.continue : running ? words.pause : words.resume}
      </button>
      <KaraokeSpeed take={take} act={act} />
      <button ref={toggle} type="button" className="karaoke-transport-more" aria-expanded={more} aria-controls="karaoke-more"
        onClick={() => setMore(!more)}>{words.more}</button>
    </div>
    {more && <KaraokeMore take={take} act={act} close={close} />}
  </div>;
}

const motionQuery = "(prefers-reduced-motion: reduce)";
const reduced = () => typeof window !== "undefined" && window.matchMedia(motionQuery).matches;
function watchMotion(notify: () => void) {
  const query = window.matchMedia(motionQuery);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

function KaraokeFinish({ take, act }: { take: KaraokeState; act: KaraokeAction }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const still = useSyncExternalStore(watchMotion, reduced, () => false);
  const [celebrate, setCelebrate] = useState(() => !reduced());
  useEffect(() => { if (still) setCelebrate(false); }, [still]);
  useLayoutEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
  const numbers = new Intl.NumberFormat(EDITION.helper);
  const tally = words.tally(numbers.format(take.practice?.completed ?? 0), numbers.format(take.practice?.total ?? 0));
  return <div className="karaoke-finish">
    <h2 ref={heading} tabIndex={-1}>{words.applause}</h2>
    <p lang={EDITION.target}>{take.song?.t}</p>
    <p className="karaoke-tally">{tally}</p>
    <div className="karaoke-stage-actions">
      <button type="button" className="karaoke-primary" data-pad-default onClick={() => act("another")}>{words.another}</button>
    </div>
    {celebrate && !still && !take.held && <Confetti from={heading} />}
  </div>;
}

export function KaraokeStage({ session, take, sectionTally }: { session: KaraokeSession; take: KaraokeState; sectionTally?: number | null }) {
  const surface = useRef<HTMLElement>(null);
  const header = useRef<HTMLElement>(null);
  const footer = useRef<HTMLDivElement>(null);
  const reader = useRef<HTMLElement>(null);
  const meaningButton = useRef<HTMLButtonElement>(null);
  const reading = useRef<HTMLDivElement>(null), revealFocus = useRef(false);
  const small = useSyncExternalStore(watchCompact, compact, () => false);
  const showTouch = useStore((s) => s.hud.showTouch);
  const turn = take.practice?.turn;
  const frame = useLyricFrame(session, take.timeline, turn, take.status === "playing");
  const indices = turn ? turn.rows : frame.current < 0 ? [] : [frame.current];
  const token = indices.join(",");
  const [meaningFor, setMeaningFor] = useState<string | null>(null);
  useEffect(() => { setMeaningFor(null); }, [token]);
  const lines = indices.flatMap((index) => take.timeline?.lines[index] ? [take.timeline.lines[index]] : []);
  const showReader = lines.length > 0 || frame.dots === 3;
  const seconds = session.position();
  const gaps = lines.map((line, index) => lineGap(line, indices[index], take.practice, seconds));
  const hidden = gaps.some((gap) => gap?.hidden);
  const micBusy = !!take.microphone && ["starting", "listening", "stopping", "waiting"].includes(take.microphone.phase);
  const meaning = !micBusy && !hidden && token !== "" && meaningFor === token && take.status !== "ended";
  const canReadMeaning = !micBusy && !hidden && lines.some((line) => line.part !== "translation" && (line.lt || line.u.some((unit) => unit[1])));
  useLayoutEffect(() => {
    if (revealFocus.current && !hidden) { revealFocus.current = false; reading.current?.focus({ preventScroll: true }); }
  }, [hidden]);
  useLayoutEffect(() => {
    const root = surface.current;
    if (!root) return;
    const measure = () => {
      if (header.current) root.style.setProperty("--kk-header-bottom", `${header.current.getBoundingClientRect().bottom + 12}px`);
      if (footer.current) root.style.setProperty("--kk-controls-bottom", `${footer.current.getBoundingClientRect().height + 24}px`);
      if (reader.current) {
        const card = reader.current.getBoundingClientRect(), stage = root.getBoundingClientRect();
        root.style.setProperty("--kk-reader-top", `${card.top - stage.top}px`);
        root.style.setProperty("--kk-reader-right", `${stage.right - card.right}px`);
      }
    };
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    if (header.current) observer.observe(header.current);
    if (footer.current) observer.observe(footer.current);
    if (reader.current) observer.observe(reader.current);
    measure();
    return () => observer.disconnect();
  }, [take.status === "ended", showReader, sectionTally]);
  useEffect(() => {
    void session.setReading(meaning);
    return () => { void session.setReading(false); };
  }, [session, meaning]);
  const toggleMeaning = () => {
    void session.setReading(!meaning);
    setMeaningFor(meaning ? null : token);
    if (meaning) meaningButton.current?.focus({ preventScroll: true });
  };
  const running = takeIsRunning(take);
  const numbers = new Intl.NumberFormat(EDITION.helper);
  const keys = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape" && meaning) { event.preventDefault(); event.stopPropagation(); toggleMeaning(); return; }
    if (event.key === " " && take.status !== "ended" && !(event.target as HTMLElement).closest("button, select, input")) {
      event.preventDefault(); action(running ? "pause" : "resume");
    }
    karaokeDialogKeys(event, (name) => action(take.status === "ended" ? "another" : name));
  };
  return <section ref={surface} className="karaoke-performance" role="dialog" aria-modal="true" aria-labelledby="karaoke-song-title"
    data-pad-scope="karaoke-stage" data-booth-town={EDITION.id} onKeyDown={keys} tabIndex={-1} lang={EDITION.helper} data-echo={!!turn}>
    <header ref={header} className="karaoke-stage-head">
      <div><span lang={EDITION.target}>{EDITION.id === "es" ? LOCATIONS["sunny-cup"].name : KARAOKE_SIGN}</span><h1 id="karaoke-song-title" lang={EDITION.target}>{take.song?.t}</h1></div>
    </header>
    {take.status === "ended" ? <KaraokeFinish take={take} act={action} /> : <>
      {showReader && <section ref={reader} className={"karaoke-reader" + (meaning && small ? " karaoke-meaning-sheet" : "") + (!lines.length ? " karaoke-gap-card" : "")} aria-label={words.lyrics}>
        {frame.dots === 3 && !meaning && !micBusy && <KaraokeCountIn dots={frame.dots} lit={frame.lit} />}
        {turn && <div className="karaoke-turn"><span role="status">{words.yourTurn}</span><span aria-hidden>{karaokeCountdown(take.practice!.remaining)}</span></div>}
        {lines.length > 0 && <div className="karaoke-reader-body">
          <div ref={reading} className="karaoke-reading" tabIndex={-1} onClick={() => { if (canReadMeaning) toggleMeaning(); }}>
            {lines.map((line, index) => <KaraokeLyricLine key={`${line.i}-${index}`} line={line} word={turn || index > 0 ? -1 : frame.word} meaning={meaning} gap={gaps[index]}
              heard={take.microphone?.matches.filter((match) => match.row === indices[index]).map((match) => match.word)} />)}
          </div>
          <KaraokeMic take={take} act={action} />
          {hidden && <button type="button" className="karaoke-reveal karaoke-primary" onClick={() => { revealFocus.current = true; action("reveal"); }}>{words.reveal}</button>}
          {frame.next >= 0 && !turn && !meaning && !hidden && <KaraokeNextLine take={take} row={frame.next} seconds={seconds} />}
        </div>}
        {canReadMeaning && <button ref={meaningButton} type="button" className="karaoke-meaning-toggle" aria-expanded={meaning}
          data-pad-back={meaning || undefined} onClick={toggleMeaning}>{meaning ? words.hideMeaning : words.showMeaning}</button>}
      </section>}
      {showReader && sectionTally != null && <p className="karaoke-section-tally">
        {words.tally(numbers.format(sectionTally), numbers.format(take.practice?.total ?? 0))}
      </p>}
      <div ref={footer} className="karaoke-stage-bottom" data-handoff={!take.started || undefined}>
        <p className="karaoke-status" role="status">{take.status === "loading" ? "" : karaokeStatus(take)}</p>
        <KaraokeTransport take={take} hasLine={lines.length > 0} act={action} clap={frame.clap} clapLead={frame.clapLead}
          clapActive={frame.clapActive && !meaning} pickup={frame.dots === 2 && !meaning && !micBusy ? frame.lit : 0}
          handoff={!take.started} focusPrimary showTouch={showTouch} />
      </div>
    </>}
    <GameExit corner label={words.exit} onClick={() => action("leave")} />
  </section>;
}
