import { useLayoutEffect, useRef, type RefObject } from "react";
import type { ConvUI } from "../state/store";
import { PORTRAIT_PHONE, SIDEWAYS_PHONE } from "../game/kit/miniGameFeel";

type SplitMeasurements = {
  viewportHeight: number;
  panelTop: number;
  panelBottom: number;
  headerHeight: number;
  headingHeight: number;
  inputHeight: number;
  turnHeight: number;
  transcriptPadding: number;
  portrait: boolean;
  previousHeight?: number;
  previousTop?: number;
};

/** Expand into the scene before capping, with a fixed heading, mic bar and scrollable choices. */
export function partnerConversationSplit(size: SplitMeasurements) {
  const sceneStrip = size.viewportHeight <= 700 ? 64 : 90;
  const normalPanelHeight = size.viewportHeight - size.panelTop - size.panelBottom;
  const maxPanelHeight = size.portrait
    ? size.viewportHeight - sceneStrip - size.panelBottom : normalPanelHeight;
  const choicesPeek = size.portrait ? 52 : 96;
  const reserved = size.headerHeight + size.headingHeight + size.inputHeight + choicesPeek + 1;
  const cap = Math.max(0, Math.floor(Math.min(maxPanelHeight * 0.6, maxPanelHeight - reserved)));
  const normalHeight = Math.round(normalPanelHeight * (size.portrait ? 0.24 : 0.28));
  const wanted = Math.max(normalHeight, Math.ceil(size.turnHeight + size.transcriptPadding), size.previousHeight ?? 0);
  const transcriptHeight = Math.min(cap, wanted);
  const panelTop = size.portrait ? Math.max(sceneStrip, Math.min(
    size.panelTop, size.previousTop ?? size.panelTop,
    Math.floor(size.viewportHeight - size.panelBottom - transcriptHeight - reserved),
  )) : size.panelTop;
  return { panelTop, transcriptHeight };
}

export function choiceTranscriptHeight(panelHeight: number, headerHeight: number, headingHeight: number,
  inputHeight: number, replyHeight: number, choicesPadding: number, readingHeight: number) {
  return Math.max(0, Math.min(readingHeight,
    Math.floor(panelHeight - headerHeight - headingHeight - inputHeight - replyHeight - choicesPadding - 1)));
}

