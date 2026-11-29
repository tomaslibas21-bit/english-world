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
  const sceneStrip = 90;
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

export function usePartnerTurnSpace(ref: RefObject<HTMLDivElement | null>, conv: ConvUI) {
  const last = conv.transcript.at(-1);
  const partner = conv.transcript.findLast((line) => line.who === "npc");
  const turnKey = `${conv.run}:${partner?.id}`;
  const reading = useRef({ key: turnKey, released: false, height: 0, top: Infinity });
  const previousHeard = useRef({ key: turnKey, heard: conv.mic.heard });

  useLayoutEffect(() => {
    if (reading.current.key !== turnKey) reading.current = { key: turnKey, released: false, height: 0, top: Infinity };
    const transcript = ref.current;
    const panel = transcript?.parentElement;
    const choices = panel?.querySelector<HTMLElement>(".yt-scroll");
    const input = panel?.querySelector<HTMLElement>(".yt-bottom");
    const header = panel?.querySelector<HTMLElement>(".convo-tools");
    const heading = panel?.querySelector<HTMLElement>(".yourturn > .yt-title");
    if (!transcript || !panel || !choices || !input || !header || !heading
      || !conv.active || conv.introOpen || last?.who !== "npc" || conv.phase === "ended") return;

    const state = reading.current;
    const portrait = window.matchMedia(PORTRAIT_PHONE);
    const sideways = window.matchMedia(SIDEWAYS_PHONE);
    const root = document.documentElement;
    // Read the ordinary placement before applying reading styles. Subsequent measurements ignore our output.
    const panelStyle = getComputedStyle(panel);
    const normalTop = parseFloat(panelStyle.top);
    const firstOption = choices.querySelector<HTMLElement>(".guide-examples .gx, .dym-opt, .hint-row");
    let revealFirst = true;
    let observedTurn: HTMLElement | undefined;
    let frame: number | undefined;
    const clear = () => {
      panel.removeAttribute("data-reading-turn");
      root.style.removeProperty("--conversation-reading-top");
      transcript.style.removeProperty("--partner-turn-height");
    };
    const release = () => {
      if (reading.current !== state) return;
      state.released = true;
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
      const height = `${split.transcriptHeight}px`;
      if (transcript.style.getPropertyValue("--partner-turn-height") !== height) {
        transcript.style.setProperty("--partner-turn-height", height);
      }
      if (revealFirst && firstOption) {
        const option = firstOption.getBoundingClientRect();
        const view = choices.getBoundingClientRect();
        const visibleHeight = Math.min(option.height, Math.max(0, choices.clientHeight - 8));
        choices.scrollTop = Math.max(0, option.top - view.top + choices.scrollTop + visibleHeight - choices.clientHeight + 4);
        revealFirst = false;
      }
    };
    const afterLayout = () => {
      if (frame !== undefined) return;
      frame = requestAnimationFrame(() => { frame = undefined; measure(); });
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
    // Only independent content and viewport sizes affect the split. Choice scrolling has no sizing handler.
    const observer = new ResizeObserver(afterLayout);
    for (const element of [header, heading, input]) observer.observe(element);
    const content = new MutationObserver(afterLayout);
    content.observe(transcript, { childList: true });
    measure();
    afterLayout();
    portrait.addEventListener("change", afterLayout);
    sideways.addEventListener("change", afterLayout);
    window.addEventListener("resize", afterLayout);
    window.visualViewport?.addEventListener("resize", afterLayout);
    window.addEventListener("keydown", keyAnswer);
    choices.parentElement?.addEventListener("click", startAnswer);
    choices.parentElement?.addEventListener("input", release);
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
      document.documentElement.style.removeProperty("--conversation-reading-top");
    }
  }, [ref, turnKey, conv.phase, conv.mic.heard]);
}
