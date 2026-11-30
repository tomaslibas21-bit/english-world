import { normalizeLearnerName } from "../state/learnerName";
import { ContextHint } from "./kit/ContextHint";
import { dropsPhrase } from "../content/phrase-context";
// „Mano kortelės“: the word popover of interlinear sentences (tap a word → save it, or the whole
// sentence, as a flashcard) and the cards tab of the phrasebook (the list, and a short review:
// the Lithuanian first, try to say it, then reveal the English). Store and schedule: state/cards.ts.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Sentence } from "../convo/compose";
import { useStore } from "../state/store";
import { useCards, unitInput, cardKey, cleanText, isDashGloss, dueCards, daysUntil, nextDue, exportCardsJSON, type Card } from "../state/cards";
import { NPCS } from "../content/npcs";
import { PHRASE_CARD_UI } from "../content/phrase-card-ui";
import { NotebookSound } from "./NotebookSound";
import { sourceName, unitRange } from "./notebookData";
import { useReviewDay } from "./useReviewDay";
import { SITUATION_BY_ID } from "../content/situations/catalog";
import { SitIcon } from "./SitIcon";
import { Icon } from "./icons";
import { PhraseSave, type PhraseSource } from "./kit/PhraseSave";
import { ltCount } from "./lt";
import { placeTip, type TipSpot } from "./natTip";
import "./cards.css";

// ---------------------------------------------------------------------------------------------
// glyphs the icon set doesn't have, drawn the same way (24×24, 1.75 stroke, round caps, soft fills)

type GlyphPart = string | { d: string };
const GLYPHS = {
  trash: [{ d: "M6.25 7.25l.85 11.9a1.75 1.75 0 0 0 1.75 1.6h6.3a1.75 1.75 0 0 0 1.75-1.6l.85-11.9z" }, "M4.5 7.25h15",
    "M9.5 7.25v-2c0-.7.55-1.25 1.25-1.25h2.5c.7 0 1.25.55 1.25 1.25v2", "M10.25 11v5.5", "M13.75 11v5.5"],
  cards: [{ d: "M3.75 9.5a2 2 0 0 1 2-2h9.25a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5.75a2 2 0 0 1-2-2z" },
    "M7 5.5a2 2 0 0 1 2-2h9.25a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2", "M7 12.25h6.75", "M7 15.75h4.25"],
  download: ["M12 4v11", "M7.5 10.75 12 15.25l4.5-4.5", "M5 19.75h14"],
} satisfies Record<string, GlyphPart[]>;

export function Glyph({ name, size = 18 }: { name: keyof typeof GLYPHS | "plus"; size?: number | string }) {
  if (name === "plus") return <Icon name="plus" size={size} />;
  return (
    <svg className="ui-icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
      {(GLYPHS[name] as GlyphPart[]).map((p, i) => typeof p === "string" ? <path key={i} d={p} />
        : <path key={i} d={p.d} className="i-soft" fill="currentColor" fillOpacity={0.16} />)}
    </svg>
  );
}

// ---------------------------------------------------------------------------------------------
// the word popover

let NAMES: Set<string> | null = null;
/** Words whose capital isn't just the start of a sentence: people's names (and the player's). */
function keepCaps(word: string): boolean {
  if (!NAMES) {
    NAMES = new Set();
    for (const n of Object.values(NPCS)) for (const w of n.name.split(/\s+/)) NAMES.add(w.replace(/\.$/, "").toLowerCase());
  }
  const w = word.toLowerCase(), p = useStore.getState().progress.profile;
  return NAMES.has(w) || [p?.name, p?.surname].some((name) => normalizeLearnerName(name).toLowerCase().split(/\s+/).includes(w));
}

/** A body portal keeps its trigger and close action on the node that owns them. */
export type PopoverElement<T extends HTMLElement = HTMLElement> = T & {
  popoverAnchor?: HTMLElement;
  popoverClose?: () => void;
};

/** Below the word (above it for words low on the screen, when it fits there); inside the window. */
function place(r: DOMRect, w: number, h: number): TipSpot {
  const m = 8, gap = 9, vw = window.innerWidth, vh = window.innerHeight;
  const cx = r.left + r.width / 2;
  const left = Math.round(Math.max(m, Math.min(vw - m - w, cx - w / 2)));
  const fitsBelow = r.bottom + gap + h <= vh - m, fitsAbove = r.top - gap - h >= m;
  const below = fitsBelow ? r.bottom < vh * 0.7 || !fitsAbove : !fitsAbove;
  const top = Math.round(below ? Math.min(r.bottom + gap, vh - m - h) : r.top - gap - h);
  return { left, top, below, arrow: Math.round(Math.max(16, Math.min(w - 16, cx - left))) };
}

