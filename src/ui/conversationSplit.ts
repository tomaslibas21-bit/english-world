import { ANSWER_PANEL_V2 } from "./answerPanel";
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
  preservePicture?: boolean;
  choiceReading?: boolean;
  expanded?: boolean;
  keyboardOpen?: boolean;
  typing?: boolean;
  previousHeight?: number;
  previousTop?: number;
};

/** Expand into the scene before capping, with a fixed heading, mic bar and scrollable choices. */
export function partnerConversationSplit(size: SplitMeasurements) {
  const sceneStrip = size.preservePicture ? size.panelTop : size.keyboardOpen ? 0 : size.viewportHeight <= 700 ? 64 : 90;
  const normalPanelHeight = size.viewportHeight - size.panelTop - size.panelBottom;
  const maxPanelHeight = size.portrait
    ? size.viewportHeight - sceneStrip - size.panelBottom : normalPanelHeight;
  const typing = size.keyboardOpen && size.typing;
  const choicesPeek = typing ? 0 : size.expanded ? 44 : size.portrait ? 52 : 96;
  const controls = size.headerHeight + size.headingHeight + size.inputHeight + 1;
  const minimumTranscript = size.choiceReading ? 48 : 148;
  const replySpace = size.preservePicture
    ? Math.min(size.replySpace ?? 0, maxPanelHeight - controls - minimumTranscript)
    : size.replySpace ?? 0;
  const reserved = controls + Math.max(choicesPeek, replySpace);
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

/** Measure the original words, including their IPA/glosses, before giving space to more replies.
 * The header, both replay buttons and the question share one scroll anchor, even after a miss. */
function fitQuestion(turn: HTMLElement, more: HTMLElement, preferred: number, limit: number, expanded: boolean, retry = false) {
  const size = () => Math.ceil(turn.getBoundingClientRect().height);
  turn.removeAttribute("data-folded");
  turn.removeAttribute("data-tight");
  turn.removeAttribute("data-prompt-only");
  const full = size();
  if (expanded || full <= Math.min(preferred, limit)) return full;
  const prefix = Number(more.getAttribute("data-question-prefix"));
  if (prefix || turn.querySelector(".bubble-part + .bubble-part")) {
    const words = turn.querySelectorAll(".bubble-part:last-child .il > .u");
    words.forEach((unit, i) => unit.toggleAttribute("data-before-question", i < prefix));
    turn.setAttribute("data-folded", "");
  }
  // Make room for one line of what was heard beneath the retry heading.
  if (size() > limit - (retry ? 28 : 0)) turn.setAttribute("data-tight", "");
  // A large-font, multi-row gloss can itself be taller than a phone above its keyboard.
  // Keep the entire spoken sentence and offer the full stack on the same disclosure.
  if (size() > limit && turn.querySelector(".lt, .ipa, .nat")) turn.setAttribute("data-prompt-only", "");
  return size();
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
    const readingBox = transcript?.parentElement;
    const panel = readingBox?.classList?.contains("transcript-window") ? readingBox.parentElement : readingBox;
    const choices = panel?.querySelector<HTMLElement>(".yt-scroll");
    const answerArea = choices?.closest?.(".yourturn") ?? choices?.parentElement;
    const input = panel?.querySelector<HTMLElement>(".yt-bottom");
    const header = panel?.querySelector<HTMLElement>(".convo-tools");
    const heading = panel?.querySelector<HTMLElement>(".yourturn > .yt-title");
    const question = transcript?.querySelector<HTMLElement>("[data-question-prefix]");
    if (!transcript || !readingBox || !panel || !choices || !input || !header || !heading
      || !conv.active || conv.introOpen || (!question && last?.who !== "npc") || conv.phase === "ended") return;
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
    let knownChoicesTop = choices.scrollTop;
    // Leaving the choices resizes them; a scroll caused by that layout is not the learner browsing again.
    let layoutScrollUntil = 0;
    const clear = () => {
      panel.removeAttribute("data-reading-turn");
      panel.removeAttribute("data-short-turn");
      panel.removeAttribute("data-choice-reading");
      panel.removeAttribute("data-keyboard-replies");
      observedTurn?.removeAttribute("data-folded");
      observedTurn?.removeAttribute("data-tight");
      observedTurn?.removeAttribute("data-prompt-only");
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
      const turn = Array.from(transcript.querySelectorAll<HTMLElement>(":scope > .msg.npc")).at(-1);
      if (turn !== observedTurn) {
        if (observedTurn) observer.unobserve(observedTurn);
        if (turn) observer.observe(turn);
        observedTurn = turn;
      }
      if (!turn) return;
      const style = getComputedStyle(transcript);
      const transcriptPadding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
      const expanded = panel.hasAttribute("data-partner-expanded") && !state.choices;
      if (sideways.matches) {
        panel.removeAttribute("data-reading-turn");
        panel.removeAttribute("data-short-turn");
        root.style.removeProperty("--conversation-reading-top");
        readingBox.style.removeProperty("--partner-turn-height");
        if (question) {
          const room = transcript.clientHeight - transcriptPadding;
          fitQuestion(turn, question, room, room, expanded);
        }
        return;
      }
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
      const choicesStyle = getComputedStyle(choices);
      const choicesPadding = parseFloat(choicesStyle.paddingTop) + parseFloat(choicesStyle.paddingBottom);
      const replyHeight = Math.max(52, ...(state.choices ? replies : replies.slice(0, 1))
        .map((reply) => reply.getBoundingClientRect().height));
      const keyboardOpen = panel.hasAttribute("data-keyboard");
      const exampleRows = ANSWER_PANEL_V2 ? Array.from(choices.querySelectorAll<HTMLElement>(".guide-examples .gx")) : [];
      const visibleReplies = portrait.matches ? 2 : 3;
      let exampleSpace = 0;
      for (let index = 0; index + visibleReplies <= exampleRows.length; index++) {
        const first = exampleRows[index].getBoundingClientRect();
        const last = exampleRows[index + visibleReplies - 1].getBoundingClientRect();
        exampleSpace = Math.max(exampleSpace, last.bottom - first.top);
      }
      const replySpace = ANSWER_PANEL_V2 && !expanded && !keyboardOpen && conv.phase === "you" && exampleSpace > 0
        ? Math.min(Math.floor(window.innerHeight * (portrait.matches ? 0.39 : 0.58)), Math.ceil(exampleSpace + choicesPadding + 32))
        : undefined;
      const panelBottom = portrait.matches
        ? parseFloat(panel.style.getPropertyValue("--convo-keyboard-inset")) || 0
        : parseFloat(getComputedStyle(panel).bottom);
      let turnHeight = turn.getBoundingClientRect().height;
      const headingHeight = heading.getBoundingClientRect().height + (parseFloat(getComputedStyle(heading).marginBottom) || 0);
      const headerHeight = header.getBoundingClientRect().height;
      const inputHeight = input.getBoundingClientRect().height;
      const split = partnerConversationSplit({
        viewportHeight: window.innerHeight, panelTop: normalTop, panelBottom,
        headerHeight, headingHeight, inputHeight,
        keyboardOpen, expanded, typing: conv.typing,
        preservePicture: ANSWER_PANEL_V2 && portrait.matches && !keyboardOpen,
        choiceReading: ANSWER_PANEL_V2 && state.choices,
        replySpace: ANSWER_PANEL_V2 ? state.choices ? Math.max(replySpace ?? 0, replyHeight + choicesPadding) : replySpace
          : !expanded && !keyboardOpen && portrait.matches && conv.phase === "you" && replies.length
            ? replyHeight + choicesPadding + 44 + (state.choices ? EARLIER_REPLY_HEIGHT : 0)
            : undefined,
        // Measure the limit independently of a previous fold, so extra space restores context.
        turnHeight: question ? Infinity : turnHeight, transcriptPadding,
        portrait: portrait.matches, previousHeight: state.height, previousTop: state.top,
      });
      if (question) {
        // A scrollable list can yield space down to one touch target. When typing
        // above a software keyboard the input and question take precedence over the list.
        const typing = keyboardOpen && conv.typing;
        const room = Math.floor(panel.clientHeight - headerHeight - headingHeight - inputHeight - 1);
        const limit = Math.max(0, room - (typing ? 0 : 44));
        // On a taller keyboard viewport, trade a greeting for a complete suggested reply.
        const firstReply = Math.ceil((exampleRows[0]?.getBoundingClientRect().height || 44) + choicesPadding + 8);
        const preferred = typing ? limit - firstReply : split.transcriptHeight;
        turnHeight = fitQuestion(turn, question, preferred - transcriptPadding, limit - transcriptPadding,
          expanded, !typing && !!choices.querySelector(".miss-box"));
        split.transcriptHeight = Math.min(limit, Math.ceil(turnHeight + transcriptPadding));
        panel.toggleAttribute("data-keyboard-replies", typing && limit - split.transcriptHeight >= firstReply);
        if (portrait.matches) split.panelTop = normalTop;
      }
      // Browsing hides the mic hint's second line; that borrowed space must not grow the reading split for good.
      if (!state.choices && !expanded) state.height = Math.max(state.height, split.transcriptHeight);
      if (portrait.matches) {
        state.top = split.panelTop;
        const top = `${split.panelTop}px`;
        if (root.style.getPropertyValue("--conversation-reading-top") !== top) root.style.setProperty("--conversation-reading-top", top);
      } else root.style.removeProperty("--conversation-reading-top");
      const activeHeight = !ANSWER_PANEL_V2 && state.choices && !portrait.matches ? choiceTranscriptHeight(
        window.innerHeight - panelBottom - split.panelTop,
        header.getBoundingClientRect().height, headingHeight,
        input.getBoundingClientRect().height, replyHeight, choicesPadding, split.transcriptHeight,
      ) : split.transcriptHeight;
      const naturalHeight = Math.ceil(turnHeight + transcriptPadding);
      const compact = !ANSWER_PANEL_V2 && portrait.matches && conv.phase === "you" && !keyboardOpen && !expanded && naturalHeight <= activeHeight;
      panel.toggleAttribute("data-short-turn", compact);
      if (compact && replies.length) {
        const replyPeek = `${Math.ceil(replyHeight + choicesPadding + 44)}px`;
        if (panel.style.getPropertyValue("--short-replies-height") !== replyPeek) {
          panel.style.setProperty("--short-replies-height", replyPeek);
        }
      } else panel.style.removeProperty("--short-replies-height");
      const showNaturalHeight = compact || ANSWER_PANEL_V2 && conv.phase === "you" && naturalHeight <= activeHeight;
      const height = `${showNaturalHeight ? naturalHeight : activeHeight}px`;
      if (readingBox.style.getPropertyValue("--partner-turn-height") !== height) {
        readingBox.style.setProperty("--partner-turn-height", height);
      }
      const firstOption = replies[0];
      if (revealFirst && firstOption && (!question || !choices.querySelector(".miss-box"))) {
        const option = firstOption.getBoundingClientRect();
        const view = choices.getBoundingClientRect();
        choices.scrollTop = Math.max(0, option.top - view.top + choices.scrollTop - 4);
        knownChoicesTop = choices.scrollTop;
        revealFirst = false;
      }
      knownChoicesTop = choices.scrollTop;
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
    const viewportChanged = (event: Event) => {
      // The panel already follows visualViewport via its insets. Keep its scrollports
      // mounted at their measured size throughout the keyboard animation.
      if (question && event.target === window.visualViewport) {
        anchorAfterResize = true;
        afterLayout();
        return;
      }
      panel.removeAttribute("data-reading-turn");
      panel.removeAttribute("data-short-turn");
      root.style.removeProperty("--conversation-reading-top");
      normalTop = parseFloat(getComputedStyle(panel).top);
      state.top = Infinity;
      state.height = 0;
      revealFirst = !state.choices;
      if (!state.choices) transcript.removeAttribute("data-reading-position");
      layoutScrollUntil = performance.now() + 250;
      anchorAfterResize = true;
      afterLayout();
    };
    const startAnswer = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const control = target.closest("button, input");
      if (control && !control.matches("input, .type-toggle, .toggle, .guide-alt button, .guide-toggle, .hint-toggle, .chips .chip, .yt-read-switch, .choices-more, .choices-earlier, .mic, .rp-btn, .play, .nat-star, .hint-summary")) release();
    };
    const showChoices = (first = true) => {
      if (reading.current !== state || conv.phase !== "you") return;
      state.released = false;
      if (!state.choices) transcript.setAttribute("data-reading-position", String(transcript.scrollTop));
      state.choices = true;
      revealFirst = false;
      layoutScrollUntil = performance.now() + 250;
      measure();
      if (first) {
        const reply = choices.querySelector<HTMLElement>(REPLY_ROWS);
        if (reply) choices.scrollTop = Math.max(0, choices.scrollTop + reply.getBoundingClientRect().top - choices.getBoundingClientRect().top - 4);
        knownChoicesTop = choices.scrollTop;
      }
      transcript.dispatchEvent(new Event("conversation-reading-change"));
    };
    const startBrowsing = () => { if (!state.choices) showChoices(); };
    const requestChoices = (event: Event) => showChoices((event as CustomEvent<{ first: boolean }>).detail?.first ?? true);
    const showTranscript = (event?: Event) => {
      if (reading.current !== state || !state.choices || state.released) return;
      event?.stopPropagation();
      state.choices = false;
      layoutScrollUntil = performance.now() + 250;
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
      showChoices();
    };
    const scrollChoices = () => {
      if (performance.now() >= layoutScrollUntil && Math.abs(choices.scrollTop - knownChoicesTop) > 1) startBrowsing();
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
    if (question) observer.observe(panel);
    const content = new MutationObserver(afterLayout);
    content.observe(transcript, { childList: true, subtree: !!question });
    content.observe(choices, { childList: true, subtree: true });
    measure();
    afterLayout();
    portrait.addEventListener("change", afterLayout);
    sideways.addEventListener("change", afterLayout);
    window.addEventListener("resize", viewportChanged);
    window.visualViewport?.addEventListener("resize", viewportChanged);
    window.visualViewport?.addEventListener("scroll", viewportChanged);
    if (!ANSWER_PANEL_V2) window.addEventListener("keydown", keyAnswer);
    if (!question) answerArea?.addEventListener("click", startAnswer);
    heading.addEventListener("click", switchReading);
    if (!ANSWER_PANEL_V2) {
      choices.addEventListener("scroll", scrollChoices, { passive: true });
      choices.addEventListener("wheel", startBrowsing, { passive: true });
      choices.addEventListener("touchmove", startBrowsing, { passive: true });
    }
    // Let replay and word taps reach React on the first click. Only the explicit
    // full-text control switches away from the replies while a question is pinned.
    if (!question) transcript.addEventListener("click", showTranscript);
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
      window.removeEventListener("keydown", keyAnswer);
      answerArea?.removeEventListener("click", startAnswer);
      heading.removeEventListener("click", switchReading);
      choices.removeEventListener("scroll", scrollChoices);
      choices.removeEventListener("wheel", startBrowsing);
      choices.removeEventListener("touchmove", startBrowsing);
      transcript.removeEventListener("click", showTranscript);
      transcript.removeEventListener("conversation-reading-change", afterLayout);
      transcript.removeEventListener("conversation-show-transcript", showTranscript);
      transcript.removeEventListener("conversation-show-choices", requestChoices);
      clear();
    };
  }, [ref, turnKey, last?.who, conv.active, conv.introOpen, conv.phase, conv.guideHidden, conv.typing, last?.id]);

  useLayoutEffect(() => {
    // Automatic listening leaves reading space in place until spoken input arrives.
    const changed = previousHeard.current.key === turnKey && previousHeard.current.heard !== conv.mic.heard;
    previousHeard.current = { key: turnKey, heard: conv.mic.heard };
    if (!ANSWER_PANEL_V2 && conv.phase === "you" && changed && conv.mic.heard) {
      reading.current.released = true;
      const panel = ref.current?.closest(".convo") ?? ref.current?.parentElement;
      panel?.removeAttribute("data-reading-turn");
      panel?.removeAttribute("data-short-turn");
      panel?.removeAttribute("data-choice-reading");
      ref.current?.removeAttribute("data-reading-position");
      document.documentElement.style.removeProperty("--conversation-reading-top");
    }
  }, [ref, turnKey, conv.phase, conv.mic.heard]);
}
