import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { bookWord as w, replayCoverLabel } from "../bookCopy";
import type { BookSource } from "../../radio/bookChannel";
import { TALK_LANGUAGES } from "../../radio/talkProgress";
import { useBookMedia, usePageVisible } from "../bookHooks";
import { coverButtonId, type ShelfEntry } from "../bookShelf";
import { Icon } from "../icons";
import { jacketWindow } from "./carouselMath";
import { Cover } from "./Jacket";
import { MotionJacket } from "./MotionJacket";
import { useShelfScroll } from "./useShelfScroll";

export default function CoverCarousel({ entries, source, covered, jacketBudget, initialId, onSettle, onInspect, resume }: {
  entries: ShelfEntry[];
  source: BookSource;
  covered: boolean;
  jacketBudget: number;
  initialId?: string;
  onSettle: (entry: ShelfEntry) => void;
  onInspect: (entry: ShelfEntry) => void;
  resume?: ReactNode;
}) {
  const reduced = useBookMedia("(prefers-reduced-motion: reduce)");
  const pageVisible = usePageVisible();
  const initial = Math.max(0, entries.findIndex((entry) => entry.id === initialId));
  const { track, slots, commands, index, windowIndex, settled } = useShelfScroll(entries.length, initial, reduced);
  const selected = entries[index];
  const langs = TALK_LANGUAGES[source.profile];
  const caption = useRef<HTMLButtonElement>(null);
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
    // A tab keeps its focus when switching collections. Mounting from detail restores the title.
    if (active?.closest(".tabs") || (active instanceof HTMLElement && caption.current?.closest(".carousel-shelf")?.contains(active))) return;
    const focus = resumeFocus.current?.isConnected ? resumeFocus.current : caption.current;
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
    caption.current?.focus({ preventScroll: true });
  };
  const target = selected.kind === "books" ? w("chapters") : undefined;
  const meta = [selected.author, selected.level].filter(Boolean).join(" · ");
  const previous = entries[index - 1], next = entries[index + 1];
  const position = `${index + 1} / ${entries.length}`;

  return <section className="carousel-shelf" onKeyDown={navigate}>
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
      <button ref={caption} type="button" id={coverButtonId(selected.id)} className="shelf-detail" data-pad-default
        onClick={() => onInspect(selected)}>
        <span className="target-title" lang={langs.target}>{selected.title}</span>
        {selected.helperTitle && <span className="translation" lang={langs.helper}>{selected.helperTitle}</span>}
        {meta && <span className="author">{meta}</span>}
        {target ? <span className="shelf-action">{target}<Icon name="chevronRight" /></span> :
          <span className="shelf-story-action"><Icon name="chevronRight" /></span>}
      </button>
      {resume && <div className="carousel-resume" onFocus={(event) => {
        if (event.target instanceof HTMLButtonElement) resumeFocus.current = event.target;
      }}>{resume}</div>}
    </div>
    <div className="carousel-nav">
      {entries.length > 1 && <button type="button" className="round carousel-prev" lang={langs.target}
        aria-label={previous?.title} disabled={!previous} onClick={() => commands.current?.stepBy(-1)}><Icon name="arrowLeft" /></button>}
      <span className="carousel-position" aria-hidden>{position}</span>
      {entries.length > 1 && <button type="button" className="round carousel-next" lang={langs.target}
        aria-label={next?.title} disabled={!next} onClick={() => commands.current?.stepBy(1)}><Icon name="arrowRight" /></button>}
    </div>
    <p className="carousel-announcement" aria-live="polite" aria-atomic="true">
      {announced !== undefined && entries[announced] && <>
        <span lang={langs.target}>{entries[announced].title}</span>{" · "}
        {entries[announced].helperTitle && <><span lang={langs.helper}>{entries[announced].helperTitle}</span>{" · "}</>}
        {announced + 1} / {entries.length}
      </>}
    </p>
  </section>;
}
