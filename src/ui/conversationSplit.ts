import { useLayoutEffect, useRef, type RefObject } from "react";
import type { ConvUI } from "../state/store";
import { PORTRAIT_PHONE, SIDEWAYS_PHONE } from "../game/kit/miniGameFeel";
import { EARLIER_REPLY_HEIGHT, REPLY_ROWS } from "./conversationRows";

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
  replySpace?: number;
  expanded?: boolean;
  keyboardOpen?: boolean;
  typing?: boolean;
  previousHeight?: number;
  previousTop?: number;
};

/** Expand into the scene before capping, with a fixed heading, mic bar and scrollable choices. */
export function partnerConversationSplit(size: SplitMeasurements) {
  const sceneStrip = size.keyboardOpen ? 0 : size.viewportHeight <= 700 ? 64 : 90;
  const normalPanelHeight = size.viewportHeight - size.panelTop - size.panelBottom;
  const maxPanelHeight = size.portrait
    ? size.viewportHeight - sceneStrip - size.panelBottom : normalPanelHeight;
  const typing = size.keyboardOpen && size.typing;
  const choicesPeek = typing ? 0 : size.expanded ? 44 : size.portrait ? 52 : 96;
  const reserved = size.headerHeight + size.headingHeight + size.inputHeight + Math.max(choicesPeek, size.replySpace ?? 0) + 1;
  const cap = Math.max(0, Math.floor(Math.min(size.expanded || typing ? maxPanelHeight : maxPanelHeight * 0.6, maxPanelHeight - reserved)));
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
  inputHeight: number, replyHeight: number, choicesPadding: number, readingHeight: number, controlHeight = 44 + EARLIER_REPLY_HEIGHT) {
  return Math.max(Math.min(44, readingHeight), Math.min(readingHeight,
    Math.floor(panelHeight - headerHeight - headingHeight - inputHeight - replyHeight - choicesPadding - controlHeight - 1)));
}

