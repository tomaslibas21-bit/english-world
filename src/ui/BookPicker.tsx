import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { BOOK_STATION, RADIO_SKIN } from "../content/radio";
import { bookLocale, bookPercent, bookWord as w, chapterCount, chapterLabel } from "./bookCopy";
import { microphoneHandoffState } from "../convo/audioFocus";
import { audio } from "../game/audio";
import { radio } from "../radio";
import type { BookChannel, BookSource } from "../radio/bookChannel";
import type { BookChapter } from "../radio/books";
import { TALK_LANGUAGES } from "../radio/talkProgress";
import { useStore } from "../state/store";
import { useBookState } from "./bookHooks";
import { Icon } from "./icons";
import { HL, TL } from "./i18n";
import { chapterPlace, continueEntry, loadShelf, pickerFocus, type ShelfEntry } from "./bookShelf";
import { Cover } from "./library/Jacket";
import "./books.css";

const ribbon = (fraction: number) => ({ "--place": `${fraction * 100}%` } as CSSProperties);
function chooseSound() {
  if (!radio.store.getState().held && !microphoneHandoffState().captures && useStore.getState().settings.volume > 0) audio.sfx("soft", 0.3);
}

export { Jacket } from "./library/Jacket";

function Hero({ entry, channel }: { entry: ShelfEntry; channel: BookChannel }) {
  const languages = TALK_LANGUAGES[channel.source.profile];
  return <>
    <div className="hero-jacket"><Cover entry={entry} source={channel.source} size={320} /></div>
    <div className="hero-type">
      <p className="label">{[entry.level, entry.kind === "books" && chapterCount(entry.chapters.length)].filter(Boolean).join(" · ")}</p>
      <h2 lang={languages.target}>{entry.title}</h2>
      <p className="translation" lang={languages.helper}>{entry.helperTitle}</p>
      {entry.author && <p className="author">{entry.author}</p>}
    </div>
  </>;
}

function Introduction({ source, chapter }: { source: BookSource; chapter: BookChapter }) {
  const [expanded, expand] = useState(false);
  const [paragraphs, setParagraphs] = useState<string[]>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!expanded || paragraphs) return;
    const request = new AbortController();
    setFailed(false);
    // A reading note is independent of the player. Parse in an inert template and render only text.
    void source.introduction(chapter, request.signal).then((html) => {
      if (request.signal.aborted) return;
      const template = document.createElement("template");
      template.innerHTML = html;
      setParagraphs(Array.from(template.content.querySelectorAll("p, li"), (p) => p.textContent ?? "").filter(Boolean));
    }, () => { if (!request.signal.aborted) setFailed(true); });
    return () => request.abort();
  }, [expanded, paragraphs, source, chapter, attempt]);
  if (paragraphs?.length === 0) return null;
  return <details className="intro" onToggle={(event) => expand(event.currentTarget.open)}>
    <summary><span className="row-symbol"><Icon name="bookOpen" /></span>{w("introduction")}<Icon name="chevronDown" /></summary>
    <div>{paragraphs ? paragraphs.map((p, index) => <p key={index}>{p}</p>) : failed ?
      <button className="quiet" onClick={() => setAttempt(attempt + 1)}>{w("retry")}</button> : w("finding")}</div>
  </details>;
}

