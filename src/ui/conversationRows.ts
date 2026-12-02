import { useLayoutEffect, useRef, type RefObject } from "react";
import type { ConvUI, Settings } from "../state/store";
import type { Sentence } from "../convo/compose";
import { PORTRAIT_PHONE, SIDEWAYS_PHONE } from "../game/kit/miniGameFeel";

export type ReadingRow = { top: number; bottom: number; sentenceEnd?: boolean };

/** Words on the same visual line form one row, including the tallest IPA/gloss stack. */
export function snapCompleteRows(height: number, boxes: ReadingRow[], controlHeight = 44, forceControl = false, sentenceTolerance = 0,
  onlyBelow = false) {
  const rows: ReadingRow[] = [];
  for (const box of boxes.filter((r) => Number.isFinite(r.top) && r.bottom > r.top).sort((a, b) => a.top - b.top)) {
    const previous = rows.at(-1);
    if (previous && box.top < previous.bottom - 0.5) previous.bottom = Math.max(previous.bottom, box.bottom);
    else rows.push({ top: box.top, bottom: box.bottom });
  }
  const inView = rows.filter((r) => r.top >= 0 && r.bottom <= height);
  // Replies scrolled past at the end of the list hide nothing below; a transcript fragment still offers the rest.
  const more = forceControl || rows.some((r) => r.bottom > height) || (!onlyBelow && !!rows.length && !inView.length);
  const limit = Math.max(0, height - (more ? controlHeight : 0));
  const complete = rows.filter((r) => r.top >= 0 && r.bottom <= limit);
  const partialTop = rows.find((r) => r.top < 0 && r.bottom > 0);
  const top = Math.min(height, Math.ceil(partialTop?.bottom ?? 0));
  let bottom = more ? complete.at(-1)?.bottom ?? 0 : height;
  let sentenceEndIndex: number | undefined;
  if (more && sentenceTolerance > 0) {
    for (const [index, box] of boxes.entries()) {
      if (!box.sentenceEnd) continue;
      const row = complete.find((r) => box.top >= r.top && box.bottom <= r.bottom);
      if (row && limit - row.bottom <= sentenceTolerance) { bottom = row.bottom; sentenceEndIndex = index; }
    }
  }
  return { top: Math.min(top, bottom), bottom, complete: complete.filter((r) => r.bottom <= bottom).length,
    more, rows, sentenceEndIndex };
}

export const REPLY_ROWS = ".guide-examples .gx, .dym-opt, .hint-row";
export const EARLIER_REPLY_HEIGHT = 32;

/** Where a reply rests at the top of the choices: below the earlier-replies cue, or at the very top (cue hidden)
 *  when it is the first reply or too tall to fit below the cue. */
export function replyTarget(index: number, row: ReadingRow, height: number, cueHeight = EARLIER_REPLY_HEIGHT) {
  return index && row.bottom - row.top <= height - cueHeight - 4 ? cueHeight + 4 : 4;
}

