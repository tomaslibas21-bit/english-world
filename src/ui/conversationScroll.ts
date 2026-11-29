import { useLayoutEffect, useRef, type RefObject } from "react";
import type { ConvUI, Settings } from "../state/store";

type TurnBounds = { top: number; height: number };

/** Keep up to 32px of context when the whole turn can fit. */
export function transcriptScrollTop(viewportHeight: number, contentHeight: number, turn?: TurnBounds) {
  const bottom = Math.max(0, contentHeight - viewportHeight);
  if (!turn) return bottom;
  const context = Math.min(32, Math.max(0, viewportHeight - turn.height));
  const target = Math.floor(turn.top - context);
  const showEnd = Math.ceil(turn.top + turn.height - viewportHeight);
  // Fractional layout bounds can otherwise leave the last pixel below the viewport.
  return Math.max(0, Math.min(bottom, Math.floor(turn.top), Math.max(target, showEnd)));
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

  useLayoutEffect(() => {
    const glossesChanged = previousGlosses.current !== glosses;
    previousGlosses.current = glosses;
    const transcript = ref.current;
    if (!transcript) return;
    const followPartner = partnerLast || glossesChanged;
    let observedTurn: HTMLElement | undefined;
    let previousTarget: number | undefined;
    let frame: number | undefined;
    const position = () => {
      if (!transcript.clientHeight) return;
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
      const top = transcriptScrollTop(transcript.clientHeight, transcript.scrollHeight, bounds && {
        top: bounds.top - panel.top - transcript.clientTop + transcript.scrollTop,
        height: bounds.height,
      });
      // Layout can clamp an earlier write, even when the calculated target stays the same.
      if (turn ? Math.abs(transcript.scrollTop - top) < 0.5 : top === previousTarget) return;
      previousTarget = top;
      transcript.scrollTo({ top, behavior: turn || instant || ended ? "instant" : "auto" });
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
    position();
    afterLayout();
    return () => {
      observer.disconnect();
      content.disconnect();
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, [ref, run, introOpen, note, reveal, lastId, partnerLast, glosses, instant, ended, conv.active, conv.phase]);
}