/** Is the word still visible (not scrolled out of the transcript or the hints)? Also the asterisk's tooltip
 *  (Interlinear.tsx NatTip). */
export function inView(el: HTMLElement, rect?: DOMRect): boolean {
  if (!el.isConnected) return false;
  const r = rect ?? el.getBoundingClientRect();
  if (!r.width && !r.height) return false;
  let top = 0, bottom = window.innerHeight, left = 0, right = window.innerWidth;
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    const cs = getComputedStyle(p);
    if (cs.overflowX === "visible" && cs.overflowY === "visible") continue;
    const pr = p.getBoundingClientRect();
    top = Math.max(top, pr.top); bottom = Math.min(bottom, pr.bottom); left = Math.max(left, pr.left); right = Math.min(right, pr.right);
  }
  const y = r.top + Math.min(r.height, 28) / 2; // the English word's line
  return y >= top && y <= bottom && r.right > left && r.left < right;
}

/** What a tapped word offers: the word with its Lithuanian, „+ Į korteles“ and „+ Visą sakinį“
 *  (only the sentence for words glossed "—"). Closes on an outside tap, Esc, or when the word
 *  scrolls away. */
export function WordPopover({ s, index, anchor, onClose, source, portalHost }: {
  s: Sentence; index: number; anchor: HTMLElement; onClose: () => void; source?: PhraseSource; portalHost?: HTMLElement;
}) {
  const ref = useRef<PopoverElement<HTMLDivElement>>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const sitId = useStore((st) => source?.situationId ?? st.conv.sitId);
  const [spot, setSpot] = useState<TipSpot | null>(null);
  const [saved, setSaved] = useState(false);
  const u = s.units[index];
  const word = useMemo(() => unitInput(s, index, sitId, keepCaps), [s, index, sitId]);
  const wordKey = word && cardKey(word.en);
  const wordIn = useCards((c) => !!wordKey && c.keys.has(wordKey));
  const dash = !u || isDashGloss(u.lt) || !word;
  const panel = anchor.closest(".convo");

  // follow the word (scrolling, new lines, the LT/IPA toggles), close when it's gone
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const inset = 8, gap = 9;
    const viewport = window.visualViewport;
    let raf = 0, last = "", lastSize = "";
    const update = () => {
      raf = 0;
      const r = anchor.getBoundingClientRect();
      if (!inView(anchor, r)) { closeRef.current(); return; }
      const p = panel?.getBoundingClientRect();
      const vw = window.innerWidth, vh = window.innerHeight;
      const vx = viewport?.offsetLeft ?? 0, vy = viewport?.offsetTop ?? 0;
      const box = p && {
        left: Math.max(0, p.left, vx), top: Math.max(0, p.top, vy),
        right: Math.min(vw, p.right, vx + (viewport?.width ?? vw)),
        bottom: Math.min(vh, p.bottom, vy + (viewport?.height ?? vh)),
      };
      if (box) {
        const width = Math.floor(box.right - box.left - 2 * inset);
        const roomAbove = r.top - gap - (box.top + inset);
        const roomBelow = box.bottom - inset - (r.bottom + gap);
        const height = Math.floor(Math.min(box.bottom - box.top - 2 * inset, Math.max(64, roomAbove, roomBelow)));
        if (width <= 0 || height <= 0 || r.bottom <= box.top || r.top >= box.bottom || r.right <= box.left || r.left >= box.right) {
          closeRef.current();
          return;
        }
        const size = `${width}|${height}`;
        if (size !== lastSize) {
          lastSize = size;
          el.style.setProperty("--wpop-max-width", width + "px");
          el.style.setProperty("--wpop-max-height", height + "px");
        }
      }
      const w = el.offsetWidth, h = el.offsetHeight;
      const sig = [r.left, r.top, r.width, r.height, w, h, box?.left, box?.top, box?.right, box?.bottom, vw, vh].join("|");
      if (sig !== last) {
        last = sig;
        setSpot(box ? placeTip(r, w, h, box, inset, gap) : place(r, w, h));
      }
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(update); };
    const onScroll = (event: Event) => {
      const target = event.target;
      if (target === document || target === window || (target instanceof Element && target.contains(anchor))) schedule();
    };
    const resizeObserver = new ResizeObserver(schedule);
    const contentObserver = new MutationObserver(schedule);
    const scope = panel ?? anchor.parentElement ?? anchor;
    const attributes = { attributes: true, attributeFilter: ["class", "style", "hidden", "open"] };
    // Content can move the anchor without resizing it or its scroller.
    contentObserver.observe(scope, { ...attributes, subtree: true, childList: true, characterData: true });
    resizeObserver.observe(el);
    for (let node: HTMLElement | null = anchor; node && node !== document.body; node = node.parentElement) {
      resizeObserver.observe(node);
      if (node === panel) break;
      if (!panel && node !== scope && node !== anchor) contentObserver.observe(node, attributes);
    }
    window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("resize", schedule);
    viewport?.addEventListener("resize", schedule);
    viewport?.addEventListener("scroll", schedule);
    panel?.addEventListener("animationend", schedule);
    update();
    return () => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      contentObserver.disconnect();
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", schedule);
      viewport?.removeEventListener("resize", schedule);
      viewport?.removeEventListener("scroll", schedule);
      panel?.removeEventListener("animationend", schedule);
    };
  }, [anchor, panel]);

  useEffect(() => {
    const down = (e: PointerEvent) => {
      const t = e.target as Node;
      const onWord = anchor.contains(t) && !(t instanceof Element && t.closest(".nat-star"));
      if (ref.current?.contains(t) || onWord) return; // the word itself toggles
      closeRef.current();
    };
    // capture, so Esc closes only the popover (not the conversation)
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeRef.current(); } };
    document.addEventListener("pointerdown", down, true);
    window.addEventListener("keydown", key, true);
    return () => { document.removeEventListener("pointerdown", down, true); window.removeEventListener("keydown", key, true); };
  }, [anchor]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.popoverAnchor = anchor;
    el.popoverClose = closeRef.current;
  }, [anchor, onClose]);

  if (!u) return null;
  const shown = word?.en ?? cleanText(u.en);
  return createPortal(
    <div ref={ref} className={"wpop" + (panel ? " in-convo" : "") + (spot && !spot.below ? " above" : "")} role="dialog" data-pad-scope="popover" data-pad-placed={spot ? "" : undefined} aria-label={`Žodis „${shown}“`}
      style={(spot ? { left: spot.left, top: spot.top, "--arrow": spot.arrow + "px" } : { left: 0, top: 0, visibility: "hidden" }) as CSSProperties}>
      <div className="wpop-body">
        <div className="wpop-en" lang="en">{shown}</div>
        {!dash && word.ipa && <div className="wpop-ipa">{word.ipa}</div>}
        {dash ? <div className="wpop-none">Atskirai neverčiama – išsaugok visą sakinį.</div> : <div className="wpop-lt" lang="lt">{word.lt}<ContextHint {...word} /></div>}
        <div className="wpop-acts">
          {!dash && !dropsPhrase(word.en, word.lt) && (wordIn
            ? <span className="wpop-in"><Icon name="check" size={16} strokeWidth={2.25} />{" " + PHRASE_CARD_UI.inCards}</span>
            : <button className="btn small" onClick={() => {
              if (useCards.getState().add({ ...word, sourceLabel: source?.sourceLabel, speakerId: source?.speakerId })) setSaved(true);
            }}><Icon name="plus" size={16} />{" " + PHRASE_CARD_UI.add}</button>)}
          <PhraseSave sentence={s} situationId={sitId} sourceLabel={source?.sourceLabel} speakerId={source?.speakerId}
            popover={dash ? "primary" : "soft"} onSaved={() => setSaved(true)} />
        </div>
        {saved && <div className="wpop-hint">Kortelę rasi kuprinėje.</div>}
      </div>
    </div>,
    portalHost ?? document.body,
  );
}