export function BookDetail({ channel, entry, listen }: { channel: BookChannel; entry: ShelfEntry; listen: (row: BookChapter) => void }) {
  const place = chapterPlace(entry, channel.progress.getSnapshot());
  const playing = useBookState(channel, (state) => state.status === "playing" ? state.selection : null);
  return <div className="detail-layout">
    <article className="detail-hero"><Hero entry={entry} channel={channel} /></article>
    <div className="contents scroll">
      <div className="contents-title"><h3>{w(entry.kind === "stories" ? "stories" : "chapters")}</h3>
        {entry.kind === "books" && <span className="chapter-total">{entry.chapters.length}</span>}</div>
      {entry.kind === "books" && channel.source.profile === "em-lt" && entry.chapters[0]?.number === 1 &&
        <Introduction key={entry.id} chapter={entry.chapters[0]} source={channel.source} />}
      {entry.chapters.map((row) => {
        const mark = place.marks[row.id];
        const current = place.current?.id === row.id;
        const sounding = current && playing?.itemKey === row.selection.itemKey && playing.chapterId === row.id;
        const introduction = entry.kind === "books" && row.number === 0;
        return <button key={row.id} id={`chapter-${row.id}`} className={"chapter" + (current ? " current" : "")}
          data-pad-default={row === place.chapter || undefined} disabled={!row.hasAudio} aria-current={current || undefined}
          onClick={() => listen(row)}>
          <span className="num" aria-hidden={introduction || undefined}>{entry.kind === "stories" || introduction ? <Icon name="bookOpen" /> : String(row.number).padStart(2, "0")}</span>
          <span className="chapter-copy">
            {introduction && <span className="chapter-kind">{chapterLabel(row.number)}</span>}
            <span className="chapter-name" lang={TALK_LANGUAGES[channel.source.profile].target}>{row.title}</span>
            {(mark?.complete || current) && <span className="status"><Icon name={mark?.complete ? "check" : sounding ? "speaker" : "bookOpen"} />
              {mark?.complete ? w("finished") : w(sounding ? "current" : "stoppedHere")}</span>}</span>
          <Icon name="chevronRight" />
        </button>;
      })}
    </div>
    <footer className="detail-foot"><button className="primary" disabled={!place.chapter} onClick={() => place.chapter && listen(place.chapter)}>
      <Icon name="play" />{w(place.action)}</button></footer>
  </div>;
}

function ResumeCard({ resume, channel, listen }: {
  resume: NonNullable<ReturnType<typeof continueEntry>>; channel: BookChannel; listen: (row: BookChapter) => void;
}) {
  const { target } = TALK_LANGUAGES[channel.source.profile];
  return <button className="resume" onClick={() => listen(resume.chapter)}>
    <span className="resume-art"><Cover entry={resume.entry} source={channel.source} size={160} /></span>
    <span className="resume-type">
      <span className="resume-label"><Icon name="play" />{w("resume")}</span>
      <span className="target-title" lang={target}>{resume.entry.title}</span>
      {resume.entry.kind === "books" && <span className="resume-chapter">
        {chapterLabel(resume.chapter.number)} · <span lang={target}>{resume.chapter.title}</span>
      </span>}
      <span className="bookmark-line"><span className="stitch" style={ribbon(resume.fraction)} />
        <span role="img" aria-label={w("complete", { percent: bookPercent(resume.fraction) })}>{bookPercent(resume.fraction)}</span>
      </span>
    </span>
  </button>;
}

const CoverCarousel = lazy(() => import("./library/CoverCarousel"));

