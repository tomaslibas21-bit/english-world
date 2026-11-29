import { useLayoutEffect, useRef, type RefObject } from "react";
import type { ConvUI, Settings } from "../state/store";
import type { Sentence } from "../convo/compose";
import { PORTRAIT_PHONE } from "../game/kit/miniGameFeel";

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

function boxOf(element: HTMLElement): ReadingRow {
  const rect = element.getBoundingClientRect();
  return { top: rect.top, bottom: rect.bottom };
}

function transcriptRows(box: HTMLElement): (ReadingRow & { unit?: HTMLElement })[] {
  const top = box.getBoundingClientRect().top + box.clientTop;
  const rows: (ReadingRow & { unit?: HTMLElement })[] = [];
  for (const unit of box.querySelectorAll<HTMLElement>(".il > .u")) {
    // Inline/plain text can wrap inside a unit. Flex units include English, IPA and gloss together.
    const rects = Array.from(unit.getClientRects());
    const word = unit.querySelector(".en")?.firstChild?.textContent ?? "";
    for (const [index, rect] of rects.entries()) rows.push({ top: rect.top - top, bottom: rect.bottom - top,
      sentenceEnd: index === rects.length - 1 && endsSentence(word), unit });
  }
  for (const block of box.querySelectorAll<HTMLElement>(".msg .meta, .nat, .msg.you .bubble, .msg.note .bubble")) {
    const rect = block.getBoundingClientRect();
    rows.push({ top: rect.top - top, bottom: rect.bottom - top });
  }
  return rows;
}

