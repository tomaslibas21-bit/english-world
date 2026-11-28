import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { bookWord as w, replayCoverLabel } from "../bookCopy";
import type { BookSource } from "../../radio/bookChannel";
import type { BookChapter } from "../../radio/books";
import { TALK_LANGUAGES, type TalkProgressData } from "../../radio/talkProgress";
import { useBookMedia, usePageVisible } from "../bookHooks";
import { chapterPlace, coverButtonId, type ShelfEntry } from "../bookShelf";
import { Icon } from "../icons";
import { jacketWindow } from "./carouselMath";
import { Cover } from "./Jacket";
import { MotionJacket } from "./MotionJacket";
import { useShelfScroll } from "./useShelfScroll";

export default function CoverCarousel({ entries, source, covered, jacketBudget, initialId, progress, onSettle, onInspect, onListen, resume }: {
  entries: ShelfEntry[];
  source: BookSource;
  covered: boolean;
  jacketBudget: number;
  initialId?: string;
  progress: Readonly<TalkProgressData>;
  onSettle: (entry: ShelfEntry) => void;
  onInspect: (entry: ShelfEntry) => void;
  onListen: (row: BookChapter) => void;
  resume?: ReactNode;
}) {
  const reduced = useBookMedia("(prefers-reduced-motion: reduce)");
  const pageVisible = usePageVisible();
  const [initial] = useState(() => Math.max(0, entries.findIndex((entry) => entry.id === initialId)));
  const { track, slots, commands, index, windowIndex, settled } = useShelfScroll(entries.length, initial, reduced);
  const selected = entries[index];
  const langs = TALK_LANGUAGES[source.profile];
  const caption = useRef<HTMLDivElement>(null);
  const action = useRef<HTMLButtonElement>(null);
  const titleId = useId(), helperId = titleId + "-helper";
  const resumeFocus = useRef<HTMLButtonElement | null>(null);
  const replay = useRef<((hover?: boolean) => void) | null>(null);
  const [inView, setInView] = useState(false);
  const [announced, announce] = useState<number>();
  const { first, end } = jacketWindow(windowIndex, entries.length, jacketBudget);
  const motion = !reduced && selected.kind === "books" ? selected.motion : undefined;

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting && entry.intersectionRatio >= 0.3),
      { threshold: 0.3 });
    observer.observe(track.current!);
    return () => observer.disconnect();
  }, [track]);

  useEffect(() => {
    if (!settled || covered) return;
    onSettle(selected);
    announce(index);
  }, [settled, covered, selected, index, onSettle]);

  useLayoutEffect(() => {
    if (covered) return;
    const active = document.activeElement;
    // A tab keeps its focus when switching collections. Mounting from detail restores the selected action.
    if (active?.closest(".tabs") || (active instanceof HTMLElement && action.current?.closest(".carousel-shelf")?.contains(active))) return;
    const focus = resumeFocus.current?.isConnected ? resumeFocus.current : action.current;
    focus?.focus({ preventScroll: true });
    if (initialId) focus?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
  }, [covered]);

  const navigate = (event: KeyboardEvent<HTMLElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey || (event.target as HTMLElement).closest(".resume")) return;
    switch (event.key) {
      case "ArrowLeft": commands.current?.stepBy(-1); break;
      case "ArrowRight": commands.current?.stepBy(1); break;
      case "Home": commands.current?.goTo(0); break;
      case "End": commands.current?.goTo(entries.length - 1); break;
      default: return;
    }
    event.preventDefault();
    event.stopPropagation();
    action.current?.focus({ preventScroll: true });
  };
  // Keep the action and navigation stationary while a long title wraps in its own well.
  useLayoutEffect(() => {
    const copy = caption.current!;
    copy.scrollTop = 0;
    const update = () => { copy.tabIndex = copy.scrollHeight > copy.clientHeight ? 0 : -1; };
    const observer = new ResizeObserver(update);
    observer.observe(copy);
    observer.observe(copy.firstElementChild!);
    update();
    return () => observer.disconnect();
  }, [selected]);

  const place = selected.kind === "stories" ? chapterPlace(selected, progress) : undefined;
  const meta = [selected.author, selected.level].filter(Boolean).join(" · ");
  const previous = entries[index - 1], next = entries[index + 1];
  const position = `${index + 1} / ${entries.length}`;

  return <section className="carousel-shelf" onKeyDown={navigate} onFocus={(event) => {
    const target = event.target;
    resumeFocus.current = target instanceof HTMLButtonElement && target.matches(".resume") ? target : null;
  }}>
    <div className="carousel-strip" ref={track} tabIndex={-1}>
      <div className="carousel-slots" ref={slots}>
        {entries.map((entry, i) => {
          const current = i === index;
          const replayable = current && !!motion;
          return <div className="carousel-slot" key={entry.id} data-book={entry.id} aria-current={current || undefined}>
            {i >= first && i < end && <>
              <div className="carousel-cover">
                <Cover entry={entry} source={source} size={320} />
                {current && motion && settled && inView && pageVisible && !covered &&
                  <MotionJacket key={entry.id} src={motion} replay={replay} />}
              </div>
              {(!current || replayable) && <button type="button" className="carousel-art"
                lang={replayable ? langs.helper : langs.target}
                aria-label={replayable ? replayCoverLabel[langs.helper] : entry.title}
                tabIndex={replayable ? 0 : -1} data-pad-skip={!replayable || undefined}
                onMouseDown={!current ? (event) => event.preventDefault() : undefined}
                onPointerEnter={replayable ? (event) => { if (event.pointerType === "mouse" && !event.buttons) replay.current?.(true); } : undefined}
                onClick={() => {
                  if (replayable && settled) replay.current?.();
                  else commands.current?.goTo(i);
                }}>
                {replayable && <span className="carousel-replay" aria-hidden>↻</span>}
              </button>}
            </>}
          </div>;
        })}
      </div>
    </div>
    <div className="carousel-caption">
      <div ref={caption} className="carousel-copy" role="group" aria-labelledby={titleId}>
        <div key={selected.id}>
          <h2 id={titleId} className="target-title" lang={langs.target}>{selected.title}</h2>
          {selected.helperTitle && <p id={helperId} className="translation" lang={langs.helper}>{selected.helperTitle}</p>}
          {meta && <p className="author">{meta}</p>}
        </div>
      </div>
      <button ref={action} type="button" id={coverButtonId(selected.id)} className="shelf-action" data-pad-default
        aria-describedby={selected.helperTitle ? `${titleId} ${helperId}` : titleId} disabled={place && !place.chapter} onClick={() => {
          if (!place) onInspect(selected);
          else if (place.chapter) onListen(place.chapter);
        }}>
        {w(place?.action ?? "chapters")}<Icon name={place ? "play" : "chevronRight"} />
      </button>
    </div>
    <div className="carousel-nav">
      {entries.length > 1 && <button type="button" className="round carousel-prev" lang={langs.target}
        aria-label={previous?.title} disabled={!previous} onClick={() => commands.current?.stepBy(-1)}><Icon name="arrowLeft" /></button>}
      <span className="carousel-position" aria-hidden><span key={position}>{position}</span></span>
      {entries.length > 1 && <button type="button" className="round carousel-next" lang={langs.target}
        aria-label={next?.title} disabled={!next} onClick={() => commands.current?.stepBy(1)}><Icon name="arrowRight" /></button>}
    </div>
    {resume && <div className="carousel-resume">{resume}</div>}
    <p className="carousel-announcement" aria-live="polite" aria-atomic="true">
      {announced !== undefined && entries[announced] && <>
        <span lang={langs.target}>{entries[announced].title}</span>{" · "}
        {entries[announced].helperTitle && <><span lang={langs.helper}>{entries[announced].helperTitle}</span>{" · "}</>}
        {announced + 1} / {entries.length}
      </>}
    </p>
  </section>;
}