export function usePartnerTurnSpace(ref: RefObject<HTMLDivElement | null>, conv: ConvUI) {
  const last = conv.transcript.at(-1);
  const partner = conv.transcript.findLast((line) => line.who === "npc");
  const turnKey = `${conv.run}:${partner?.id}`;
  const reading = useRef({ key: turnKey, released: false, height: 0, top: Infinity, choices: false });
  const previousHeard = useRef({ key: turnKey, heard: conv.mic.heard });

  useLayoutEffect(() => {
    const newTurn = reading.current.key !== turnKey;
    if (newTurn) reading.current = { key: turnKey, released: false, height: 0, top: Infinity, choices: false };
    const transcript = ref.current;
    const panel = transcript?.parentElement;
    const choices = panel?.querySelector<HTMLElement>(".yt-scroll");
    const input = panel?.querySelector<HTMLElement>(".yt-bottom");
    const header = panel?.querySelector<HTMLElement>(".convo-tools");
    const heading = panel?.querySelector<HTMLElement>(".yourturn > .yt-title");
    if (!transcript || !panel || !choices || !input || !header || !heading
      || !conv.active || conv.introOpen || last?.who !== "npc" || conv.phase === "ended") return;
    if (newTurn) transcript.removeAttribute("data-reading-position");
    const switchButton = heading.querySelector<HTMLButtonElement>(".yt-read-switch");
    const moreButton = panel.querySelector<HTMLButtonElement>(":scope > .transcript-more");

    const state = reading.current;
    const portrait = window.matchMedia(PORTRAIT_PHONE);
    const sideways = window.matchMedia(SIDEWAYS_PHONE);
    const root = document.documentElement;
    // Read the ordinary placement before applying reading styles. Subsequent measurements ignore our output.
    const panelStyle = getComputedStyle(panel);
    const normalTop = parseFloat(panelStyle.top);
    let revealFirst = true;
    let observedTurn: HTMLElement | undefined;
    const observedChoices = new Set<HTMLElement>();
    let frame: number | undefined;
    let knownChoicesTop = choices.scrollTop;
    const clear = () => {
      panel.removeAttribute("data-reading-turn");
      panel.removeAttribute("data-choice-reading");
      switchButton?.setAttribute("aria-expanded", "false");
      root.style.removeProperty("--conversation-reading-top");
      transcript.style.removeProperty("--partner-turn-height");
    };
    const release = () => {
      if (reading.current !== state) return;
      state.released = true;
      transcript.removeAttribute("data-reading-position");
      clear();
    };
    const measure = () => {
      if (reading.current !== state) return;
      if (sideways.matches || state.released || !panel.clientHeight) { clear(); return; }
      const turn = Array.from(transcript.querySelectorAll<HTMLElement>(":scope > .msg.npc")).at(-1);
      if (turn !== observedTurn) {
        if (observedTurn) observer.unobserve(observedTurn);
        if (turn) observer.observe(turn);
        observedTurn = turn;
      }
      if (!turn) return;
      const replies = Array.from(choices.querySelectorAll<HTMLElement>(".guide-examples:not(.guide-frames) .gx, .dym-opt, .hint-row"));
      for (const reply of observedChoices) {
        if (replies.includes(reply)) continue;
        observer.unobserve(reply);
        observedChoices.delete(reply);
      }
      for (const reply of replies) {
        if (observedChoices.has(reply)) continue;
        observer.observe(reply);
        observedChoices.add(reply);
      }
      // Apply the compact routine mic hint before measuring its stable height.
      if (portrait.matches && !root.style.getPropertyValue("--conversation-reading-top")) {
        root.style.setProperty("--conversation-reading-top", `${normalTop}px`);
      }
      if (!panel.hasAttribute("data-reading-turn")) panel.setAttribute("data-reading-turn", "");
      const style = getComputedStyle(transcript);
      const split = partnerConversationSplit({
        viewportHeight: window.innerHeight, panelTop: normalTop, panelBottom: parseFloat(getComputedStyle(panel).bottom),
        headerHeight: header.getBoundingClientRect().height,
        headingHeight: heading.getBoundingClientRect().height,
        inputHeight: input.getBoundingClientRect().height,
        turnHeight: turn.getBoundingClientRect().height,
        transcriptPadding: parseFloat(style.paddingTop) + parseFloat(style.paddingBottom),
        portrait: portrait.matches, previousHeight: state.height, previousTop: state.top,
      });
      state.height = Math.max(state.height, split.transcriptHeight);
      if (portrait.matches) {
        state.top = split.panelTop;
        const top = `${split.panelTop}px`;
        if (root.style.getPropertyValue("--conversation-reading-top") !== top) root.style.setProperty("--conversation-reading-top", top);
      } else root.style.removeProperty("--conversation-reading-top");
      panel.toggleAttribute("data-choice-reading", state.choices);
      switchButton?.setAttribute("aria-expanded", String(state.choices));
      const choicesStyle = getComputedStyle(choices);
      const replyHeight = Math.max(52, ...replies.map((reply) => reply.getBoundingClientRect().height));
      const activeHeight = state.choices ? choiceTranscriptHeight(
        window.innerHeight - parseFloat(getComputedStyle(panel).bottom) - split.panelTop,
        header.getBoundingClientRect().height, heading.getBoundingClientRect().height,
        input.getBoundingClientRect().height, replyHeight,
        parseFloat(choicesStyle.paddingTop) + parseFloat(choicesStyle.paddingBottom), split.transcriptHeight,
      ) : split.transcriptHeight;
      const height = `${activeHeight}px`;
      if (transcript.style.getPropertyValue("--partner-turn-height") !== height) {
        transcript.style.setProperty("--partner-turn-height", height);
      }
      const firstOption = replies[0];
      if (revealFirst && firstOption) {
        const option = firstOption.getBoundingClientRect();
        const view = choices.getBoundingClientRect();
        const visibleHeight = Math.min(option.height, Math.max(0, choices.clientHeight - 8));
        choices.scrollTop = Math.max(0, option.top - view.top + choices.scrollTop + visibleHeight - choices.clientHeight + 4);
        knownChoicesTop = choices.scrollTop;
        revealFirst = false;
      }
      knownChoicesTop = choices.scrollTop;
    };
    const afterLayout = () => {
      if (frame !== undefined) return;
      frame = requestAnimationFrame(() => { frame = undefined; measure(); });
    };
    const startAnswer = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const control = target.closest("button, input");
      if (control && !control.matches(".toggle, .guide-toggle, .hint-toggle, .yt-read-switch")) release();
    };
    const showChoices = () => {
      if (conv.phase !== "you" || sideways.matches || state.released || state.choices) return;
      transcript.setAttribute("data-reading-position", String(transcript.scrollTop));
      state.choices = true;
      revealFirst = false;
      measure();
      transcript.dispatchEvent(new Event("conversation-reading-change"));
    };
    const showTranscript = (event?: Event) => {
      if (!state.choices || state.released) return;
      event?.stopPropagation();
      state.choices = false;
      measure();
      transcript.scrollTop = Number(transcript.getAttribute("data-reading-position") ?? transcript.scrollTop);
      knownChoicesTop = choices.scrollTop;
      transcript.dispatchEvent(new Event("conversation-reading-change"));
    };
    const switchReading = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const control = target.closest("button");
      if (control && !control.matches(".yt-read-switch")) return;
      if (state.choices) showTranscript(); else showChoices();
    };
    const scrollChoices = () => {
      if (Math.abs(choices.scrollTop - knownChoicesTop) > 1) showChoices();
      knownChoicesTop = choices.scrollTop;
    };
    const keyAnswer = (event: KeyboardEvent) => {
      if (event.key !== " " && event.key !== "Enter") return;
      const target = event.target;
      if (target instanceof Element && target.closest("button, input, textarea, [contenteditable], .transcript, .convo-tools")) return;
      if (conv.phase === "you" && !event.altKey && !event.ctrlKey && !event.metaKey) release();
    };
    // Observe content and viewport sizes; browsing mode measures independently of transcript height.
    const observer = new ResizeObserver(afterLayout);
    for (const element of [header, heading, input]) observer.observe(element);
    const content = new MutationObserver(afterLayout);
    content.observe(transcript, { childList: true });
    content.observe(choices, { childList: true, subtree: true });
    measure();
    afterLayout();
    portrait.addEventListener("change", afterLayout);
    sideways.addEventListener("change", afterLayout);
    window.addEventListener("resize", afterLayout);
    window.visualViewport?.addEventListener("resize", afterLayout);
    window.addEventListener("keydown", keyAnswer);
    choices.parentElement?.addEventListener("click", startAnswer);
    choices.parentElement?.addEventListener("input", release);
    heading.addEventListener("click", switchReading);
    choices.addEventListener("scroll", scrollChoices, { passive: true });
    choices.addEventListener("wheel", showChoices, { passive: true });
    choices.addEventListener("touchmove", showChoices, { passive: true });
    transcript.addEventListener("click", showTranscript);
    moreButton?.addEventListener("click", showTranscript);
    return () => {
      observer.disconnect();
      content.disconnect();
      if (frame !== undefined) cancelAnimationFrame(frame);
      portrait.removeEventListener("change", afterLayout);
      sideways.removeEventListener("change", afterLayout);
      window.removeEventListener("resize", afterLayout);
      window.visualViewport?.removeEventListener("resize", afterLayout);
      window.removeEventListener("keydown", keyAnswer);
      choices.parentElement?.removeEventListener("click", startAnswer);
      choices.parentElement?.removeEventListener("input", release);
      heading.removeEventListener("click", switchReading);
      choices.removeEventListener("scroll", scrollChoices);
      choices.removeEventListener("wheel", showChoices);
      choices.removeEventListener("touchmove", showChoices);
      transcript.removeEventListener("click", showTranscript);
      moreButton?.removeEventListener("click", showTranscript);
      clear();
    };
  }, [ref, turnKey, last?.who, conv.active, conv.introOpen, conv.phase]);

  useLayoutEffect(() => {
    // Automatic listening leaves reading space in place until spoken input arrives.
    const changed = previousHeard.current.key === turnKey && previousHeard.current.heard !== conv.mic.heard;
    previousHeard.current = { key: turnKey, heard: conv.mic.heard };
    if (conv.phase === "you" && changed && conv.mic.heard) {
      reading.current.released = true;
      ref.current?.parentElement?.removeAttribute("data-reading-turn");
      ref.current?.parentElement?.removeAttribute("data-choice-reading");
      ref.current?.removeAttribute("data-reading-position");
      document.documentElement.style.removeProperty("--conversation-reading-top");
    }
  }, [ref, turnKey, conv.phase, conv.mic.heard]);
}