// ---------------------------------------------------------------------------------------------
// the cards tab

export const startReview = () => dueCards(useCards.getState().cards, Date.now()).slice(0, 20).map((c) => c.id);

export function nextReviewLabel(cards: Card[], now: number) {
  const next = nextDue(cards, now);
  return next == null ? "" : "Kitas kartojimas · " + new Date(next).toLocaleDateString("lt-LT", { month: "long", day: "numeric", year: "numeric" });
}

function whenLt(days: number): string {
  return days <= 0 ? "šiandien" : days === 1 ? "rytoj" : days === 2 ? "poryt" : `po ${days} d.`;
}

function Pips({ box }: { box: number }) {
  return (
    <span className="cd-pips" role="img" aria-label={`Lygis ${box} iš 5`} title={`Lygis ${box} iš 5`}>
      {[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= box ? "on" : ""} />)}
    </span>
  );
}

function download(name: string, text: string) {
  try {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  } catch { /* nothing to do: the browser blocked it */ }
}

export function ExportCards() {
  return <button className="cards-export" onClick={() => download("english-world-korteles.json", exportCardsJSON(useCards.getState().cards))}>
    <Glyph name="download" size={16} /> Atsisiųsti korteles (JSON)
  </button>;
}

export function CardTools({ c, now, afterRemove }: { c: Card; now: number; afterRemove: () => void }) {
  const [confirm, setConfirm] = useState(false);
  useEffect(() => { if (!confirm) return; const t = setTimeout(() => setConfirm(false), 4000); return () => clearTimeout(t); }, [confirm]);
  const days = daysUntil(c.due, now);
  return (
    <div className="nb-card-tools">
      <div className="cd-meta">
        <Pips box={c.box} />
        <span className={"cd-when" + (days <= 0 ? " now" : "")}>{whenLt(days)}</span>
      </div>
      {confirm
        ? <button className="cd-btn del sure" onClick={() => { useCards.getState().remove(c.id); afterRemove(); }} aria-label="Taip, ištrinti">Ištrinti?</button>
        : <button className="cd-btn del" onClick={() => setConfirm(true)} title="Ištrinti kortelę" aria-label="Ištrinti kortelę"><Glyph name="trash" size={19} /></button>}
    </div>
  );
}

