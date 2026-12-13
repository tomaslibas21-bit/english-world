import { useLayoutEffect, useRef, type RefObject } from "react";
import type { ConvUI, Settings } from "../state/store";
import { SIDEWAYS_PHONE } from "../game/kit/miniGameFeel";

type TurnBounds = { top: number; height: number };

/** Keep a little context, or whole previous bubbles when their bounds are supplied. */
export function transcriptScrollTop(viewportHeight: number, contentHeight: number, turn?: TurnBounds, previous?: TurnBounds) {
  const bottom = Math.max(0, contentHeight - viewportHeight);
  if (!turn) return bottom;
  if (previous) {
    const wholeContextFits = turn.top + turn.height - previous.top <= viewportHeight;
    return Math.max(0, Math.min(bottom, Math.floor(wholeContextFits ? previous.top : turn.top)));
  }
  const context = Math.min(32, Math.max(0, viewportHeight - turn.height));
  const target = Math.floor(turn.top - context);
  const showEnd = Math.ceil(turn.top + turn.height - viewportHeight);
  // Fractional layout bounds can otherwise leave the last pixel below the viewport.
  return Math.max(0, Math.min(bottom, Math.floor(turn.top), Math.max(target, showEnd)));
}

export function transcriptTailSpace(viewportHeight: number, turn: TurnBounds, previous?: TurnBounds) {
  if (!previous) return 0;
  const together = turn.top + turn.height - previous.top;
  return Math.max(0, Math.ceil(viewportHeight - (together <= viewportHeight ? together : turn.height)));
}

export function useTranscriptScroll(
  ref: RefObject<HTMLDivElement | null>, conv: ConvUI, settings: Settings, instant = false,
) {
  const { run, introOpen, note, reveal } = conv;
  const { lt, ipa, ltNatural, textSize } = settings;
  const last = conv.transcript.at(-1);
  const lastId = last?.id;
  const partnerLast = last?.who === "npc";
  const ended = conv.phase === "ended";
  const glosses = `${lt}:${ipa}:${ltNatural}:${textSize}`;
  const previousGlosses = useRef(glosses);
  const partnerKey = `${run}:${conv.transcript.findLast((line) => line.who === "npc")?.id}`;
  const positionKey = useRef(partnerKey);

  useLayoutEffect(() => {
    const glossesChanged = previousGlosses.current !== glosses;
    previousGlosses.current = glosses;
    const transcript = ref.current;
    if (!transcript) return;
    if (positionKey.current !== partnerKey || !partnerLast) transcript.removeAttribute("data-reading-position");
    positionKey.current = partnerKey;
    const readingBox = transcript.parentElement;
    const container = readingBox?.classList?.contains("transcript-window") ? readingBox.parentElement : readingBox;
    if (glossesChanged && !container?.hasAttribute("data-choice-reading")) {
      transcript.removeAttribute("data-reading-position");
    }
    const answering = conv.phase === "you" && !!transcript.querySelector("[data-question-prefix]");
    const followPartner = answering || partnerLast || glossesChanged;
    let observedTurn: HTMLElement | undefined;
    let previousTarget: number | undefined;
    let frame: number | undefined;
    const position = () => {
      const sideways = typeof window !== "undefined" && window.matchMedia?.(SIDEWAYS_PHONE).matches;
      const browsing = container?.hasAttribute("data-choice-reading");
      if (!transcript.clientHeight || (browsing && !sideways && !answering)) return;
      // React can replace a single-line message with a grouped turn after the effect was installed.
      const turn = followPartner
        ? Array.from(transcript.querySelectorAll<HTMLElement>(":scope > .msg.npc")).at(-1) : undefined;
      if (turn !== observedTurn) {
        if (observedTurn) observer.unobserve(observedTurn);
        if (turn) observer.observe(turn);
        observedTurn = turn;
      }
      const panel = transcript.getBoundingClientRect();
      const bounds = turn?.getBoundingClientRect();
      const turnBounds = bounds && {
        top: bounds.top - panel.top - transcript.clientTop + transcript.scrollTop,
        height: bounds.height,
      };
      const sibling = turn?.previousElementSibling;
      const previousRect = sideways && !answering ? sibling?.getBoundingClientRect() : undefined;
      const previous = previousRect && {
        top: previousRect.top - panel.top - transcript.clientTop + transcript.scrollTop, height: previousRect.height,
      };
      const expanded = container?.hasAttribute("data-partner-expanded") && !browsing;
      const tail = turnBounds
        ? expanded ? Math.max(0, Math.ceil(transcript.clientHeight - turnBounds.height))
          : transcriptTailSpace(transcript.clientHeight, turnBounds, previous)
        : 0;
      transcript.toggleAttribute("data-whole-context", !!previous || !!expanded);
      const tailValue = `${tail}px`;
      if (transcript.style.getPropertyValue("--transcript-tail-space") !== tailValue) {
        transcript.style.setProperty("--transcript-tail-space", tailValue);
      }
      const saved = browsing || answering ? null : transcript.getAttribute("data-reading-position");
      const padding = answering ? parseFloat(getComputedStyle(transcript).paddingTop) : 0;
      const top = saved !== null ? Number(saved)
        : (answering || expanded) && turnBounds ? Math.max(0, Math.floor(turnBounds.top - padding))
          : transcriptScrollTop(transcript.clientHeight, transcript.scrollHeight, turnBounds, previous);
      // Layout can clamp an earlier write, even when the calculated target stays the same.
      if (turn ? Math.abs(transcript.scrollTop - top) >= 0.5 : top !== previousTarget) {
        previousTarget = top;
        transcript.scrollTo({ top, behavior: turn || instant || ended || saved !== null ? "instant" : "auto" });
      }
    };
    const afterLayout = () => {
      if (frame !== undefined) return;
      frame = requestAnimationFrame(() => {
        frame = undefined;
        position();
      });
    };
    const observer = new ResizeObserver(afterLayout);
    observer.observe(transcript);
    if (transcript.parentElement) observer.observe(transcript.parentElement);
    const content = new MutationObserver(afterLayout);
    content.observe(transcript, { childList: true });
    const onScroll = () => {
      if (transcript.hasAttribute("data-reading-position") && !container?.hasAttribute("data-choice-reading")) {
        transcript.setAttribute("data-reading-position", String(transcript.scrollTop));
      }
    };
    transcript.addEventListener("scroll", onScroll, { passive: true });
    transcript.addEventListener("conversation-reading-change", afterLayout);
    position();
    afterLayout();
    return () => {
      observer.disconnect();
      content.disconnect();
      transcript.removeEventListener("scroll", onScroll);
      transcript.removeEventListener("conversation-reading-change", afterLayout);
      transcript.removeAttribute("data-whole-context");
      transcript.style.removeProperty("--transcript-tail-space");
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, [ref, run, introOpen, note, reveal, lastId, partnerLast, glosses, instant, ended, conv.active, conv.phase, conv.typing, partnerKey]);
}
