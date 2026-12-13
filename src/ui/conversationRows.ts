import { ANSWER_PANEL_V2 } from "./answerPanel";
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

/** Preserve a final question even if the speaker adds a courtesy like “Take your time.”
 * A turn without a question mark ends on its last complete request. */
export function questionStart(sentence: Sentence) {
  let start = 0, question: number | undefined;
  for (const [index, unit] of sentence.units.entries()) {
    if (!endsSentence(unit.en)) continue;
    if (unit.en.includes("?")) question = start;
    if (index + 1 < sentence.units.length) start = index + 1;
  }
  return question ?? start;
}

export function lastPartnerSentence(sentence: Sentence): Sentence {
  const start = questionStart(sentence);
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
  if (Number.isFinite(maxTop)) {
    if (!nearest) return rows.some((row) => row.bottom > 0 && row.top < height) ? scrollTop : maxTop;
    if (nearest.position < scrollTop && maxTop - scrollTop < scrollTop - nearest.position) return maxTop;
  }
  return nearest ? Math.min(maxTop, nearest.position) : scrollTop;
}

function boxOf(element: HTMLElement): ReadingRow {
  const rect = element.getBoundingClientRect();
  return { top: rect.top, bottom: rect.bottom };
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
    const choicesBox = choices?.parentElement;
    const inputBar = panel?.querySelector<HTMLElement>(".yt-bottom");
    const footer = transcript?.querySelector<HTMLElement>(".transcript-footer");
    const bubble = footer?.parentElement;
    const body = bubble?.querySelector<HTMLElement>(".bubble-content");
    const question = transcript?.querySelector<HTMLButtonElement>("[data-question-prefix]");
    const moreText = question ?? footer?.querySelector<HTMLButtonElement>(".transcript-more");
    const tail = footer?.querySelector<HTMLElement>(".transcript-tail");
    const moreReplies = panel?.querySelector<HTMLButtonElement>(".choices-more");
    const earlierReplies = panel?.querySelector<HTMLButtonElement>(".choices-earlier");
    if (!transcript || !panel || !conv.active || conv.introOpen) return;
    const portrait = window.matchMedia(PORTRAIT_PHONE);
    const sideways = window.matchMedia(SIDEWAYS_PHONE);
    if (question && conv.typing && !expandedTurn.current?.typing) expandedTurn.current = undefined;
    panel.toggleAttribute("data-partner-expanded", expandedTurn.current?.key === turnKey);
    let frame: number | undefined;
    let replyWindow: ReturnType<typeof snapCompleteRows>;
    let choicesEnd = { height: -1, atEnd: false };
    let scrollTimer: ReturnType<typeof setTimeout> | undefined;
    const hiddenWords = new Set<HTMLElement>();
    const observed = new Set<Element>();
    const place = (button: HTMLElement, box: HTMLElement, cut: number) => {
      const view = box.getBoundingClientRect(), parent = button.parentElement!;
      const origin = parent.getBoundingClientRect();
      button.style.left = `${view.left - origin.left - parent.clientLeft}px`;
      button.style.width = `${box.clientWidth}px`;
      button.style.top = `${Math.ceil(view.top - origin.top - parent.clientTop + cut)}px`;
    };
    const clip = (box: HTMLElement, window: ReturnType<typeof snapCompleteRows>) => {
      box.style.setProperty("--complete-row-top", `${window.top}px`);
      box.style.setProperty("--complete-row-bottom", `${Math.max(0, box.clientHeight - window.bottom)}px`);
      box.setAttribute("data-complete-rows", "");
    };
    const update = () => {
      for (const word of hiddenWords) word.removeAttribute("data-after-preview");
      hiddenWords.clear();
      const textRows = question ? [] : transcriptRows(transcript);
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
      if (!question) clip(transcript, textWindow);

      if (!ANSWER_PANEL_V2 && choices && moreReplies) {
        // A mic bar that grows (a second status line) must not push the end of the list out of view.
        if (browsing && choicesEnd.atEnd && choices.clientHeight !== choicesEnd.height) {
          choices.scrollTop = choices.scrollHeight - choices.clientHeight;
        }
        // In a compact panel, measure the available space even after pulling the bar up to the last whole reply.
        const shortBrowsing = browsing && panel.hasAttribute("data-short-turn") && !!inputBar;
        const extraRoom = shortBrowsing ? Math.max(0, Math.floor(window.innerHeight - inputBar.getBoundingClientRect().bottom)) : 0;
        const choiceHeight = Math.max(choices.clientHeight, Math.min(choices.scrollHeight, choices.clientHeight + extraRoom));
        const viewTop = choices.getBoundingClientRect().top + choices.clientTop;
        const replies = Array.from(choices.querySelectorAll<HTMLElement>(REPLY_ROWS));
        const rows = replies.map((reply) => {
          const rect = reply.getBoundingClientRect();
          return { top: rect.top - viewTop, bottom: rect.bottom - viewTop };
        });
        let earlierHeight = 0;
        if (earlierReplies) {
          place(earlierReplies, choices, 0);
          // A reply too tall to fit below the cue takes the top itself; the cue returns once it scrolls on.
          const tallAtTop = rows.some((r, index) => Math.abs(r.top - 4) <= 2
            && replyTarget(index, r, choiceHeight) === 4 && r.bottom <= choiceHeight);
          earlierReplies.hidden = !rows.some((r) => r.top < -1) || conv.phase !== "you"
            || choiceHeight < EARLIER_REPLY_HEIGHT + 44 || tallAtTop;
          if (!earlierReplies.hidden) earlierHeight = Math.max(EARLIER_REPLY_HEIGHT, earlierReplies.getBoundingClientRect().height);
        }
        const tail = browsing || earlierHeight ? replyTailSpace(choiceHeight, choices.scrollHeight,
          choices.scrollTop, rows, parseFloat(choices.style.getPropertyValue("--choices-tail-space")) || 0) : 0;
        if (choices.style.getPropertyValue("--choices-tail-space") !== `${tail}px`) {
          choices.style.setProperty("--choices-tail-space", `${tail}px`);
        }
        place(moreReplies, choices, 0);
        moreReplies.hidden = false;
        const available = Math.max(0, choiceHeight - earlierHeight);
        const cueHeight = Math.ceil(moreReplies.getBoundingClientRect().height);
        const snapped = snapCompleteRows(available,
          rows.map((r) => ({ top: r.top - earlierHeight, bottom: r.bottom - earlierHeight })),
          cueHeight, false, 0, true);
        replyWindow = { ...snapped, top: snapped.top + earlierHeight, bottom: snapped.bottom + earlierHeight };
        moreReplies.toggleAttribute("data-empty", replyWindow.complete === 0);
        // In the smallest keyboard viewport, give the scrollport to the reply itself.
        const completeWithoutCue = rows.some((row) => row.top >= earlierHeight && row.bottom <= choiceHeight);
        const nativeScroll = available < cueHeight || (!replyWindow.complete && (browsing || completeWithoutCue));
        moreReplies.hidden = nativeScroll || !replyWindow.more || !rows.length || conv.phase !== "you"
          || Math.ceil(replyWindow.bottom) + cueHeight > choiceHeight;
        const cueBottom = Math.ceil(replyWindow.bottom) + cueHeight;
        const snugHeight = shortBrowsing && !moreReplies.hidden ? `${cueBottom}px` : "";
        if (choicesBox?.style.getPropertyValue("--short-choice-limit") !== snugHeight) {
          choicesBox?.style.setProperty("--short-choice-limit", snugHeight);
        }
        let visibleWindow = rows.length && !nativeScroll ? replyWindow : { ...replyWindow, top: 0, bottom: choiceHeight };
        if (nativeScroll) {
          const units = Array.from(choices.querySelectorAll<HTMLElement>(".il > .u, .gx-btns, .rp-res"));
          if (units.length) {
            const complete = snapCompleteRows(available, units.map((unit) => {
              const rect = unit.getBoundingClientRect();
              return { top: rect.top - viewTop - earlierHeight, bottom: rect.bottom - viewTop - earlierHeight };
            }), 0, false, 0, true);
            visibleWindow = { ...complete, top: complete.top + earlierHeight, bottom: complete.bottom + earlierHeight };
          }
        }
        clip(choices, visibleWindow);
        place(moreReplies, choices, replyWindow.bottom);
        choicesEnd = { height: choices.clientHeight, atEnd: browsing && choices.scrollTop > 0
          && choices.scrollTop >= choices.scrollHeight - choices.clientHeight - 1 };
      }
      if (ANSWER_PANEL_V2) updateScrollHint();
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
    const resumeAnswer = () => {
      if (!expandedTurn.current) return;
      expandedTurn.current = undefined;
      panel.removeAttribute("data-partner-expanded");
      transcript.dispatchEvent(new Event("conversation-reading-change"));
    };
    const answerBar = question ? panel.querySelector(".yt-bottom") : null;
    const reanchorPickedReply = (event: Event) => {
      if (!(event as CustomEvent<{ picked?: boolean }>).detail?.picked) return;
      choicesEnd.atEnd = false;
      clearTimeout(scrollTimer);
    };
    const revealReplies = () => {
      if (!choices || !replyWindow) return;
      const empty = replyWindow.complete === 0;
      const replies = Array.from(choices.querySelectorAll<HTMLElement>(REPLY_ROWS));
      const next = empty ? replies[0] : replies.find((row) =>
        row.getBoundingClientRect().bottom - choices.getBoundingClientRect().top > replyWindow.bottom);
      transcript.dispatchEvent(new CustomEvent("conversation-show-choices", { detail: { first: empty } }));
      if (next) choices.scrollTo({
        top: Math.max(0, choices.scrollTop + next.getBoundingClientRect().top - choices.getBoundingClientRect().top
          - replyTarget(replies.indexOf(next), boxOf(next), choices.clientHeight)),
        behavior: "instant",
      });
      update();
    };
    const revealEarlier = () => {
      if (!choices) return;
      const replies = Array.from(choices.querySelectorAll<HTMLElement>(REPLY_ROWS));
      const viewTop = choices.getBoundingClientRect().top;
      const current = replies.findIndex((r) => r.getBoundingClientRect().top >= EARLIER_REPLY_HEIGHT + viewTop - 1);
      const index = Math.max(0, current - 1), previous = replies[index];
      if (previous) choices.scrollTo({
        top: Math.max(0, choices.scrollTop + previous.getBoundingClientRect().top - viewTop
          - replyTarget(index, boxOf(previous), choices.clientHeight)), behavior: "instant",
      });
      update();
    };
    const settleChoices = () => {
      clearTimeout(scrollTimer);
      if (!choices) return;
      update(); // The tail space decides where the list can end; measure it before choosing a resting place.
      const viewTop = choices.getBoundingClientRect().top + choices.clientTop;
      const rows = Array.from(choices.querySelectorAll<HTMLElement>(REPLY_ROWS), (r) => {
        const rect = r.getBoundingClientRect();
        return { top: rect.top - viewTop, bottom: rect.bottom - viewTop };
      });
      const top = replyScrollTop(choices.clientHeight, choices.scrollTop, rows, EARLIER_REPLY_HEIGHT,
        choices.scrollHeight - choices.clientHeight);
      if (Math.abs(top - choices.scrollTop) > 1) choices.scrollTo({ top, behavior: "instant" });
      update();
    };
    const scrollChoices = () => {
      update();
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(settleChoices, 80); // Fallback for browsers without scrollend.
    };
    const updateScrollHint = () => {
      if (!choices || !choicesBox) return;
      choicesBox.toggleAttribute("data-more-below", choices.scrollHeight - choices.scrollTop - choices.clientHeight > 8);
    };
    const observer = new ResizeObserver(afterLayout);
    observer.observe(transcript);
    if (choices) observer.observe(choices);
    const mutations = new MutationObserver(afterLayout);
    if (ANSWER_PANEL_V2) {
      mutations.observe(transcript, { childList: true, subtree: true });
      if (choices) mutations.observe(choices, { childList: true, subtree: true });
    } else mutations.observe(panel, { childList: true, subtree: true, characterData: true });
    transcript.addEventListener("scroll", update, { passive: true });
    choices?.addEventListener("scroll", ANSWER_PANEL_V2 ? updateScrollHint : scrollChoices, { passive: true });
    if (!ANSWER_PANEL_V2) choices?.addEventListener("scrollend", settleChoices);
    transcript.addEventListener("conversation-reading-change", afterLayout);
    if (!ANSWER_PANEL_V2) transcript.addEventListener("conversation-show-choices", reanchorPickedReply);
    moreText?.addEventListener("click", revealText);
    answerBar?.addEventListener("focusin", resumeAnswer);
    moreReplies?.addEventListener("click", revealReplies);
    earlierReplies?.addEventListener("click", revealEarlier);
    update();
    afterLayout();
    return () => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      clearTimeout(scrollTimer);
      observer.disconnect();
      mutations.disconnect();
      transcript.removeEventListener("scroll", update);
      choices?.removeEventListener("scroll", ANSWER_PANEL_V2 ? updateScrollHint : scrollChoices);
      choicesBox?.removeAttribute("data-more-below");
      choices?.removeEventListener("scrollend", settleChoices);
      transcript.removeEventListener("conversation-reading-change", afterLayout);
      if (!ANSWER_PANEL_V2) transcript.removeEventListener("conversation-show-choices", reanchorPickedReply);
      moreText?.removeEventListener("click", revealText);
      answerBar?.removeEventListener("focusin", resumeAnswer);
      moreReplies?.removeEventListener("click", revealReplies);
      earlierReplies?.removeEventListener("click", revealEarlier);
      for (const word of hiddenWords) word.removeAttribute("data-after-preview");
      choices?.style.removeProperty("--choices-tail-space");
      choicesBox?.style.removeProperty("--short-choice-limit");
      for (const box of [transcript, choices]) {
        box?.removeAttribute("data-complete-rows");
        box?.style.removeProperty("--complete-row-top");
        box?.style.removeProperty("--complete-row-bottom");
      }
      panel.removeAttribute("data-partner-expanded");
      body?.style.removeProperty("--partner-preview-bottom");
      if (footer) footer.hidden = true;
      if (tail) tail.hidden = true;
      if (moreReplies) moreReplies.hidden = true;
      if (earlierReplies) earlierReplies.hidden = true;
    };
  }, [ref, conv.active, conv.introOpen, conv.phase, conv.run, lastId,
    settings.lt, settings.ipa, settings.ltNatural, settings.sayLt, settings.sayIpa, settings.textSize, conv.typing]);
}