export function BookPicker({ channel, bookId, covered = false, cabinet = false }: {
  channel: BookChannel; bookId?: string; covered?: boolean; cabinet?: boolean;
}) {
  const [entries, setEntries] = useState<ShelfEntry[]>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [collection, setCollection] = useState<ShelfEntry["kind"]>("books");
  const [detailId, setDetailId] = useState(bookId);
  const dialog = useRef<HTMLDialogElement>(null);
  const returnChapter = useRef("");
  const centered = useRef<Partial<Record<ShelfEntry["kind"], string>>>({ books: bookId });
  const textSize = useStore((state) => state.settings.textSize);
  const list = useMemo(() => entries?.filter((entry) => entry.kind === collection) ?? [], [entries, collection]);
  const twoBookShelf = RADIO_SKIN === "colibri" && collection === "books" && list.length === 2;
  const detail = detailId ? list.find((entry) => entry.id === detailId) : undefined;
  const detailPhase = !!detail || (!entries && !!detailId);
  const progress = useSyncExternalStore(channel.progress.subscribe, channel.progress.getSnapshot, channel.progress.getSnapshot);
  const resume = useMemo(() => continueEntry(entries ?? [], progress), [entries, progress]);

  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    const request = new AbortController();
    setFailed(false);
    void loadShelf(channel.source, request.signal, (result) => { setEntries(result.entries); setFailed(result.failed); });
    return () => request.abort();
  }, [channel, attempt]);

  useLayoutEffect(() => {
    if (covered) return;
    const root = dialog.current!;
    if (detail) {
      const focus = pickerFocus(root, returnChapter.current);
      focus?.focus({ preventScroll: true });
      focus?.scrollIntoView({ block: "nearest", behavior: "instant" });
    } else if (failed) {
      pickerFocus(root)?.focus({ preventScroll: true });
    }
  }, [detail, failed, covered]);

  const back = () => { if (detailPhase) setDetailId(undefined); else radio.closeShelf(); };
  const inspect = (entry: ShelfEntry) => {
    centered.current[entry.kind] = entry.id;
    returnChapter.current = "";
    setDetailId(entry.id);
    chooseSound();
  };
  const listen = (row: BookChapter) => {
    returnChapter.current = detail ? `chapter-${row.id}` : "";
    chooseSound();
    radio.read(row.selection);
  };
  const resumeCard = resume && <ResumeCard resume={resume} channel={channel} listen={listen} />;

  return <dialog ref={dialog} inert={covered} className={`book-picker radio-skin-${RADIO_SKIN}`}
    lang={detail ? TALK_LANGUAGES[channel.source.profile].target : RADIO_SKIN === "colibri" && HL === "en" ? TL : HL}
    data-two-book-shelf={twoBookShelf || undefined}
    data-default-size={textSize === 1 || undefined} data-sparse={detail && detail.chapters.length <= 2 || undefined}
    data-pad-phase={detailPhase ? "detail" : collection} data-pad-scope={detailPhase ? "book-detail" : "book-shelf"} aria-label={detail?.title ?? w("library")}
    onCancel={(event) => { event.preventDefault(); back(); }}
    onClick={(event) => { if (event.target === event.currentTarget) back(); }}
    onKeyDown={(event) => { if (event.key.toLowerCase() !== "r") event.stopPropagation(); }}>
    <section lang={HL} className={"book-sheet " + (detail ? "detail" : "shelf")}>
      <header className="mast">
        <button className="round back" data-pad-back aria-label={w("back")} onClick={back}><Icon name="arrowLeft" /></button>
        <span className="brand" lang={TL}><Icon name="bookOpen" />{BOOK_STATION.name}</span>
        <span className="frequency">{BOOK_STATION.freq.toLocaleString(bookLocale)} <small>{w("mhz")}</small></span>
      </header>
      {detail ? <BookDetail entry={detail} channel={channel} listen={listen} /> :
        <div className="shelf-body catalog-pane scroll">
          <div className="shelf-heading">
            <h1 lang={RADIO_SKIN === "colibri" && HL === "en" ? TL : HL}>{w("library")}</h1>
            <nav className="tabs" aria-label={w("collections")}>{(["books", "stories"] as const).map((kind) =>
              <button key={kind} aria-pressed={collection === kind} onClick={() => {
                setCollection(kind);
                setDetailId(undefined);
              }}>{w(kind)}</button>)}</nav>
          </div>
          <div className="shelf-stage">
            {!entries ? <div className="shelf-message" role="status">
              {w(failed ? "catalogError" : "opening")}
              {failed && <button className="quiet" data-pad-default onClick={() => setAttempt(attempt + 1)}>{w("retry")}</button>}
            </div> : !list.length ? <>
              <p className="shelf-message">{w("empty")}</p>
              {resumeCard && <div className="carousel-resume">{resumeCard}</div>}
            </> :
              <Suspense fallback={<p className="shelf-message" role="status">{w("opening")}</p>}>
                <CoverCarousel key={collection} entries={list} source={channel.source} covered={covered}
                  progress={progress} jacketBudget={7 - Number(!!resume) - Number(cabinet)}
                  initialId={centered.current[collection]} onSettle={(entry) => { centered.current[entry.kind] = entry.id; }}
                  onInspect={inspect} onListen={listen} resume={resumeCard} />
              </Suspense>}
          </div>
        </div>}
    </section>
  </dialog>;
}