export function usePartnerTurnSpace(ref: RefObject<HTMLDivElement | null>, conv: ConvUI) {
  const last = conv.transcript.at(-1);
  const partner = conv.transcript.findLast((line) => line.who === "npc");
  const turnKey = `${conv.run}:${partner?.id}`;
  const reading = useRef({ key: turnKey, released: false, height: 0, top: Infinity, choices: false });

  useLayoutEffect(() => {
    const newTurn = reading.current.key !== turnKey;
    if (newTurn) reading.current = { key: turnKey, released: false, height: 0, top: Infinity, choices: false };
    const transcript = ref.current;
    const readingBox = transcript?.parentElement;
    const panel = readingBox?.classList?.contains("transcript-window") ? readingBox.parentElement : readingBox;
    const choices = panel?.querySelector<HTMLElement>(".yt-scroll");
    const answerArea = choices?.closest?.(".yourturn") ?? choices?.parentElement;
    const input = panel?.querySelector<HTMLElement>(".yt-bottom");
    const header = panel?.querySelector<HTMLElement>(".convo-tools");
    const heading = panel?.querySelector<HTMLElement>(".yourturn > .yt-title");
    if (!transcript || !readingBox || !panel || !choices || !input || !header || !heading
      || !conv.active || conv.introOpen || last?.who !== "npc" || conv.phase === "ended") return;
    if (newTurn) transcript.removeAttribute("data-reading-position");
    const switchButton = heading.querySelector<HTMLButtonElement>(".yt-read-switch");

    const state = reading.current;
    const portrait = window.matchMedia(PORTRAIT_PHONE);
    const sideways = window.matchMedia(SIDEWAYS_PHONE);
    const root = document.documentElement;
    // Read the ordinary placement before applying reading styles. Subsequent measurements ignore our output.
    const panelStyle = getComputedStyle(panel);
    let normalTop = parseFloat(panelStyle.top);
    let revealFirst = true;
    let observedTurn: HTMLElement | undefined;
    const observedChoices = new Set<HTMLElement>();
    let frame: number | undefined;
    let anchorAfterResize = false;
    const clear = () => {
      panel.removeAttribute("data-reading-turn");
      panel.removeAttribute("data-short-turn");
      panel.removeAttribute("data-choice-reading");
      switchButton?.setAttribute("aria-expanded", "false");
      root.style.removeProperty("--conversation-reading-top");
      readingBox.style.removeProperty("--partner-turn-height");
      panel.style.removeProperty("--short-replies-height");
    };
    const release = () => {
      if (reading.current !== state) return;
      state.released = true;
      transcript.removeAttribute("data-reading-position");
      clear();
    };
    const measure = () => {
      if (reading.current !== state) return;
      if (state.released || !panel.clientHeight) { clear(); return; }
      panel.toggleAttribute("data-choice-reading", state.choices);
      switchButton?.setAttribute("aria-expanded", String(state.choices));
      if (sideways.matches) {
        panel.removeAttribute("data-reading-turn");
        panel.removeAttribute("data-short-turn");
        root.style.removeProperty("--conversation-reading-top");
        readingBox.style.removeProperty("--partner-turn-height");
        return;
      }
      const turn = Array.from(transcript.querySelectorAll<HTMLElement>(":scope > .msg.npc")).at(-1);
      if (turn !== observedTurn) {
        if (observedTurn) observer.unobserve(observedTurn);
        if (turn) observer.observe(turn);
        observedTurn = turn;
      }
      if (!turn) return;
      const replies = Array.from(choices.querySelectorAll<HTMLElement>(REPLY_ROWS));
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
      const choicesStyle = getComputedStyle(choices);
      const choicesPadding = parseFloat(choicesStyle.paddingTop) + parseFloat(choicesStyle.paddingBottom);
      const primary = Array.from(choices.querySelectorAll<HTMLElement>(".guide-examples .gx, .guide-frames .frame")).slice(0, 3);
      const firstReplies = primary.slice(0, 2);
      const repliesHeight = (items: HTMLElement[]) => items.length
        ? Math.ceil(items.at(-1)!.getBoundingClientRect().bottom - items[0].getBoundingClientRect().top + choicesPadding)
        : 0;
      const replyHeight = Math.max(52, ...(state.choices ? replies : replies.slice(0, 1))
        .map((reply) => reply.getBoundingClientRect().height));
      const panelBottom = portrait.matches
        ? parseFloat(panel.style.getPropertyValue("--convo-keyboard-inset")) || 0
        : parseFloat(getComputedStyle(panel).bottom);
      const turnHeight = turn.getBoundingClientRect().height;
      const transcriptPadding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
      const keyboardOpen = panel.hasAttribute("data-keyboard");
      const expanded = panel.hasAttribute("data-partner-expanded") && !state.choices;
      const headingHeight = heading.getBoundingClientRect().height + (parseFloat(getComputedStyle(heading).marginBottom) || 0);
      const split = partnerConversationSplit({
        viewportHeight: window.innerHeight, panelTop: normalTop, panelBottom,
        headerHeight: header.getBoundingClientRect().height,
        headingHeight,
        inputHeight: input.getBoundingClientRect().height,
        keyboardOpen, expanded, typing: conv.typing,
        replySpace: !expanded && !keyboardOpen && portrait.matches && conv.phase === "you" && replies.length
          ? Math.min(320, Math.max(136, repliesHeight(firstReplies)))
          : undefined,
        turnHeight, transcriptPadding,
        portrait: portrait.matches, previousHeight: state.height, previousTop: state.top,
      });
      // Browsing hides the mic hint's second line; that borrowed space must not grow the reading split for good.
      if (!state.choices && !expanded) state.height = Math.max(state.height, split.transcriptHeight);
      if (portrait.matches) {
        state.top = split.panelTop;
        const top = `${split.panelTop}px`;
        if (root.style.getPropertyValue("--conversation-reading-top") !== top) root.style.setProperty("--conversation-reading-top", top);
      } else root.style.removeProperty("--conversation-reading-top");
      const activeHeight = state.choices && !portrait.matches ? choiceTranscriptHeight(
        window.innerHeight - panelBottom - split.panelTop,
        header.getBoundingClientRect().height, headingHeight,
        input.getBoundingClientRect().height, replyHeight, choicesPadding, split.transcriptHeight, 0,
      ) : split.transcriptHeight;
      const naturalHeight = Math.ceil(turnHeight + transcriptPadding);
      const compact = portrait.matches && conv.phase === "you" && !keyboardOpen && !expanded && naturalHeight <= activeHeight;
      panel.toggleAttribute("data-short-turn", compact);
      if (compact && replies.length) {
        const replyPeek = `${Math.max(136, repliesHeight(primary) + 10)}px`;
        if (panel.style.getPropertyValue("--short-replies-height") !== replyPeek) {
          panel.style.setProperty("--short-replies-height", replyPeek);
        }
      } else panel.style.removeProperty("--short-replies-height");
      const height = `${compact ? naturalHeight : activeHeight}px`;
      if (readingBox.style.getPropertyValue("--partner-turn-height") !== height) {
        readingBox.style.setProperty("--partner-turn-height", height);
      }
      const firstOption = replies[0];
      if (revealFirst && firstOption) {
        const option = firstOption.getBoundingClientRect();
        const view = choices.getBoundingClientRect();
        choices.scrollTop = Math.max(0, option.top - view.top + choices.scrollTop - 4);
        revealFirst = false;
      }
    };
    const afterLayout = () => {
      if (frame !== undefined) return;
      frame = requestAnimationFrame(() => {
        frame = undefined;
        measure();
        if (anchorAfterResize) {
          anchorAfterResize = false;
          transcript.dispatchEvent(new Event("conversation-reading-change"));
        }
      });
    };
    const viewportChanged = () => {
      panel.removeAttribute("data-reading-turn");
      panel.removeAttribute("data-short-turn");
      root.style.removeProperty("--conversation-reading-top");
      normalTop = parseFloat(getComputedStyle(panel).top);
      state.top = Infinity;
      state.height = 0;
      revealFirst = !state.choices;
      if (!state.choices) transcript.removeAttribute("data-reading-position");
      anchorAfterResize = true;
      afterLayout();
    };
    const startAnswer = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const control = target.closest("button, input");
      if (control && !control.matches("input, .type-toggle, .toggle, .guide-toggle, .hint-toggle, .yt-read-switch, .mic, .rp-btn, .play, .nat-star, .hint-summary")) release();
    };
    const showChoices = (first = true) => {
      if (reading.current !== state || conv.phase !== "you") return;
      state.released = false;
      if (!state.choices) transcript.setAttribute("data-reading-position", String(transcript.scrollTop));
      state.choices = true;
      revealFirst = false;
      measure();
      if (first) {
        const reply = choices.querySelector<HTMLElement>(REPLY_ROWS);
        if (reply) choices.scrollTop = Math.max(0, choices.scrollTop + reply.getBoundingClientRect().top - choices.getBoundingClientRect().top - 4);
      }
      transcript.dispatchEvent(new Event("conversation-reading-change"));
    };
    const requestChoices = (event: Event) => showChoices((event as CustomEvent<{ first: boolean }>).detail?.first ?? true);
    const showTranscript = (event?: Event) => {
      if (reading.current !== state || !state.choices || state.released) return;
      event?.stopPropagation();
      state.choices = false;
      measure();
      transcript.scrollTop = Number(transcript.getAttribute("data-reading-position") ?? transcript.scrollTop);
      transcript.dispatchEvent(new Event("conversation-reading-change"));
    };
    const switchReading = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const control = target.closest("button");
      if (control && !control.matches(".yt-read-switch")) return;
      showChoices();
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
    window.addEventListener("resize", viewportChanged);
    window.visualViewport?.addEventListener("resize", viewportChanged);
    window.visualViewport?.addEventListener("scroll", viewportChanged);
    answerArea?.addEventListener("click", startAnswer);
    heading.addEventListener("click", switchReading);
    transcript.addEventListener("click", showTranscript);
    transcript.addEventListener("conversation-reading-change", afterLayout);
    transcript.addEventListener("conversation-show-transcript", showTranscript);
    transcript.addEventListener("conversation-show-choices", requestChoices);
    return () => {
      observer.disconnect();
      content.disconnect();
      if (frame !== undefined) cancelAnimationFrame(frame);
      portrait.removeEventListener("change", afterLayout);
      sideways.removeEventListener("change", afterLayout);
      window.removeEventListener("resize", viewportChanged);
      window.visualViewport?.removeEventListener("resize", viewportChanged);
      window.visualViewport?.removeEventListener("scroll", viewportChanged);
      answerArea?.removeEventListener("click", startAnswer);
      heading.removeEventListener("click", switchReading);
      transcript.removeEventListener("click", showTranscript);
      transcript.removeEventListener("conversation-reading-change", afterLayout);
      transcript.removeEventListener("conversation-show-transcript", showTranscript);
      transcript.removeEventListener("conversation-show-choices", requestChoices);
      clear();
    };
  }, [ref, turnKey, last?.who, conv.active, conv.introOpen, conv.phase, conv.guideHidden, conv.typing]);
}
