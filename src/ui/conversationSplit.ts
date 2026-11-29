import { useLayoutEffect, useRef, type RefObject } from "react";
import type { ConvUI } from "../state/store";
import { PORTRAIT_PHONE } from "../game/kit/miniGameFeel";

type SplitMeasurements = {
  panelHeight: number;
  viewportHeight: number;
  headerHeight: number;
  inputHeight: number;
  turnHeight: number;
  transcriptPadding: number;
  normalHeight: number;
};

/** Leave room for the mic bar and the beginning of the scrollable answers. */
export function partnerTranscriptHeight(size: SplitMeasurements) {
  const cap = Math.max(0, Math.floor(Math.min(
    size.panelHeight * 0.55,
    size.viewportHeight * 0.45,
    size.panelHeight - size.headerHeight - size.inputHeight - 72,
  )));
  return Math.min(cap, Math.max(size.normalHeight, Math.ceil(size.turnHeight + size.transcriptPadding)));
}

export function usePartnerTurnSpace(ref: RefObject<HTMLDivElement | null>, conv: ConvUI) {
  const last = conv.transcript.at(-1);
  const turnKey = `${conv.run}:${last?.id}`;
  const reading = useRef({ key: turnKey, released: false });
  const previousHeard = useRef(conv.mic.heard);

  useLayoutEffect(() => {
    const transcript = ref.current;
    const panel = transcript?.parentElement;
    const answers = panel?.querySelector<HTMLElement>(".yt-scroll");
    const input = panel?.querySelector<HTMLElement>(".yt-bottom");
    const header = panel?.querySelector<HTMLElement>(".convo-tools");
    const turn = Array.from(transcript?.querySelectorAll<HTMLElement>(":scope > .msg.npc") ?? []).at(-1);
    if (!transcript || !panel || !answers || !input || !header || !turn
      || !conv.active || conv.introOpen || last?.who !== "npc" || conv.phase === "ended") return;

    if (reading.current.key !== turnKey) reading.current = { key: turnKey, released: false };
    const state = reading.current;
    const portrait = window.matchMedia(PORTRAIT_PHONE);
    // Capture the ordinary split once, before applying the reading height. It never depends on our output.
    const normalRatio = panel.clientHeight ? transcript.getBoundingClientRect().height / panel.clientHeight : 0.24;
    const firstOption = answers.querySelector<HTMLElement>(".guide-examples .gx, .dym-opt, .hint-row");
    let optionsTop = answers.scrollTop;
    const clear = () => {
      panel.removeAttribute("data-reading-turn");
      transcript.style.removeProperty("--partner-turn-height");
    };
    const release = () => {
      state.released = true;
      clear();
    };
    const measure = () => {
      if (!portrait.matches || state.released || !panel.clientHeight || panel.hasAttribute("data-keyboard")) { clear(); return; }
      const style = getComputedStyle(transcript);
      const height = partnerTranscriptHeight({
        panelHeight: panel.clientHeight,
        viewportHeight: window.innerHeight,
        headerHeight: header.getBoundingClientRect().height,
        inputHeight: input.getBoundingClientRect().height + 1,
        turnHeight: turn.getBoundingClientRect().height,
        transcriptPadding: parseFloat(style.paddingTop) + parseFloat(style.paddingBottom),
        normalHeight: Math.round(normalRatio * panel.clientHeight),
      });
      const value = `${height}px`;
      if (transcript.style.getPropertyValue("--partner-turn-height") !== value) {
        transcript.style.setProperty("--partner-turn-height", value);
      }
      if (!panel.hasAttribute("data-reading-turn")) panel.setAttribute("data-reading-turn", "");
      if (firstOption) {
        // A small answer viewport can begin at the first model, keeping its text and controls in view.
        const option = firstOption.getBoundingClientRect();
        const view = answers.getBoundingClientRect();
        const visibleHeight = Math.min(option.height, Math.max(0, answers.clientHeight - 8));
        optionsTop = Math.max(0, option.top - view.top + answers.scrollTop + visibleHeight - answers.clientHeight + 4);
        answers.scrollTop = optionsTop;
        optionsTop = answers.scrollTop;
      }
    };
    const scrollAnswers = () => {
      if (Math.abs(answers.scrollTop - optionsTop) > 1) release();
    };
    const startAnswer = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const control = target.closest("button, input");
      if (control && !control.matches(".toggle, .guide-toggle, .hint-toggle")) release();
    };
    const keyAnswer = (event: KeyboardEvent) => {
      if (event.key !== " " && event.key !== "Enter") return;
      const target = event.target;
      if (target instanceof Element && target.closest("button, input, textarea, [contenteditable], .transcript, .convo-tools")) return;
      if (conv.phase === "you" && !event.altKey && !event.ctrlKey && !event.metaKey) release();
    };
    measure();
    // Observe only sizes independent of the split, so changing transcript height cannot feed back into sizing.
    const observer = new ResizeObserver(measure);
    for (const element of [panel, header, input, turn, firstOption]) if (element) observer.observe(element);
    portrait.addEventListener("change", measure);
    window.addEventListener("resize", measure);
    window.addEventListener("keydown", keyAnswer);
    answers.addEventListener("scroll", scrollAnswers);
    answers.parentElement?.addEventListener("click", startAnswer);
    answers.parentElement?.addEventListener("input", release);
    return () => {
      observer.disconnect();
      portrait.removeEventListener("change", measure);
      window.removeEventListener("resize", measure);
      window.removeEventListener("keydown", keyAnswer);
      answers.removeEventListener("scroll", scrollAnswers);
      answers.parentElement?.removeEventListener("click", startAnswer);
      answers.parentElement?.removeEventListener("input", release);
      clear();
    };
  }, [ref, turnKey, last?.who, conv.active, conv.introOpen, conv.phase]);

  useLayoutEffect(() => {
    // Automatic listening can start while the player is still reading. Spoken input starts the answer.
    const changed = previousHeard.current !== conv.mic.heard;
    previousHeard.current = conv.mic.heard;
    if (conv.phase === "you" && changed && conv.mic.heard) {
      reading.current.released = true;
      ref.current?.parentElement?.removeAttribute("data-reading-turn");
    }
  }, [ref, conv.phase, conv.mic.heard]);
}