export function endsSentence(text: string) {
  const word = text.trim();
  return /[.!?]["'”’\])]*$/.test(word) && !/(?:\.{3}|…|\b(?:Mr|Mrs|Ms|Dr|Prof|Sr|Sra|Srta|St|Mt|vs|etc)\.)["'”’\])]*$/i.test(word);
}

/** Keep the sentence being answered available when the earlier part of a turn is folded. */
export function lastPartnerSentence(sentence: Sentence): Sentence {
  let start = 0;
  for (let i = 0; i < sentence.units.length - 1; i++) {
    if (endsSentence(sentence.units[i].en)) start = i + 1;
  }
  if (!start) return sentence;
  const units = sentence.units.slice(start);
  const en = units.map((unit) => unit.en).join(" ");
  return { units, en, say: en, nat: "" };
}

/** Lithuanian count forms: 1, 21, 31 sakinys; 2–9, 22–29 sakiniai; 0, 10–20, 30 sakinių. */
export function lithuanianCountForm(n: number): "one" | "few" | "many" {
  const last = n % 10, lastTwo = n % 100;
  if (last === 1 && lastTwo !== 11) return "one";
  if (last >= 2 && (lastTwo < 12 || lastTwo > 19)) return "few";
  return "many";
}

/** Sentences with any word below `bottom` (or held back after a preview's sentence end), in reading order. A line
 *  of dialogue that ends without punctuation still counts as one sentence. */
export function hiddenSentences(lines: { word: string; hidden: boolean }[][]) {
  let count = 0;
  for (const line of lines) {
    let hidden = false;
    for (const [index, unit] of line.entries()) {
      hidden ||= unit.hidden;
      if (endsSentence(unit.word) || index === line.length - 1) {
        if (hidden) count++;
        hidden = false;
      }
    }
  }
  return count;
}

/** Scroll range that ends on a whole reply: at the end, the first reply that still leaves everything after it
 *  (the last reply, "Daugiau frazių", other tasks) in view sits just below the earlier-replies cue. When nothing is
 *  cut at the top of the natural end, or no reply can line up there, no tail is added. Rows are view-relative. */
export function replyTailSpace(height: number, contentHeight: number, scrollTop: number,
  rows: ReadingRow[], oldTail = 0, cueHeight = EARLIER_REPLY_HEIGHT) {
  const content = contentHeight - oldTail;
  const naturalEnd = Math.max(0, content - height);
  if (!rows.some((r) => r.top + scrollTop < naturalEnd - 0.5)) return 0;
  for (const [index, row] of rows.entries()) {
    const aligned = row.top + scrollTop - replyTarget(index, row, height, cueHeight);
    if (aligned >= naturalEnd - 0.5) return Math.max(0, Math.ceil(aligned - naturalEnd));
  }
  return 0;
}

/** Settle at the closest complete reply instead of keeping a masked fragment's blank band above it. Never past the
 *  end of the list, and never back from the end, where the controls after the last reply must stay in view: when
 *  the end is nearer than a reply that would only fit by scrolling back, the list rests at its end. */
export function replyScrollTop(height: number, scrollTop: number, rows: ReadingRow[], cueHeight = EARLIER_REPLY_HEIGHT,
  maxTop = Infinity) {
  if (!rows.some((r) => r.top < 0) || scrollTop >= maxTop - 1) return scrollTop;
  const candidates = rows.map((r, index) => {
    const target = replyTarget(index, r, height, cueHeight);
    return { ...r, target, position: Math.max(0, scrollTop + r.top - target) };
  }).filter((r) => r.bottom > 0 && r.top < height && r.bottom - r.top <= height - r.target && r.position <= maxTop + 1);
  const complete = candidates.filter((r) => r.top >= r.target && r.bottom <= height);
  const nearest = (complete.length ? complete : candidates)
    .sort((a, b) => Math.abs(a.position - scrollTop) - Math.abs(b.position - scrollTop))[0];
  if (Number.isFinite(maxTop) && (!nearest || (nearest.position < scrollTop
    && maxTop - scrollTop < scrollTop - nearest.position))) return maxTop;
  return nearest ? Math.min(maxTop, nearest.position) : scrollTop;
}

function transcriptRows(box: HTMLElement): (ReadingRow & { unit?: HTMLElement })[] {
  const top = box.getBoundingClientRect().top + box.clientTop;
  const rows: (ReadingRow & { unit?: HTMLElement })[] = [];
  const addUnit = (unit: HTMLElement, partner: boolean) => {
    // Inline/plain text can wrap inside a unit. Flex units include English, IPA and gloss together.
    const rects = Array.from(unit.getClientRects());
    const word = unit.querySelector(".en")?.firstChild?.textContent ?? "";
    for (const [index, rect] of rects.entries()) rows.push({ top: rect.top - top, bottom: rect.bottom - top,
      ...(partner ? { sentenceEnd: index === rects.length - 1 && endsSentence(word), unit } : {}) });
  };
  box.querySelectorAll<HTMLElement>(".bubble-content .il > .u").forEach((unit) => addUnit(unit, true));
  for (const block of box.querySelectorAll<HTMLElement>(".msg .meta, .nat, .msg.you .bubble, .msg.note .bubble")) {
    const rect = block.getBoundingClientRect();
    if (rect.height > box.clientHeight && block.matches(".msg.you .bubble")) {
      const units = block.querySelectorAll<HTMLElement>(".il > .u");
      if (units.length) {
        // A learner reply taller than the transcript can only be read a row at a time.
        units.forEach((unit) => addUnit(unit, false));
        continue;
      }
    }
    rows.push({ top: rect.top - top, bottom: rect.bottom - top });
  }
  return rows;
}

/** Clip paint, never layout: changing the row boundary cannot feed back into the split's measurements. */
export function useConversationRows(ref: RefObject<HTMLDivElement | null>, conv: ConvUI, settings: Settings,
  moreTextLabel?: (hiddenSentences: number) => string) {
  const lastId = conv.transcript.at(-1)?.id;
  const turnKey = `${conv.run}:${lastId}`;
  const expandedTurn = useRef<{ key: string; typing: boolean } | undefined>(undefined);
  const label = useRef(moreTextLabel);
  label.current = moreTextLabel;
  useLayoutEffect(() => {
    const transcript = ref.current;
    const readingBox = transcript?.parentElement;
    const panel = readingBox?.classList?.contains("transcript-window") ? readingBox.parentElement : readingBox;
    const choices = panel?.querySelector<HTMLElement>(".yt-scroll");
    const footer = transcript?.querySelector<HTMLElement>(".transcript-footer");
    const bubble = footer?.parentElement;
    const body = bubble?.querySelector<HTMLElement>(".bubble-content");
    const moreText = footer?.querySelector<HTMLButtonElement>(".transcript-more");
    const tail = footer?.querySelector<HTMLElement>(".transcript-tail");
    if (!transcript || !panel || !conv.active || conv.introOpen) return;
    const portrait = window.matchMedia(PORTRAIT_PHONE);
    const sideways = window.matchMedia(SIDEWAYS_PHONE);
    panel.toggleAttribute("data-partner-expanded", expandedTurn.current?.key === turnKey);
    let frame: number | undefined;
    const hiddenWords = new Set<HTMLElement>();
    const observed = new Set<Element>();
    const clip = (box: HTMLElement, window: ReturnType<typeof snapCompleteRows>) => {
      box.style.setProperty("--complete-row-top", `${window.top}px`);
      box.style.setProperty("--complete-row-bottom", `${Math.max(0, box.clientHeight - window.bottom)}px`);
      box.setAttribute("data-complete-rows", "");
    };
    const update = () => {
      for (const word of hiddenWords) word.removeAttribute("data-after-preview");
      hiddenWords.clear();
      const textRows = transcriptRows(transcript);
      const browsing = panel.hasAttribute("data-choice-reading");
      const height = transcript.clientHeight;
      const expanded = expandedTurn.current?.key === turnKey && !browsing;
      const answering = (sideways.matches && browsing)
        || (panel.hasAttribute("data-keyboard") && conv.typing && !(expanded && expandedTurn.current?.typing));
      let textWindow = snapCompleteRows(height, textRows, 0);
      if (footer && moreText && bubble && body) {
        body.style.removeProperty("--partner-preview-bottom");
        footer.hidden = true;
        if (tail) tail.hidden = true;
        if ((!expanded || answering) && textWindow.more) {
          const viewTop = transcript.getBoundingClientRect().top + transcript.clientTop;
          const bubbleTop = bubble.getBoundingClientRect().top - viewTop;
          const bodyBox = body.getBoundingClientRect();
          const bodyTop = bodyBox.top - viewTop;
          footer.hidden = false;
          const controlHeight = Math.ceil(footer.getBoundingClientRect().height);
          const lines = Array.from(body.querySelectorAll<HTMLElement>(".il"));
          const sentenceUnits = Array.from(lines.at(-1)?.querySelectorAll<HTMLElement>(":scope > .u") ?? []);
          let excerptStart = 0;
          for (let index = 0; index < sentenceUnits.length - 1; index++) {
            if (endsSentence(sentenceUnits[index].querySelector(".en")?.firstChild?.textContent ?? "")) excerptStart = index + 1;
          }
          const excerpt = new Set(sentenceUnits.slice(excerptStart));
          const excerptTop = Math.floor(textRows.find((row) => row.unit && excerpt.has(row.unit))?.top ?? Infinity);
          const phone = portrait.matches || sideways.matches;
          const tolerance = phone ? Infinity : 0;
          let preview = snapCompleteRows(height, textRows, controlHeight, true, tolerance);
          // While answering, reserve the final sentence first and use any remaining room for earlier sentences.
          if (tail && phone && (!browsing || answering) && (excerptStart > 0 || lines.length > 1)) {
            tail.hidden = false;
            const footerHeight = Math.ceil(footer.getBoundingClientRect().height);
            const withTail = snapCompleteRows(Math.min(height - footerHeight, excerptTop), textRows, 0, true, tolerance);
            tail.hidden = footerHeight > height - Math.max(0, bubbleTop)
              || (!answering && withTail.sentenceEndIndex === undefined);
            if (!tail.hidden) preview = withTail;
          }
          const cut = phone && preview.sentenceEndIndex === undefined ? Math.max(0, Math.floor(bubbleTop)) : preview.bottom;
          const footerHeight = Math.ceil(footer.getBoundingClientRect().height);
          const footTop = browsing && cut + footerHeight > height ? 0 : Math.max(0, Math.ceil(cut));
          const footBottom = footTop + footerHeight;
          footer.hidden = footBottom > height || (!browsing && footTop < bubbleTop - 1);
          if (!footer.hidden) {
            // The footer is a child of the bubble. Only its paint moves, leaving the full turn measurable.
            footer.style.top = `${footTop - bubbleTop - bubble.clientTop}px`;
            body.style.setProperty("--partner-preview-bottom", `${Math.max(0, bodyBox.height - Math.min(cut, footTop) + bodyTop)}px`);
            if (preview.sentenceEndIndex !== undefined) {
              for (const row of textRows.slice(preview.sentenceEndIndex + 1)) {
                if (row.unit && row.top < cut) {
                  row.unit.setAttribute("data-after-preview", "");
                  hiddenWords.add(row.unit);
                }
              }
            }
            if (label.current) {
              const hidden = hiddenSentences(lines.map((line) =>
                Array.from(line.querySelectorAll<HTMLElement>(":scope > .u"), (unit) => ({
                  word: unit.querySelector(".en")?.firstChild?.textContent ?? "",
                  hidden: (tail?.hidden !== false || !excerpt.has(unit)) && (hiddenWords.has(unit)
                    || Array.from(unit.getClientRects()).some((rect) => rect.bottom - viewTop > cut + 0.5)),
                }))));
              const text = label.current(hidden);
              if (moreText.textContent !== text) moreText.textContent = text;
            }
            textWindow = { ...preview, top: Math.min(preview.top, footTop), bottom: footBottom };
          }
        }
      }
      clip(transcript, textWindow);

      // Retarget after React replaces a grouped turn or changes the offered answers.
      const content = new Set<Element>([...transcript.querySelectorAll(":scope > .msg"),
        ...(choices?.querySelectorAll(REPLY_ROWS) ?? [])]);
      for (const element of observed) if (!content.has(element)) { observer.unobserve(element); observed.delete(element); }
      for (const element of content) if (!observed.has(element)) { observer.observe(element); observed.add(element); }
    };
    const afterLayout = () => {
      if (frame !== undefined) return;
      frame = requestAnimationFrame(() => { frame = undefined; update(); });
    };
    const revealText = (event: Event) => {
      event.stopPropagation();
      expandedTurn.current = { key: turnKey, typing: conv.typing };
      panel.setAttribute("data-partner-expanded", "");
      if (panel.hasAttribute("data-choice-reading")) {
        transcript.dispatchEvent(new Event("conversation-show-transcript"));
      }
      transcript.removeAttribute("data-reading-position");
      transcript.focus({ preventScroll: true });
      transcript.dispatchEvent(new Event("conversation-reading-change"));
      update();
    };
    const observer = new ResizeObserver(afterLayout);
    observer.observe(transcript);
    if (choices) observer.observe(choices);
    const mutations = new MutationObserver(afterLayout);
    mutations.observe(transcript, { childList: true, subtree: true });
    if (choices) mutations.observe(choices, { childList: true, subtree: true });
    transcript.addEventListener("scroll", update, { passive: true });
    transcript.addEventListener("conversation-reading-change", afterLayout);
    moreText?.addEventListener("click", revealText);
    update();
    afterLayout();
    return () => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      observer.disconnect();
      mutations.disconnect();
      transcript.removeEventListener("scroll", update);
      transcript.removeEventListener("conversation-reading-change", afterLayout);
      moreText?.removeEventListener("click", revealText);
      for (const word of hiddenWords) word.removeAttribute("data-after-preview");
      transcript.removeAttribute("data-complete-rows");
      transcript.style.removeProperty("--complete-row-top");
      transcript.style.removeProperty("--complete-row-bottom");
      panel.removeAttribute("data-partner-expanded");
      body?.style.removeProperty("--partner-preview-bottom");
      if (footer) footer.hidden = true;
      if (tail) tail.hidden = true;
    };
  }, [ref, conv.active, conv.introOpen, conv.phase, conv.run, lastId,
    settings.lt, settings.ipa, settings.ltNatural, settings.sayLt, settings.sayIpa, settings.textSize, conv.typing]);
}