/** Clip paint, never layout: changing the row boundary cannot feed back into the split's measurements. */
export function useConversationRows(ref: RefObject<HTMLDivElement | null>, conv: ConvUI, settings: Settings,
  moreTextLabel?: (hiddenSentences: number) => string) {
  const lastId = conv.transcript.at(-1)?.id;
  const label = useRef(moreTextLabel);
  label.current = moreTextLabel;
  useLayoutEffect(() => {
    const transcript = ref.current;
    const readingBox = transcript?.parentElement;
    const panel = readingBox?.classList?.contains("transcript-window") ? readingBox.parentElement : readingBox;
    const choices = panel?.querySelector<HTMLElement>(".yt-scroll");
    const moreText = readingBox?.querySelector<HTMLButtonElement>(":scope > .transcript-more");
    const tail = readingBox?.querySelector<HTMLElement>(":scope > .transcript-tail");
    const moreReplies = panel?.querySelector<HTMLButtonElement>(".choices-more");
    const earlierReplies = panel?.querySelector<HTMLButtonElement>(".choices-earlier");
    if (!transcript || !panel || !conv.active || conv.introOpen || !moreText) return;
    let frame: number | undefined;
    let textWindow: ReturnType<typeof snapCompleteRows>;
    let replyWindow: ReturnType<typeof snapCompleteRows>;
    let openedText = false;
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
      const textRows = transcriptRows(transcript);
      const browsing = panel.hasAttribute("data-choice-reading");
      // An absolute, full-width control has its own reserved row; it never covers the last visible gloss.
      place(moreText, transcript, 0);
      moreText.hidden = false;
      textWindow = snapCompleteRows(transcript.clientHeight, textRows,
        Math.max(44, moreText.getBoundingClientRect().height), browsing,
        // On a phone the folded excerpt ends at the last complete sentence in view, never mid-sentence
        // (the question being answered is shown again below the cue).
        !openedText && window.matchMedia(PORTRAIT_PHONE).matches ? Number.POSITIVE_INFINITY : 0);
      if (textWindow.sentenceEndIndex !== undefined) {
        for (const row of textRows.slice(textWindow.sentenceEndIndex + 1)) {
          if (row.unit && row.top < textWindow.bottom) {
            row.unit.setAttribute("data-after-preview", "");
            hiddenWords.add(row.unit);
          }
        }
      }
      // The excerpt replaces the last sentence in the preview. The full turn stays in the transcript
      // for expansion and replay. Reserve both cue rows before painting any of the transcript.
      const lastTurn = Array.from(transcript.querySelectorAll<HTMLElement>(":scope > .msg.npc")).at(-1);
      const lastUnits = lastTurn && Array.from(lastTurn.querySelectorAll<HTMLElement>(".il")).at(-1);
      const sentenceUnits = lastUnits ? Array.from(lastUnits.querySelectorAll<HTMLElement>(":scope > .u")) : [];
      let excerptStart = 0;
      for (let i = 0; i < sentenceUnits.length - 1; i++) {
        if (endsSentence(sentenceUnits[i].querySelector(".en")?.firstChild?.textContent ?? "")) excerptStart = i + 1;
      }
      const excerpt = new Set(sentenceUnits.slice(excerptStart));
      const controlHeight = Math.ceil(moreText.getBoundingClientRect().height);
      const showTail = !!tail && textWindow.more && !openedText && sentenceUnits.length > 0
        && transcript.clientHeight >= controlHeight + 44;
      if (tail) {
        tail.hidden = !showTail;
        if (showTail) {
          for (const unit of excerpt) {
            unit.setAttribute("data-after-preview", "");
            hiddenWords.add(unit);
          }
          place(tail, transcript, 0);
          tail.style.maxHeight = `${Math.max(0, transcript.clientHeight - controlHeight)}px`;
          const height = Math.ceil(tail.getBoundingClientRect().height);
          const excerptTop = Math.floor(textRows.find((row) => row.unit && excerpt.has(row.unit))?.top ?? Infinity);
          const previewHeight = Math.max(0, Math.min(transcript.clientHeight - controlHeight - height, excerptTop));
          textWindow = snapCompleteRows(previewHeight, textRows, 0, true);
          place(tail, transcript, Math.ceil(textWindow.bottom) + controlHeight);
        }
      }
      moreText.hidden = !textWindow.more || transcript.clientHeight < controlHeight;
      if (!moreText.hidden && label.current) {
        // Say how much is still to read: sentences with any word below the window or held back after the preview.
        const viewTop = transcript.getBoundingClientRect().top + transcript.clientTop;
        const lines = Array.from(transcript.querySelectorAll<HTMLElement>(".il"), (line) =>
          Array.from(line.querySelectorAll<HTMLElement>(":scope > .u"), (unit) => ({
            word: unit.querySelector(".en")?.firstChild?.textContent ?? "",
            hidden: unit.hasAttribute("data-after-preview")
              || Array.from(unit.getClientRects()).some((rect) => rect.bottom - viewTop > textWindow.bottom + 0.5),
          })));
        if (showTail) for (const unit of lines.at(-1)?.slice(excerptStart) ?? []) unit.hidden = false;
        const text = label.current(hiddenSentences(lines));
        if (moreText.textContent !== text) moreText.textContent = text;
      }
      clip(transcript, textWindow);
      place(moreText, transcript, textWindow.bottom);

      if (choices && moreReplies) {
        // A mic bar that grows (a second status line) must not push the end of the list out of view.
        if (browsing && choicesEnd.atEnd && choices.clientHeight !== choicesEnd.height) {
          choices.scrollTop = choices.scrollHeight - choices.clientHeight;
        }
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
            && replyTarget(index, r, choices.clientHeight) === 4 && r.bottom <= choices.clientHeight);
          earlierReplies.hidden = !rows.some((r) => r.top < -1) || conv.phase !== "you"
            || choices.clientHeight < EARLIER_REPLY_HEIGHT + 44 || tallAtTop;
          if (!earlierReplies.hidden) earlierHeight = Math.max(EARLIER_REPLY_HEIGHT, earlierReplies.getBoundingClientRect().height);
        }
        const tail = browsing || earlierHeight ? replyTailSpace(choices.clientHeight, choices.scrollHeight,
          choices.scrollTop, rows, parseFloat(choices.style.getPropertyValue("--choices-tail-space")) || 0) : 0;
        if (choices.style.getPropertyValue("--choices-tail-space") !== `${tail}px`) {
          choices.style.setProperty("--choices-tail-space", `${tail}px`);
        }
        place(moreReplies, choices, 0);
        moreReplies.hidden = false;
        const available = Math.max(0, choices.clientHeight - earlierHeight);
        const cueHeight = Math.ceil(moreReplies.getBoundingClientRect().height);
        const snapped = snapCompleteRows(available,
          rows.map((r) => ({ top: r.top - earlierHeight, bottom: r.bottom - earlierHeight })),
          cueHeight, false, 0, true);
        replyWindow = { ...snapped, top: snapped.top + earlierHeight, bottom: snapped.bottom + earlierHeight };
        moreReplies.toggleAttribute("data-empty", replyWindow.complete === 0);
        // In the smallest keyboard viewport, give the scrollport to the reply itself.
        const completeWithoutCue = rows.some((row) => row.top >= earlierHeight && row.bottom <= choices.clientHeight);
        const nativeScroll = available < cueHeight || (!replyWindow.complete && (browsing || completeWithoutCue));
        moreReplies.hidden = nativeScroll || !replyWindow.more || !rows.length || conv.phase !== "you"
          || Math.ceil(replyWindow.bottom) + cueHeight > choices.clientHeight;
        clip(choices, rows.length && !nativeScroll ? replyWindow : { ...replyWindow, top: 0, bottom: choices.clientHeight });
        place(moreReplies, choices, replyWindow.bottom);
        choicesEnd = { height: choices.clientHeight, atEnd: browsing && choices.scrollTop > 0
          && choices.scrollTop >= choices.scrollHeight - choices.clientHeight - 1 };
      }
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
    const revealText = () => {
      const sentenceRow = textWindow.sentenceEndIndex !== undefined ? textWindow.rows.find((r) => r.bottom === textWindow.bottom) : undefined;
      openedText = true;
      if (panel.hasAttribute("data-choice-reading")) {
        transcript.dispatchEvent(new Event("conversation-show-transcript"));
      } else {
        // Start the next page at a whole row, without skipping any hidden words.
        const next = sentenceRow ?? textWindow.rows.find((row) => row.bottom > textWindow.bottom && row.top >= 0);
        if (next) transcript.scrollTo({ top: transcript.scrollTop + next.top, behavior: "instant" });
      }
      update();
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
    const observer = new ResizeObserver(afterLayout);
    observer.observe(transcript);
    if (choices) observer.observe(choices);
    const mutations = new MutationObserver(afterLayout);
    mutations.observe(panel, { childList: true, subtree: true, characterData: true });
    transcript.addEventListener("scroll", update, { passive: true });
    choices?.addEventListener("scroll", scrollChoices, { passive: true });
    choices?.addEventListener("scrollend", settleChoices);
    transcript.addEventListener("conversation-reading-change", afterLayout);
    moreText.addEventListener("click", revealText);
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
      choices?.removeEventListener("scroll", scrollChoices);
      choices?.removeEventListener("scrollend", settleChoices);
      transcript.removeEventListener("conversation-reading-change", afterLayout);
      moreText.removeEventListener("click", revealText);
      moreReplies?.removeEventListener("click", revealReplies);
      earlierReplies?.removeEventListener("click", revealEarlier);
      for (const word of hiddenWords) word.removeAttribute("data-after-preview");
      choices?.style.removeProperty("--choices-tail-space");
      for (const box of [transcript, choices]) {
        box?.removeAttribute("data-complete-rows");
        box?.style.removeProperty("--complete-row-top");
        box?.style.removeProperty("--complete-row-bottom");
      }
      moreText.hidden = true;
      if (tail) tail.hidden = true;
      if (moreReplies) moreReplies.hidden = true;
      if (earlierReplies) earlierReplies.hidden = true;
    };
  }, [ref, conv.active, conv.introOpen, conv.phase, conv.run, lastId,
    settings.lt, settings.ipa, settings.ltNatural, settings.sayLt, settings.sayIpa, settings.textSize, conv.typing]);
}