/** The English of the source sentence with the card's words marked. */
export function marked(sentence: string, part: string): ReactNode {
  const range = unitRange(sentence, part);
  if (!range) return sentence;
  return <>{sentence.slice(0, range[0])}<mark>{sentence.slice(...range)}</mark>{sentence.slice(range[1])}</>;
}

/** One round: the Lithuanian → try to say it → reveal → „Mokėjau“ (box up) or „Dar kartą“ (box 1;
 *  seen again at the end of the round, which doesn't change its schedule again). */
export function Review({ ids, onExit, onMore }: { ids: string[]; onExit: () => void; onMore: () => void }) {
  const cards = useCards((c) => c.cards);
  const [queue, setQueue] = useState(ids);
  const [pos, setPos] = useState(0);
  const [revealed, setRevealed] = useState<number | null>(null);
  const today = useReviewDay();
  const [stats, setStats] = useState({ knew: 0, again: 0 });
  const failed = useRef(new Set<string>());
  const repeats = useRef(new Map<string, number>());
  const handled = useRef(-1);
  const focusRef = useRef<HTMLButtonElement>(null);
  const byId = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);
  let p = pos;
  while (p < queue.length && !byId.has(queue[p])) p++; // deleted meanwhile (another tab)
  const card = p < queue.length ? byId.get(queue[p])! : null;
  const activeRow = useRef<HTMLLIElement>(null);
  useLayoutEffect(() => {
    if (activeRow.current?.getClientRects().length) activeRow.current.scrollIntoView({ block: "nearest" });
  }, [p, card?.id]);
  const shown = p === revealed;
  useEffect(() => { focusRef.current?.focus({ preventScroll: true }); }, [p, shown]);

  const answer = (knew: boolean) => {
    if (!card || handled.current === p) return; // a double tap answers once
    handled.current = p;
    const id = card.id;
    if (!useCards.getState().cards.some((c) => c.id === id)) { setPos(p + 1); return; }
    if (!failed.current.has(id)) {
      useCards.getState().answer(id, knew);
      setStats((s) => (knew ? { ...s, knew: s.knew + 1 } : { ...s, again: s.again + 1 }));
      if (!knew) failed.current.add(id);
    }
    const n = repeats.current.get(id) ?? 0;
    if (!knew && n < 2) { repeats.current.set(id, n + 1); setQueue((q) => [...q, id]); }
    setRevealed(null);
    setPos(p + 1);
  };

  let page: ReactNode;
  if (!card) {
    const done = stats.knew + stats.again;
    const more = dueCards(cards, today).length;
    page = (
      <div className="rv-done">
        <div className="rv-badge"><Icon name="check" size={30} strokeWidth={2.5} /></div>
        <b>{more ? "Puiku!" : "Šiandien viskas!"}</b>
        <p>Pakartojai {done} {ltCount(done, "kortelę", "korteles", "kortelių")}.{done > 0 && <> Mokėjai – {stats.knew}, dar kartą – {stats.again}.</>}</p>
        {!more && <p>{nextReviewLabel(cards, today)}</p>}
        <div className="rv-done-acts">
          {more > 0 && <button className="btn" onClick={onMore} ref={focusRef}><Icon name="play" size={15} /> Kartoti dar ({more})</button>}
          <button className={"btn " + (more ? "ghost" : "soft")} onClick={onExit} ref={more ? undefined : focusRef}>Grįžti į korteles</button>
        </div>
      </div>
    );
  } else {
    const sit = Object.hasOwn(SITUATION_BY_ID, card.situationId) ? SITUATION_BY_ID[card.situationId] : undefined;
    const source = sourceName(card.situationId, card.sourceLabel);
    const isSentence = cardKey(card.en) === cardKey(card.sentence.en);
    const ordinal = ids.indexOf(card.id) + 1;
    const retries = queue.slice(ids.length).filter((id) => byId.has(id));
    const retryTurn = queue.slice(ids.length, p + 1).filter((id) => byId.has(id)).length;
    const retryLabel = retryTurn ? `Pakartojimas ${retryTurn}/${retries.length}` :
      `${retries.length} ${ltCount(retries.length, "pakartojimas", "pakartojimai", "pakartojimų")}`;
    const long = card.lt.length > 42 || card.en.length > 42;
    page = (
      <div className="review">
        <div className="rv-top">
          <div className="rv-progress" aria-hidden><i style={{ width: `${(p / queue.length) * 100}%` }} /></div>
          <span className="rv-count" role="status" aria-atomic="true" aria-label={`Kortelė ${ordinal} iš ${ids.length}${retries.length ? " · " + retryLabel : ""}`}>
            {ordinal}/{ids.length}{retries.length > 0 && <span className="rv-retries"> · {retryLabel}</span>}
          </span>
        </div>
        <div className={"rv-card" + (shown ? " shown" : "") + (long ? " long" : "")}>
          <div className="rv-label">Pasakyk angliškai{source && <span className="rv-sit"> · {sit && <SitIcon id={sit.id} size="1.15em" />} {source}</span>}</div>
          <div className="rv-lt" lang="lt">{card.lt}<ContextHint {...card} /></div>
          {shown ? (
            <div className="rv-answer">
              <div className="rv-en-row">
                <span className="rv-en" lang="en">{card.en}</span>
              </div>
              <NotebookSound key={card.id} line={card} />
              {card.ipa && <div className="rv-ipa">{card.ipa}</div>}
              {!isSentence && (
                <div className="rv-src">
                  <div className="rv-src-en" lang="en">{marked(card.sentence.en, card.en)}</div>
                  <div className="rv-src-lt" lang="lt">{card.sentence.lt}<ContextHint {...card.sentence} /></div>
                </div>
              )}
            </div>
          ) : (
            <button className="btn soft rv-reveal" ref={focusRef} onClick={(e) => { e.stopPropagation(); setRevealed(p); }}>Rodyti atsakymą</button>
          )}
        </div>
        {shown && (
          <div className="rv-acts">
            <button className="btn ghost" onClick={() => answer(false)}><Icon name="restart" size={17} /> Kartoti dar kartą</button>
            <button className="btn" onClick={() => answer(true)} ref={focusRef}><Icon name="check" size={17} strokeWidth={2.25} /> Pažymėti kaip išmoktą</button>
          </div>
        )}
      </div>
    );
  }

  return <>
    <div className="nb-index"><ol className="nb-round-index">
      {ids.map((id, i) => {
        const item = byId.get(id);
        if (!item) return null;
        const current = id === card?.id;
        return <li key={id} value={i + 1} ref={current ? activeRow : undefined} aria-current={current ? "step" : undefined}>
          <span className="nb-round-number" aria-hidden>{i + 1}</span><span>{item.lt}</span>
        </li>;
      })}
    </ol></div>
    <div className="nb-detail grading">{page}</div>
  </>;
}
