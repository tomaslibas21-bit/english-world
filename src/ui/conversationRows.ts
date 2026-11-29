import { useLayoutEffect, type RefObject } from "react";
import type { ConvUI, Settings } from "../state/store";

export type ReadingRow = { top: number; bottom: number };

/** Words on the same visual line form one row, including the tallest IPA/gloss stack. */
export function snapCompleteRows(height: number, boxes: ReadingRow[], controlHeight = 44, forceControl = false) {
  const rows: ReadingRow[] = [];
  for (const box of boxes.filter((r) => Number.isFinite(r.top) && r.bottom > r.top).sort((a, b) => a.top - b.top)) {
    const previous = rows.at(-1);
    if (previous && box.top < previous.bottom - 0.5) previous.bottom = Math.max(previous.bottom, box.bottom);
    else rows.push({ ...box });
  }
  const inView = rows.filter((r) => r.top >= 0 && r.bottom <= height);
  const more = forceControl || rows.some((r) => r.bottom > height) || (!!rows.length && !inView.length);
  const limit = Math.max(0, height - (more ? controlHeight : 0));
  const complete = rows.filter((r) => r.top >= 0 && r.bottom <= limit);
  const partialTop = rows.find((r) => r.top < 0 && r.bottom > 0);
  const top = Math.min(height, Math.ceil(partialTop?.bottom ?? 0));
  const bottom = more ? complete.at(-1)?.bottom ?? 0 : height;
  return { top: Math.min(top, bottom), bottom, complete: complete.length, more, rows };
}

export const REPLY_ROWS = ".guide-examples .gx, .dym-opt, .hint-row";

function transcriptRows(box: HTMLElement): ReadingRow[] {
  const top = box.getBoundingClientRect().top + box.clientTop;
  const rows: ReadingRow[] = [];
  for (const unit of box.querySelectorAll<HTMLElement>(".il > .u")) {
    // Inline/plain text can wrap inside a unit. Flex units include English, IPA and gloss together.
    for (const rect of unit.getClientRects()) rows.push({ top: rect.top - top, bottom: rect.bottom - top });
  }
  for (const block of box.querySelectorAll<HTMLElement>(".msg .meta, .nat, .msg.you .bubble, .msg.note .bubble")) {
    const rect = block.getBoundingClientRect();
    rows.push({ top: rect.top - top, bottom: rect.bottom - top });
  }
  return rows;
}

/** Clip paint, never layout: changing the row boundary cannot feed back into the split's measurements. */
export function useConversationRows(ref: RefObject<HTMLDivElement | null>, conv: ConvUI, settings: Settings) {
  const lastId = conv.transcript.at(-1)?.id;
  useLayoutEffect(() => {
    const transcript = ref.current;
    const panel = transcript?.parentElement;
    const choices = panel?.querySelector<HTMLElement>(".yt-scroll");
    const moreText = panel?.querySelector<HTMLButtonElement>(":scope > .transcript-more");
    const moreReplies = panel?.querySelector<HTMLButtonElement>(".choices-more");
    if (!transcript || !panel || !conv.active || conv.introOpen || !moreText) return;
    let frame: number | undefined;
    let textWindow: ReturnType<typeof snapCompleteRows>;
    let replyWindow: ReturnType<typeof snapCompleteRows>;
    const observed = new Set<Element>();
    const place = (button: HTMLElement, box: HTMLElement, cut: number) => {
      const view = box.getBoundingClientRect(), parent = button.parentElement!;
      const origin = parent.getBoundingClientRect();
      button.style.left = `${view.left - origin.left - parent.clientLeft}px`;
      button.style.width = `${box.clientWidth}px`;
      button.style.top = `${view.top - origin.top - parent.clientTop + cut}px`;
    };
    const clip = (box: HTMLElement, window: ReturnType<typeof snapCompleteRows>) => {
      box.style.setProperty("--complete-row-top", `${window.top}px`);
      box.style.setProperty("--complete-row-bottom", `${Math.max(0, box.clientHeight - window.bottom)}px`);
      box.setAttribute("data-complete-rows", "");
    };
    const update = () => {
      const textRows = transcriptRows(transcript);
      const browsing = panel.hasAttribute("data-choice-reading");
      // An absolute, full-width control has its own reserved row; it never covers the last visible gloss.
      place(moreText, transcript, 0);
      moreText.hidden = false;
      textWindow = snapCompleteRows(transcript.clientHeight, textRows,
        Math.max(44, moreText.getBoundingClientRect().height), browsing);
      moreText.hidden = !textWindow.more || !transcript.clientHeight;
      clip(transcript, textWindow);
      place(moreText, transcript, textWindow.bottom);

      if (choices && moreReplies) {
        const viewTop = choices.getBoundingClientRect().top + choices.clientTop;
        const replies = Array.from(choices.querySelectorAll<HTMLElement>(REPLY_ROWS));
        const rows = replies.map((reply) => {
          const rect = reply.getBoundingClientRect();
          return { top: rect.top - viewTop, bottom: rect.bottom - viewTop };
        });
        place(moreReplies, choices, 0);
        moreReplies.hidden = false;
        replyWindow = snapCompleteRows(choices.clientHeight, rows, Math.max(44, moreReplies.getBoundingClientRect().height));
        moreReplies.toggleAttribute("data-empty", replyWindow.complete === 0);
        moreReplies.hidden = !replyWindow.more || !rows.length || conv.phase !== "you";
        clip(choices, rows.length ? replyWindow : { ...replyWindow, top: 0, bottom: choices.clientHeight });
        place(moreReplies, choices, replyWindow.bottom);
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
      if (panel.hasAttribute("data-choice-reading")) {
        transcript.dispatchEvent(new Event("conversation-show-transcript"));
      } else {
        // Start the next page at a whole row, without skipping any hidden words.
        const next = textWindow.rows.find((row) => row.bottom > textWindow.bottom && row.top >= 0);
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
        top: Math.max(0, choices.scrollTop + next.getBoundingClientRect().top - choices.getBoundingClientRect().top - 4),
        behavior: "instant",
      });
      update();
    };
    const observer = new ResizeObserver(afterLayout);
    observer.observe(transcript);
    if (choices) observer.observe(choices);
    const mutations = new MutationObserver(afterLayout);
    mutations.observe(panel, { childList: true, subtree: true, characterData: true });
    transcript.addEventListener("scroll", update, { passive: true });
    choices?.addEventListener("scroll", update, { passive: true });
    transcript.addEventListener("conversation-reading-change", afterLayout);
    moreText.addEventListener("click", revealText);
    moreReplies?.addEventListener("click", revealReplies);
    update();
    afterLayout();
    return () => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      observer.disconnect();
      mutations.disconnect();
      transcript.removeEventListener("scroll", update);
      choices?.removeEventListener("scroll", update);
      transcript.removeEventListener("conversation-reading-change", afterLayout);
      moreText.removeEventListener("click", revealText);
      moreReplies?.removeEventListener("click", revealReplies);
      for (const box of [transcript, choices]) {
        box?.removeAttribute("data-complete-rows");
        box?.style.removeProperty("--complete-row-top");
        box?.style.removeProperty("--complete-row-bottom");
      }
      moreText.hidden = true;
      if (moreReplies) moreReplies.hidden = true;
    };
  }, [ref, conv.active, conv.introOpen, conv.phase, conv.run, lastId,
    settings.lt, settings.ipa, settings.ltNatural, settings.sayLt, settings.sayIpa, settings.textSize]);
}
