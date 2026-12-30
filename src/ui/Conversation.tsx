import { ANSWER_PANEL_V2 } from "./answerPanel";
import { normalizeLearnerName } from "../state/learnerName";
import { isRuinsChat } from "../content/ruinsChats";
import { GameExit } from "./kit/GameExit";
import { isTownQuest } from "../content/townQuests";
import { PHOTO_WALK_SITUATION } from "../content/photo-walk-lines";
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { chipLabel } from "./chip-label";
import { SceneIntro, sceneText } from "./SceneIntro";
import { picturesOn, useStore, type Settings, type TranscriptLine } from "../state/store";
import { cardKey, useCards } from "../state/cards";
import { Interlinear } from "./Interlinear";
import { useTranscriptScroll } from "./conversationScroll";
import { usePartnerTurnSpace } from "./conversationSplit";
import { lastPartnerSentence, lithuanianCountForm, questionStart, useConversationRows } from "./conversationRows";
import { phraseFitsInline } from "./phraseFit";
import { PhraseSave } from "./kit/PhraseSave";
import { NPCS } from "../content/npcs";
import { PHONE_CALLS } from "../content/phoneCalls";
import { coachVoice } from "../content/voices";
import { getSituation, SITUATION_BY_ID } from "../content/situations/catalog";
import { KIND, keepsakeFor } from "../content/keepsakes";
import { GLOBAL } from "../content/global";
import { placeLtNamed } from "../content/locations";
import { addressInformal, compose, roleSaid, variety, type Sentence } from "../convo/compose";
import type { EntityDef, HintGroup, SituationDef, SituationMeta } from "../content/types";
import { audio } from "../game/audio";
import { game } from "../game/gameRef";
import { CINEMA_TICKETS } from "../game/cinema/program";
import { replayNpc } from "./replayNpc";
import { speechSupported, whySpeechOff } from "../convo/speech";
import { displayUtterance } from "../convo/normalize";
import { sitProgress, stars } from "../state/progress";
import { toImperative } from "./lt";
import { Icon, InlineIcon, KeepsakeIcon, Stars, type IconName } from "./icons";
import { isPhone, objectiveLabels, sitIcon, walkToSituation } from "./objective";
import { SitIcon } from "./SitIcon";
import { showToast, Toasts } from "./Toasts";
import { HL, L, Lx, TL } from "./i18n";
import { EDITION } from "../edition";
import { answerFrames, hintEntityLookup, hintItemsForChoice, exampleVars, modelAnswers, ownNameNote, type Guess, type HeardWord, type RepeatWord } from "../convo/suggest";
import "./answer.css";
import {ReportProblem} from "./ReportProblem";
import { SectionHelpButton } from "./sectionHelp";
import { useKeyboardHints } from "./keyboardHints";
import { usePortrait } from "./usePortrait";

function playVoice(...args: Parameters<typeof audio.play>) {
  return game?.activeSession?.playVoice(...args) ?? audio.play(...args);
}

/** „Rodyti visą tekstą (dar 2 sakiniai) ↓“ / "Show full text (2 more sentences) ↓": how much of the turn is below. */
function moreTextLabel(sentences: number) {
  if (sentences <= 0) return L("Rodyti visą tekstą ↓");
  if (sentences === 1) return L("Rodyti visą tekstą (dar 1 sakinys) ↓");
  const form = lithuanianCountForm(sentences);
  return form === "one" ? L("Rodyti visą tekstą (dar {n} sakinys) ↓", { n: sentences })
    : form === "few" ? L("Rodyti visą tekstą (dar {n} sakiniai) ↓", { n: sentences })
    : L("Rodyti visą tekstą (dar {n} sakinių) ↓", { n: sentences });
}

export function avatarColor(npcId: string) {
  const n = NPCS[npcId];
  const pick = [n?.look.top, n?.look.accColor, n?.look.bottom, "#1f6f78"].find((c) => c && luminance(c) < 0.62);
  return pick ?? "#1f6f78";
}
function luminance(hex: string) {
  const v = parseInt(hex.replace("#", ""), 16);
  const r = (v >> 16) & 255, g = (v >> 8) & 255, b = v & 255;
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

export function Conversation() {
  const keyboardHints = useKeyboardHints();
  const conv = useStore((s) => s.conv);
  const settings = useStore((s) => s.settings);
  const setSettings = useStore((s) => s.setSettings);
  const setConv = useStore((s) => s.setConv);
  const sit = getSituation(conv.sitId);
  const npc = NPCS[conv.npcId];
  const panelRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [typed, setTyped] = useState("");
  const [matchEcho, setMatchEcho] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const typingFocusRun = useRef<number | null>(null);
  const recoveryRef = useRef<HTMLDivElement>(null);
  const lastAnswer = conv.transcript.findLast((line) => line.who === "you");
  const pendingChoices = conv.speechChoices?.length ? conv.speechChoices : undefined;
  const confirmationQuestion = pendingChoices && (pendingChoices.length > 1
    ? L("Atpažinimo variantai skiriasi žodžiu „ne“. Ką norėjai pasakyti?")
    : L("Ar teisingai išgirdo? Paspausk tekstą, kad išsiųstum, arba pataisyk."));
  const heardAnswer = lastAnswer?.answerDisplay && lastAnswer.text !== displayUtterance(conv.lastHeard)
    ? lastAnswer.text ?? conv.lastHeard : conv.lastHeard;
  const showRetry = conv.active && !pendingChoices && conv.phase === "you" && !!heardAnswer
    && (lastAnswer?.answerDisplay === "retry" || (lastAnswer?.answerDisplay === undefined && conv.failures > 0));
  const retryKey = showRetry ? lastAnswer?.id ?? heardAnswer : null;
  const revealed = useRef<{ run: number; retry: typeof retryKey; choices?: string[] }>({ run: conv.run, retry: null });
  const supported = speechSupported();
  const practiceActive = conv.practice?.status === "playing" || conv.practice?.status === "listening";
  const capturing = supported && conv.phase === "you" && !conv.typing && !pendingChoices && !practiceActive
    && (conv.mic.status === "starting" || conv.mic.status === "listening" || conv.mic.status === "reconnecting");

  // Observe the answer as it lands, even when its NPC reply arrives in the same React render.
  useLayoutEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const clearMatch = () => {
      if (timer === undefined) return;
      clearTimeout(timer);
      timer = undefined;
      setMatchEcho(null);
    };
    const unsubscribe = useStore.subscribe(({ conv: current }, { conv: previous }) => {
      if (current === previous) return;
      if (!current.active || current.run !== previous.run || current.phase === "ended"
        || (current.phase === "thinking" && previous.phase !== "thinking")
        || (current.typing && !previous.typing) || current.practice || current.speechChoices?.length
        || (current.mic.status !== "off" && current.mic.status !== "unsupported")) {
        clearMatch();
        return;
      }
      if (current.transcript === previous.transcript) return;
      const answer = current.transcript.findLast((line) => line.who === "you");
      if (!answer || answer.id === previous.transcript.findLast((line) => line.who === "you")?.id) return;
      clearMatch();
      if (answer.answerDisplay !== "matched") return;
      setMatchEcho(`${current.run}:${answer.id}`);
      timer = setTimeout(clearMatch, 800);
    });
    return () => { unsubscribe(); clearTimeout(timer); };
  }, []);

  const lastLineId = conv.transcript.at(-1)?.id;
  const boxOffice = conv.sitId === CINEMA_TICKETS.situation;
  useLayoutEffect(() => {
    const transcript = scrollRef.current;
    const readingBox = transcript?.parentElement;
    if (!boxOffice || !transcript || !readingBox) return;
    const reply = [...transcript.querySelectorAll<HTMLElement>(":scope > .msg.npc > .bubble")].at(-1);
    const showLatest = () => {
      if (reply && transcript.lastElementChild) {
        const { paddingTop, paddingBottom } = getComputedStyle(transcript);
        const turnHeight = transcript.lastElementChild.getBoundingClientRect().bottom - reply.getBoundingClientRect().top;
        const height = Math.ceil(turnHeight + parseFloat(paddingTop) + parseFloat(paddingBottom));
        readingBox.style.setProperty("--reply-height", `${height}px`);
      }
    };
    showLatest();
    // Glosses, font loading and viewport changes can rewrap the reply after the turn arrives.
    const observer = reply && typeof ResizeObserver !== "undefined" ? new ResizeObserver(showLatest) : null;
    if (reply) observer?.observe(reply);
    if (transcript.lastElementChild) observer?.observe(transcript.lastElementChild);
    observer?.observe(transcript);
    return () => {
      observer?.disconnect();
      readingBox.style.removeProperty("--reply-height");
    };
  }, [boxOffice, lastLineId, conv.run, conv.phase, conv.introOpen, conv.note]);
  usePartnerTurnSpace(scrollRef, conv);
  useTranscriptScroll(scrollRef, conv, settings, boxOffice);
  useConversationRows(scrollRef, conv, settings, moreTextLabel);
  useLayoutEffect(() => {
    if (typingFocusRun.current === null) return;
    if (!conv.active || !conv.typing || conv.phase === "ended" || typingFocusRun.current !== conv.run) {
      typingFocusRun.current = null;
      return;
    }
    const input = inputRef.current;
    if (!input || input.disabled) return;
    typingFocusRun.current = null;
    input.focus({ preventScroll: true });
  }, [conv.active, conv.introOpen, conv.phase, conv.run, conv.typing]);
  useLayoutEffect(() => {
    const panel = panelRef.current;
    const viewport = window.visualViewport;
    if (!conv.active || !panel || !viewport) return;
    const fitKeyboard = () => {
      const inset = viewport.scale === 1 ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop) : 0;
      panel.toggleAttribute("data-keyboard", viewport.scale === 1 && window.innerHeight - viewport.height > 1);
      panel.style.setProperty("--convo-keyboard-top", `${viewport.offsetTop}px`);
      panel.style.setProperty("--convo-keyboard-inset", `${inset}px`);
    };
    fitKeyboard();
    viewport.addEventListener("resize", fitKeyboard);
    viewport.addEventListener("scroll", fitKeyboard);
    return () => {
      viewport.removeEventListener("resize", fitKeyboard);
      viewport.removeEventListener("scroll", fitKeyboard);
      panel.removeAttribute("data-keyboard");
      panel.style.removeProperty("--convo-keyboard-top");
      panel.style.removeProperty("--convo-keyboard-inset");
    };
  }, [conv.active]);
  // half-typed text doesn't carry over into the next conversation
  useEffect(() => { setTyped(""); }, [conv.sitId, conv.active]);
  useLayoutEffect(() => {
    if (revealed.current.run !== conv.run) revealed.current = { run: conv.run, retry: null };
    if (pendingChoices ? pendingChoices === revealed.current.choices : retryKey === null || retryKey === revealed.current.retry) return;
    const card = recoveryRef.current;
    const scroll = card?.closest<HTMLElement>(".yt-scroll");
    if (!card || !scroll) return;
    if (pendingChoices) revealed.current.choices = pendingChoices;
    else revealed.current.retry = retryKey;
    const box = card.getBoundingClientRect(), viewport = scroll.getBoundingClientRect();
    const top = box.top - viewport.top, bottom = box.bottom - viewport.bottom;
    if (top < 4 || box.height + 8 > scroll.clientHeight) scroll.scrollTop += top - 4;
    else if (bottom > -4) scroll.scrollTop += bottom + 4;
  }, [conv.run, pendingChoices, retryKey]);

  // keyboard shortcuts while talking
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement) {
        if (e.key === "Escape") {
          const { conv, hud } = useStore.getState();
          if (conv.active && isRuinsChat(conv.sitId) && !hud.panel && !e.defaultPrevented) game?.closeConversation();
          else t.blur();
        }
        return;
      }
      const k = e.key.toLowerCase();
      if (e.defaultPrevented) return;
      const st = useStore.getState();
      if (!st.conv.active) return; // walking around: the world has its own keys (Game.onKeyDown)
      if (st.hud.panel || t.closest("select, [contenteditable]:not([contenteditable='false'])")
        || ((k === " " || k === "enter") && t.closest("button, a, summary, .live-quote, .scene-intro-description, .yt-scroll[tabindex], .transcript[tabindex], .convo-tools .toasts"))) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (k === "escape") { game?.closeConversation(); return; }
      if (k === "h") { e.preventDefault(); st.setConv({ openHint: st.conv.openHint ? null : (st.conv.hints[0] ?? "g_clarify") }); return; }
      if (k === "l") { e.preventDefault(); st.setSettings({ lt: !st.settings.lt }); return; }
      if (k === "n") { e.preventDefault(); st.setSettings({ ltNatural: !st.settings.ltNatural }); return; }
      if (k === "i") { e.preventDefault(); st.setSettings({ ipa: !st.settings.ipa }); return; }
      if (k === "p" && st.settings.play !== "light" && !isTownQuest(st.conv.sitId ?? "")) { e.preventDefault(); st.setSettings({ scenes: !picturesOn(st.settings) }); return; }
      if (k === "t") {
        e.preventDefault();
        typingFocusRun.current = st.conv.typing ? null : st.conv.run;
        st.setConv({ typing: !st.conv.typing });
        return;
      }
      if (k === "r") { e.preventDefault(); game?.activeSession?.repeatLast(false); return; }
      if ((k === " " || k === "enter") && st.conv.phase === "you") {
        e.preventDefault();
        if (e.repeat) return; // (a key held down is one press: the microphone doesn't go on and off)
        const s = game?.activeSession;
        if (!s) return;
        if (st.conv.mic.status === "listening" || st.conv.mic.status === "starting" || st.conv.mic.status === "reconnecting") s.finishListening();
        else s.listen();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!conv.active || !sit) return null;
  const ruins = isRuinsChat(sit.id);
  const formal = !addressInformal(npc);
  const gender = useStore.getState().progress.profile?.gender ?? "m";

  const send = () => {
    const v = typed.trim();
    if (!v) return;
    setTyped("");
    // (the field is shut while the person answers: whoever types on a keyboard finds the cursor in it again at the next turn, or their letters would be shortcuts)
    if (keyboardHints) typingFocusRun.current = conv.run;
    game?.activeSession?.submit(v);
  };
  const edit = (text: string) => {
    setMatchEcho(null);
    setTyped(text);
    typingFocusRun.current = conv.typing ? null : conv.run;
    setConv({ typing: true, speechChoices: undefined });
    inputRef.current?.focus({ preventScroll: true });
  };

  const turn = turnAnswers(sit, conv, formal, gender);
  const townPhone = sit.mode === "phone" && !game?.light;
  const livePhone = townPhone && conv.phase !== "ended";
  const openingCall = livePhone && conv.phase === "npc" && !conv.transcript.length && !conv.note;
  const showMatch = conv.phase !== "thinking" && !!lastAnswer && matchEcho === `${conv.run}:${lastAnswer.id}`;
  const retryWithMic = supported && !conv.typing;
  // A retry or speech confirmation can follow the question without starting a new turn.
  const partnerLine = conv.phase === "you" ? conv.transcript.findLast((line) => line.who === "npc") : conv.transcript.at(-1);
  let partnerFooter: PartnerFooter | undefined;
  if (partnerLine?.who === "npc" && partnerLine.sentence) {
    if (conv.phase === "you") {
      partnerFooter = { more: (
        <button type="button" className="transcript-more" aria-controls="conversation-transcript"
          data-question-prefix={questionStart(partnerLine.sentence)}>
          {moreTextLabel(0)}
        </button>
      ) };
    } else {
      partnerFooter = { preview: (
        <div className="transcript-footer" hidden>
          <button type="button" className="transcript-more" aria-controls="conversation-transcript">
            {L("Rodyti visą tekstą ↓")}
          </button>
          <div className="transcript-tail" hidden>
            <Interlinear s={lastPartnerSentence(partnerLine.sentence)} lt={settings.lt} ipa={settings.ipa} nat={false} natTip
              sourceSentence={partnerLine.sentence} source={{ situationId: sit.id, speakerId: partnerLine.npc }} />
          </div>
        </div>
      ) };
    }
  }
  return (
    <>
    <div className="convo" data-answer-panel-v2={ANSWER_PANEL_V2 || undefined} ref={panelRef} data-pad-scope="convo" data-phase={conv.phase} data-partner-turn={partnerFooter ? "" : undefined} data-ruins={ruins || undefined} data-box-office={boxOffice || undefined} data-call-opening={openingCall || undefined} role="dialog" aria-label={L("Pokalbis: {name}", { name: npc?.name ?? "" })}>
      <div className="convo-tools">
      {townPhone && <PhoneCallHeader key={conv.run} />}
      <div className="convo-head">
        <div className="toggles">
          <button className={"toggle" + (settings.lt ? " on" : "")} onClick={() => setSettings({ lt: !settings.lt })} title={L("Lietuviškas vertimas (L) · visas sakinys lietuviškai (N)")} aria-pressed={settings.lt}>{L("LT")}</button>
          <button className={"toggle" + (settings.ipa ? " on" : "")} onClick={() => setSettings({ ipa: !settings.ipa })} title={L("Tarimas IPA (I)")} aria-pressed={settings.ipa}>IPA</button>
          <button className={"toggle slow-toggle" + (conv.slowMode || settings.slowVoice ? " on" : "")} onClick={() => game?.activeSession?.setSlowMode(!conv.slowMode)} disabled={settings.slowVoice}
            title={settings.slowVoice ? L("Visi kalba lėčiau (Nustatymai)") : conv.slowMode ? L("Šis pašnekovas kalba lėčiau – paspausk, kad kalbėtų įprastai") : L("Kad šis pašnekovas kalbėtų lėčiau")} aria-pressed={conv.slowMode || settings.slowVoice} aria-label={L("Lėčiau")}>
            <Icon name="turtle" size={20} /><span className="long">{L("Lėčiau")}</span>
          </button>
        </div>
        <NpcInfo sit={sit} />
        <div className="head-actions">
          <button className="close-x" onClick={() => game?.restartScenario()} title={L("Pradėti šį pokalbį iš naujo")} aria-label={L("Pradėti iš naujo")}><Icon name="restart" /></button>
          <button className="close-x" onClick={() => { game?.closeConversation(); useStore.getState().setHud({ panel: "scenarios" }); }} title={L("Visos situacijos")} aria-label={L("Visos situacijos")}><Icon name="list" /></button>
          {ruins ? <GameExit iconOnly lang={HL} label={HL === "lt" ? "Baigti" : HL === "es" ? "Salir" : L("Išeiti")}
            aria-keyshortcuts="Escape" onClick={() => game?.closeConversation()} /> :
          <button className={"close-x" + (livePhone ? " hang-up" : "")} data-pad-back onClick={() => game?.closeConversation()} title={keyboardHints ? L("Baigti pokalbį (Esc)") : L("Baigti pokalbį")} aria-label={L("Baigti pokalbį")}><Icon name={livePhone ? "phoneCall" : "close"} /></button>}
        </div>
      </div>

      <SceneIntro sit={sit} />
      {!conv.introOpen && <>
        <AudioRecovery />
        {!townPhone && (sit.mode === "video" || sit.mode === "phone") && <CallStrip key={conv.run} sit={sit} />}
        <Mission />
      </>}
      <Toasts placement="conversation" />
      </div>

      {!conv.introOpen && <>
      <div className="transcript-window">
      <div className="transcript" id="conversation-transcript" ref={scrollRef} tabIndex={0} aria-live="polite">
        {conv.transcript.length === 0 && <div style={{ color: "var(--ink-faint)", textAlign: "center", marginTop: 20 }}>…</div>}
        {groupLines(conv.transcript).map((grp) => grp.length > 1
          ? <NpcGroup key={grp[0].id} lines={grp} speakingId={conv.speaking} lt={settings.lt} ipa={settings.ipa} nat={settings.ltNatural} reveal={conv.reveal} footer={grp.at(-1) === partnerLine ? partnerFooter : undefined} />
          : <Line key={grp[0].id} l={grp[0]} speaking={conv.speaking === grp[0].id} lt={settings.lt || !!conv.reveal[grp[0].id]} ipa={settings.ipa} nat={settings.ltNatural || !!conv.reveal[grp[0].id]} footer={grp[0] === partnerLine ? partnerFooter : undefined}
              animateMatch={showMatch && grp[0].id === lastAnswer?.id} />)}
        {conv.note && <div className="msg note"><div className="bubble"><Icon name="note" size={22} className="note-ico" /><span>{conv.note.en}</span></div></div>}
      </div>
      </div>

      {conv.phase !== "ended" ? (
        <div className="yourturn">
          <div className={"yt-title phase-" + conv.phase}>
            <button type="button" className="yt-read-switch" disabled={conv.phase !== "you"} aria-expanded="false" aria-controls="conversation-choices"
              onClick={() => setConv({ guideHidden: false })}>{conv.phase === "npc" ? L("{name} kalba…", { name: npc?.name ?? "" }) : conv.phase === "thinking" ? "…" : L("Tavo eilė")}</button>
            <div className="yt-actions">
              {conv.phase === "you" && (!conv.guideHidden || conv.openHint !== null) && (
                <div className="toggles say-toggles" role="group" aria-label={L("Po tavo atsakymų pavyzdžiais")}>
                  <button className={"toggle" + (settings.sayLt ? " on" : "")} onClick={() => setSettings({ sayLt: !settings.sayLt })} aria-pressed={settings.sayLt} title={L("Vertimas po tavo atsakymų pavyzdžiais")}><span className="long">{L("Vertimas")}</span><span className="short">{L("LT")}</span></button>
                  <button className={"toggle" + (settings.sayIpa ? " on" : "")} onClick={() => setSettings({ sayIpa: !settings.sayIpa })} aria-pressed={settings.sayIpa} title={L("Tarimas (IPA) po tavo atsakymų pavyzdžiais")}>IPA</button>
                </div>
              )}
            </div>
          </div>
          <div className="choices-window">
          <div className="yt-scroll" id="conversation-choices" tabIndex={ANSWER_PANEL_V2 ? 0 : undefined} aria-label={ANSWER_PANEL_V2 ? L("Atsakymų pavyzdžiai") : undefined}>

          {pendingChoices && <div className="miss-box speech-confirm" ref={recoveryRef}>
            <p className="recovery-title">{confirmationQuestion}</p>
            {pendingChoices.map((text, i) => <button className="dym-opt" key={text} data-pad-answer={i} lang={TL} disabled={conv.phase !== "you"}
              onClick={() => void game?.activeSession?.submit(text, [], "voice", true)}><span className="dym-en">{text}</span></button>)}
            <button className="btn ghost small" disabled={conv.phase !== "you"}
              onClick={() => edit(conv.lastHeard)}><Icon name="pencil" size={17} /> {L("Pataisyti tekstą")}</button>
          </div>}
          {showRetry && (
            <div className="miss-box" ref={recoveryRef}>
              <div className="recovery-title" role="status"><Icon name="restart" size={17} />{conv.prefix ? L("Neatpažinau – atrodo, sakinys nebaigtas. Girdėjau:") : L("Neatpažinau. Girdėjau:")}</div>
              <div className="heard" lang={TL}>{Lx("„{heard}“", { heard: conv.guess ? <Marked words={conv.guess.heard} /> : heardAnswer })}</div>
              {conv.guess && <DidYouMean guess={conv.guess} lt={settings.sayLt} />}
              <div className="acts">
                {supported && <button className={"btn small" + (retryWithMic ? "" : " soft")} onClick={() => game?.activeSession?.listen()}><Icon name="mic" size={17} /> {L("Bandyti dar")}</button>}
                <button className="btn soft small" onClick={() => game?.activeSession?.repeatLast(true)}><Icon name="turtle" size={17} /> {L("Paklausyk lėčiau")}</button>
                <button className={"btn small" + (retryWithMic ? " soft" : "")} onClick={() => edit(heardAnswer)}><Icon name="pencil" size={17} /> {L("Pataisyti tekstą")}</button>
                <button className="btn ghost small" onClick={() => copyConversation(sit)} title={L("Nukopijuok ir atsiųsk mokytojui")}><Icon name="clipboard" size={17} /> {L("Kopijuoti")}</button>
              </div>
            </div>
          )}

          {!conv.guideHidden && <Guide sit={sit} formal={formal} gender={gender} turn={turn} />}

          {!(turn.moved && !conv.guideHidden) && <Hints sit={sit} formal={formal} gender={gender} />}
          </div>
          {!ANSWER_PANEL_V2 && <>
            <button type="button" className="btn soft choices-earlier" hidden aria-controls="conversation-choices">{L("↑ Ankstesni atsakymai")}</button>
            <button type="button" className="btn soft choices-more" hidden aria-controls="conversation-choices">
              <span className="choices-show-label">{L("Rodyti atsakymus ↓")}</span>
              <span className="choices-more-label">{L("Daugiau atsakymų ↓")}</span>
            </button>
          </>}

          </div>

          <div className="yt-bottom">
          <div className="inputbar">
            <div className="mic-control">
              <MicButton capturing={capturing} supported={supported} disabled={conv.phase !== "you"} />
              {showMatch && <span className="match-echo" aria-hidden="true"><Icon name="check" size={17} strokeWidth={2.5} /></span>}
            </div>
            <MicStatus capturing={capturing} supported={supported} confirmationQuestion={confirmationQuestion} />
            <button className={"type-toggle" + (conv.typing ? " on" : "")} onClick={() => {
              typingFocusRun.current = conv.typing ? null : conv.run;
              setConv({ typing: !conv.typing });
            }} title={keyboardHints ? L("Rašyti (T)") : L("Rašyti")} aria-label={keyboardHints ? L("Rašyti (T)") : L("Rašyti")} aria-pressed={conv.typing}><Icon name="keyboard" size={24} /></button>
          </div>
          {ANSWER_PANEL_V2 && <div className="mic-transcript">
            {capturing && conv.mic.heard && <span className="heard" lang={TL} title={conv.mic.heard}>
              {Lx("„{heard}“", { heard: conv.mic.heard })}
            </span>}
          </div>}
          {conv.typing && (
            <form className="typebox" onSubmit={(e) => { e.preventDefault(); send(); }}>
              <input ref={inputRef} value={typed} onChange={(e) => { setTyped(e.target.value); setMatchEcho(null); }} placeholder={L("Parašyk angliškai…")} lang={TL} autoCapitalize="sentences" autoComplete="off" disabled={conv.phase !== "you"} />
              <button className="btn" type="submit" disabled={conv.phase !== "you" || !typed.trim()}>{L("Siųsti")}</button>
            </form>
          )}
          </div>
        </div>
      ) : <EndCard sit={sit} />}
      </>}
    </div>
    </>
  );
}

function EndCard({ sit }: { sit: SituationDef }) {
  const { completed, bestPhrase, newExpressions } = useStore((s) => s.conv);
  const endCard = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const card = endCard.current;
    if (!card) return;
    const measure = () => {
      card.toggleAttribute("data-more-below", card.scrollHeight - card.clientHeight - card.scrollTop > 1);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(card);
    for (const child of card.children) observer.observe(child);
    card.addEventListener("scroll", measure, { passive: true });
    return () => {
      observer.disconnect();
      card.removeEventListener("scroll", measure);
    };
  }, [sit.id, completed, bestPhrase, newExpressions]);
  const progress = useStore((s) => s.progress);
  const earned = stars(sitProgress(progress, sit.id));
  const kind = keepsakeFor(sit.id);
  const light = game?.light;
  const stayOnLawn = !light && isRuinsChat(sit.id);
  const ruinsStamp = completed && isRuinsChat(sit.id);
  const modeOffer = !light && game?.modeOffer(sit.id);
  const nextId = game?.nextScenarioId(sit.id);
  const next = nextId ? SITUATION_BY_ID[nextId] : undefined;
  const startNext = () => { if (nextId) game?.startScenario(nextId); };
  const close = () => game?.closeConversation();
  const showAll = () => { close(); useStore.getState().setHud({ panel: "scenarios" }); };
  const restart = () => game?.restartScenario();
  const baristaOffer = modeOffer && modeOffer.id === "barista";
  const photoAccepted = completed && !light && sit.id === PHOTO_WALK_SITUATION;
  const modeAction = modeOffer && (
    <button className={`btn ${baristaOffer ? "soft " : ""}${modeOffer.id}-cta ended-offer`} onClick={() => game?.modeFromConversation(modeOffer.id)}>
      {modeOffer.id === "surf" || modeOffer.id === "cinema" ? <SitIcon id={sit.id} size={19} /> : <Icon name="star" size={19} />} {modeOffer.label}
    </button>
  );

  return (
    <div className="yourturn ended-box" ref={endCard} data-pad-scope="ended">
      {!ruinsStamp && <div className="ended-heading">
        {completed && <span className="ended-badge"><Icon name="check" size={17} strokeWidth={2.5} /></span>}
        <h2 className="ended-title">{completed ? L("Užduotis įvykdyta!") : L("Pokalbis baigtas")}</h2>
        {earned > 0 && <Stars n={earned} size={17} />}
      </div>}
      {bestPhrase && <div className="ended-phrase">
        <div>
          <div className="ended-phrase-label">{bestPhrase.spoken ? L("Geriausiai pasakei") : L("Tavo frazė")}</div>
          <div className="ended-phrase-target" lang={TL}>{bestPhrase.en}</div>
          {bestPhrase.nat && <div className="nat" lang={HL}>{bestPhrase.nat}</div>}
        </div>
        <button className="play" title={L("Klausyti")} aria-label={L("Klausyti")} onClick={() => {
          game?.activeSession?.stopListening();
          void playVoice(coachVoice(progress.profile?.gender), 1, bestPhrase.say);
        }}><Icon name="speaker" size={20} /></button>
        {bestPhrase.nat.trim() && <PhraseSave sentence={{ ...bestPhrase, units: [] }} situationId={sit.id} />}
      </div>}
      {(completed || newExpressions.length > 0) && <div className="ended-rewards">
        {completed && kind && <div className="ended-keepsake"><KeepsakeIcon kind={kind} /> {L("Gavai {item}", { item: L(KIND[kind].accusative) })}</div>}
        {ruinsStamp && earned > 0 && <Stars n={earned} size={17} />}
        {newExpressions.length > 0 && <div className="ended-sub">{L("Naujų frazių užrašinėje: {n}", { n: newExpressions.length })}</div>}
      </div>}
      {stayOnLawn && <button className="btn ended-continue" onClick={close}><Icon name="walk" size={18} /> {L("Tęsti")}</button>}
      {!baristaOffer && !photoAccepted && modeAction}
      {light ? (
        <div className="sit-actions">
          <button className="btn" onClick={startNext}><Icon name="arrowRight" size={18} /> {L("Kita situacija")}</button>
          <button className="btn soft" onClick={restart}><Icon name="restart" size={18} /> {L("Dar kartą")}</button>
          <button className="btn ghost" onClick={showAll}><Icon name="list" size={18} /> {L("Visos situacijos")}</button>
        </div>
      ) : completed || stayOnLawn ? (
        <>
          {photoAccepted ? <div className="ended-main">
            <button className="btn" onClick={close}><Icon name="walk" size={18} /> {L("Tęsti")}</button>
          </div> : !stayOnLawn && next && <EndDestination sit={next} close={close} />}
          <div className="sit-actions ended-secondary">
            {!stayOnLawn && <div>
              {!photoAccepted && <button className="btn soft small" onClick={close}><Icon name="walk" size={17} /> {L("Tęsti")}</button>}
              {nextId && <button className="btn ghost small" onClick={startNext}><Icon name="arrowRight" size={17} /> {L("Kita situacija")}</button>}
            </div>}
            <div>
              <button className="btn ghost small" onClick={showAll}><Icon name="list" size={17} /> {L("Visos situacijos")}</button>
              <button className="btn ghost small" onClick={restart}><Icon name="restart" size={17} /> {L("Dar kartą")}</button>
            </div>
          </div>
          {stayOnLawn && next && <EndDestination sit={next} close={close} />}
        </>
      ) : (
        <>
          <div className="ended-main">
            <button className={"btn" + (modeOffer && !baristaOffer ? " soft" : "")} onClick={close}><Icon name="walk" size={18} /> {L("Tęsti")}</button>
            <button className="btn soft" onClick={startNext}><Icon name="arrowRight" size={18} /> {L("Kita situacija")}</button>
          </div>
          <div className="sit-actions">
            <button className="btn soft small" onClick={restart}><Icon name="restart" size={17} /> {L("Dar kartą")}</button>
            <button className="btn ghost small" onClick={showAll}><Icon name="list" size={17} /> {L("Visos situacijos")}</button>
          </div>
        </>
      )}
      {baristaOffer && modeAction}
      <button className="copy-link" onClick={() => copyConversation(sit)}><Icon name="clipboard" size={17} /> {L("Kopijuoti pokalbį mokytojui")}</button>
    </div>
  );
}

export function EndDestination({ sit, close, label }: { sit: SituationMeta; close: () => void; label?: string }) {
  const { title, where } = objectiveLabels(sit);
  const phone = isPhone(sit);
  const go = () => {
    if (!phone) { walkToSituation(sit.id, close); return; }
    game?.setObjective(sit.id);
    close();
    useStore.getState().setHud({ panel: "phone" });
  };
  return <div className="ended-destination" data-sit={sit.id}>
    <span className="place-ico"><Icon name={sitIcon(sit)} size={23} /></span>
    <div>
      <b>{title.split(" ").map((word, i) => <Fragment key={i}>{i > 0 && " "}<span>{word}</span></Fragment>)}</b>
      <small>{where}</small>
    </div>
    <button className="btn" onClick={go}>
      <Icon name={phone ? "smartphone" : "walk"} size={18} /> {phone ? L("Paskambinti") : label ?? L("Nuvesk mane")}
    </button>
  </div>;
}

/** Identity and place stay one tap away without consuming the sentence/answer space. */
function NpcInfo({ sit }: { sit: SituationDef }) {
  const intro = useStore((s) => s.conv.introOverride) ?? sit.intro;
  const npcId = useStore((s) => s.conv.npcId);
  const run = useStore((s) => s.conv.run);
  const npc = NPCS[npcId];
  const [tapped, setTapped] = useState(false);
  const [hover, setHover] = useState(false);
  const [focused, setFocused] = useState(false);
  const dismissed = useRef(false);
  const open = tapped || hover || focused;
  const close = () => { dismissed.current = true; setTapped(false); setHover(false); setFocused(false); };
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { close(); dismissed.current = false; }, [run]);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) close(); };
    const escape = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); } };
    document.addEventListener("pointerdown", outside);
    window.addEventListener("keydown", escape, true);
    return () => { document.removeEventListener("pointerdown", outside); window.removeEventListener("keydown", escape, true); };
  }, [open]);
  const ltRole = npc?.role.lt.toLowerCase() !== npc?.role.en.toLowerCase() ? npc?.role.lt : null;
  return <div className="npc-info" ref={ref}
    onPointerLeave={(e) => { if (e.pointerType === "mouse") { setHover(false); dismissed.current = false; } }}
    onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) close(); }}>
    <button className="npc-info-button" data-pad-focus-opens aria-label={L("Apie pašnekovą")} aria-expanded={open} aria-controls="npc-info-card"
      onPointerEnter={(e) => { if (e.pointerType === "mouse" && !dismissed.current) setHover(true); }}
      onFocus={(e) => setFocused(e.currentTarget.matches(":focus-visible"))} onClick={() => { dismissed.current = false; setTapped(!tapped); }}>
      <span aria-hidden="true">i</span>
    </button>
    <SectionHelpButton className="npc-info-button" onOpen={close} />
    {open && <div className="npc-info-card" data-pad-scope="info" id="npc-info-card" role="region" aria-label={L("Apie pašnekovą")}>
      <div className="npc-identity">
        <div className="avatar" style={{ background: avatarColor(npcId) }}>{(npc?.name ?? "?").replace(/^(Mr\.|Ms\.|Mrs\.|Officer) /, "").charAt(0)}</div>
        <div className="who"><b>{npc?.name}</b><span className="role"><em lang={TL}>{roleSaid(npc)}</em>{ltRole && <small lang={EDITION.helper}>{ltRole}</small>}</span></div>
        <button className="close-x" data-pad-back onClick={close} aria-label={L("Uždaryti informaciją")}><Icon name="close" size={20} /></button>
      </div>
      <p className="place" lang={EDITION.helper}>{sit.mode === "video" ? L("Vaizdo skambutis") : placeLtNamed(sit.location)}</p>
      {intro && <p className="scene-intro-text" lang={EDITION.helper}>{sceneText(intro, useStore.getState().progress.profile?.gender ?? "m")}</p>}
      {EDITION.reports && <ReportProblem />}
    </div>}
  </div>;
}

function AudioRecovery() {
  const turnId = useStore((s) => s.conv.speaking);
  const playback = useSyncExternalStore(audio.subscribe, audio.getState);
  const required = useSyncExternalStore(audio.subscribe, audio.getRequiredRecovery);
  const state = required ?? playback;
  if (state !== "blocked" && state !== "unavailable") return null;
  return <div className="audio-recovery" role="status" data-required-audio-action={required ? "" : undefined}>
    <span>{state === "blocked" ? L("Spausk „Klausyti“, kad įrašas tęstųsi.") : L("Balso įrašo nepavyko paleisti. Spausk „Bandyti dar“.")}</span>
    <button className="btn small" onClick={required ? () => audio.retryRequiredLine(turnId) : audio.retry}><Icon name="speaker" size={18} />{state === "blocked" ? L("Klausyti") : L("Bandyti dar")}</button>
    {state === "unavailable" && <>
      {audio.canUseBrowserVoice() && <button className="link-btn" onClick={audio.useBrowserVoice}>{L("Klausyti įrenginio balsu")}</button>}
    </>}
    {(required || state === "unavailable") && <button className="link-btn" onClick={required ? () => audio.readRequiredLine(turnId) : audio.continueReading}>{L("Tęsti skaitant")}</button>}
  </div>;
}

/** Plain-text copy of the conversation, for students to send to the teacher (nothing is uploaded). */
async function copyConversation(sit: SituationDef) {
  const conv = useStore.getState().conv;
  const when = new Date().toLocaleString("lt-LT");
  const lines = conv.transcript.map((l) => l.who === "npc"
    ? `${NPCS[l.npc ?? ""]?.name ?? "NPC"}: ${l.sentence?.en ?? ""}`
    : l.who === "you" ? `${L("Aš:")} ${l.text ?? ""}${l.understood ? "" : "   ← " + L("NEATPAŽINTA")}` : "");
  const text = [L("English World – „{title}“ ({en}) · {when}", { title: sit.title.lt, en: sit.title.en, when }), "", ...lines.filter(Boolean)].join("\n");
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch {
    const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select();
    try { ok = document.execCommand("copy"); } catch { ok = false; }
    ta.remove();
  }
  showToast(ok ? { kind: "success", icon: "clipboard", title: L("Pokalbis nukopijuotas"), body: L("Įklijuok jį žinutėje mokytojui (Ctrl/Cmd + V)."), ms: 5000 }
    : { kind: "info", title: L("Nepavyko nukopijuoti"), body: L("Padaryk ekrano nuotrauką ir atsiųsk ją mokytojui.") });
}

/** Consecutive lines of the same NPC (one turn) are shown as one message. */
function groupLines(lines: TranscriptLine[]): TranscriptLine[][] {
  const out: TranscriptLine[][] = [];
  for (const l of lines) {
    const last = out[out.length - 1];
    if (last && l.who === "npc" && last[0].who === "npc" && last[0].npc === l.npc && l.sentence && last[0].sentence) last.push(l);
    else out.push([l]);
  }
  return out;
}

type PartnerFooter = { more?: ReactNode; preview?: ReactNode };

function NpcGroup({ lines, speakingId, lt, ipa, nat, reveal, footer }: { lines: TranscriptLine[]; speakingId: number | null; lt: boolean; ipa: boolean; nat: boolean; reveal: Record<number, boolean>; footer?: PartnerFooter }) {
  const situationId = useStore((s) => s.conv.sitId);
  const npc = NPCS[lines[0].npc!];
  const replay = (slow: boolean) => void replayNpc(lines, slow);
  return (
    <div className="msg npc">
      <div className="meta">
        <span>{npc?.name}</span>
        <ReplayButtons replay={replay} />
        {footer?.more}
      </div>
      <div className="bubble">
        <div className="bubble-content">
          {lines.map((l) => (
            <div className={"bubble-part" + (l.id === speakingId ? " speaking" : "")} key={l.id}>
              <Interlinear s={l.sentence!} source={{ situationId, speakerId: l.npc }} lt={lt || !!reveal[l.id]} ipa={ipa} nat={nat || !!reveal[l.id]} natTip />
            </div>
          ))}
        </div>
        {footer?.preview}
      </div>
    </div>
  );
}

/** "Say it again" and "slower" next to what a person said. */
function ReplayButtons({ replay }: { replay: (slow: boolean) => void }) {
  const speaking = useStore((s) => s.conv.phase === "npc");
  return (
    <>
      <button disabled={speaking} onClick={() => replay(false)} title={L("Pakartoti")} aria-label={L("Pakartoti")}><Icon name="speaker" size={18} /></button>
      <button disabled={speaking} onClick={() => replay(true)} title={L("Lėčiau")} aria-label={L("Lėčiau")}><Icon name="turtle" size={23} /></button>
    </>
  );
}

/** Mission checklist: progress, what to do now, and the full list on tap. */
function Mission() {
  const conv = useStore((s) => s.conv);
  const [open, setOpen] = useState(false);
  const items = conv.checklist;
  if (!items.length) return null;
  const done = items.filter((i) => i.done).length;
  const cur = items.find((i) => i.current) ?? items.find((i) => !i.done);
  const announceCompletion = conv.completed && !isRuinsChat(conv.sitId);
  return (
    <div className={"mission" + (announceCompletion ? " complete" : "")}>
      <button className="mission-bar" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="mission-count">{done}/{items.length}</span>
        <span className="mission-dots" aria-hidden>{items.map((i) => <i key={i.id} className={i.done ? "d" : i.current ? "c" : ""} />)}</span>
        <span className="mission-now">{announceCompletion ? <><Icon name="check" size={17} strokeWidth={2.25} className="done-ico" /> {L("Užduotis įvykdyta!")}</> : !conv.completed && cur ? toImperative(cur.lt) : ""}</span>
        <Icon name="chevronDown" size={18} className="chev" />
      </button>
      {open && (
        <ol className="mission-list">
          {items.map((i) => <li key={i.id} className={i.done ? "d" : i.current ? "c" : ""}><span className="mk"><Icon name={i.done ? "check" : i.current ? "arrowRight" : "ring"} size={16} strokeWidth={i.done ? 2.25 : 2} /></span>{toImperative(i.lt)}</li>)}
        </ol>
      )}
    </div>
  );
}

/** The corridor: what to do now (one instruction) and 2–3 model answers to listen to and say. */
/** What the card offers to say at the learner's turn: the step's own model answers; when it has none (they need
 *  something the game doesn't know yet), the "more phrases" groups' answers, and the button for them is hidden;
 *  when nothing complete can be made at all, the sentence frames with "…" for the learner's own words (their last
 *  name, a spelling) with how to say it. The card is never left with nothing but its goal. */
export interface TurnAnswers { examples: Sentence[]; frames: { s: Sentence; note?: string }[]; moved: boolean }
function turnAnswers(sit: SituationDef, conv: ReturnType<typeof useStore.getState>["conv"], formal: boolean, gender: "m" | "f"): TurnAnswers {
  const none: TurnAnswers = { examples: [], frames: [], moved: false };
  if (conv.phase !== "you" || !conv.suggest.length) return none;
  const sg = conv.suggest[Math.min(conv.focus, conv.suggest.length - 1)];
  const groupOf = (id: string) => sit.hints[id] ?? GLOBAL.hints[id];
  const lastNpc = [...conv.transcript].reverse().find((l) => l.who === "npc" && l.npc)?.npc ?? conv.npcId;
  const o = { formal, gender, npcGender: NPCS[lastNpc]?.gender ?? "f", vars: exampleVars() } as const;
  const own = sg.hint && groupOf(sg.hint) ? modelAnswers(sit, groupOf(sg.hint), conv.chosen[sg.hint], o, 3) : [];
  if (own.length) return { ...none, examples: own };
  const more = conv.hints.filter((id) => id !== "g_clarify" && id !== sg.hint && groupOf(id));
  const examples: Sentence[] = [];
  for (const id of more) for (const s of modelAnswers(sit, groupOf(id), conv.chosen[id], o, 3)) if (examples.length < 3 && !examples.some((e) => e.en === s.en)) examples.push(s);
  if (examples.length) return { ...none, examples, moved: true };
  const frames: TurnAnswers["frames"] = [];
  for (const id of [sg.hint, ...more]) if (id && groupOf(id)) for (const f of answerFrames(sit, groupOf(id), conv.chosen[id], o, 3)) if (frames.length < 3 && !frames.some((x) => x.s.en === f.s.en)) frames.push(f);
  return { ...none, frames, moved: frames.length > 0 };
}

function Guide({ sit, formal, gender, turn }: { sit: SituationDef; formal: boolean; gender: "m" | "f"; turn: TurnAnswers }) {
  const conv = useStore((s) => s.conv);
  const settings = useStore((s) => s.settings);
  const setConv = useStore((s) => s.setConv);
  const [allChips, setAllChips] = useState(false);
  const guideRef = useRef<HTMLDivElement>(null);
  const revealPick = useRef(false);
  const revealPrompt = useRef(false);
  useLayoutEffect(() => {
    if (!revealPick.current) return;
    revealPick.current = false;
    const guide = guideRef.current;
    const reply = guide?.querySelector<HTMLElement>(".guide-examples .gx");
    const scroll = guide?.closest<HTMLElement>(".yt-scroll");
    if (!reply || !scroll) return;
    // Measure the reply layout after React has replaced the examples for the chosen item.
    scroll.closest(".convo")?.querySelector(".transcript")?.dispatchEvent(
      new CustomEvent("conversation-show-choices", { detail: { first: false, picked: true } }),
    );
    scroll.scrollTop += reply.getBoundingClientRect().top - scroll.getBoundingClientRect().top - 4;
  }, [conv.chosen]);

  useLayoutEffect(() => {
    if (!revealPrompt.current) return;
    revealPrompt.current = false;
    const guide = guideRef.current;
    const firstChip = guide?.querySelector<HTMLElement>(".chips .chip");
    const scroll = guide?.closest<HTMLElement>(".yt-scroll");
    if (!firstChip || !scroll) return;
    scroll.closest(".convo")?.querySelector(".transcript")?.dispatchEvent(
      new CustomEvent("conversation-show-choices", { detail: { first: false, picked: true } }),
    );
    const alignChip = () => {
      scroll.scrollTop += firstChip.getBoundingClientRect().top - scroll.getBoundingClientRect().top - 4;
    };
    alignChip();
    // A touch on the alternative prompt can finish scrolling after React commits the new chips.
    const frame = requestAnimationFrame(alignChip);
    return () => cancelAnimationFrame(frame);
  }, [conv.focus]);

  // hiding the guide mid-practice stops it (the mic is never left on unseen)
  useEffect(() => () => {
    const p = useStore.getState().conv.practice;
    if (p && (p.status === "playing" || p.status === "listening")) game?.activeSession?.stopListening();
  }, []);
  if (conv.phase !== "you" || !conv.suggest.length) return null;
  const focus = Math.min(conv.focus, conv.suggest.length - 1);
  const sg = conv.suggest[focus];
  const groupId = sg.hint;
  const group = groupId ? sit.hints[groupId] ?? GLOBAL.hints[groupId] : undefined;
  const examples = turn.examples;
  const opts = optionEntities(sit, sg.options);
  const shown = allChips || opts.length <= 7 ? opts : opts.slice(0, 6);
  return (
    <div ref={guideRef} className="guide">
      <div className="guide-task" tabIndex={0}><Icon name="next" size={24} className="task-ico" /><span>{toImperative(sg.lt)}</span></div>
      {opts.length > 0 && groupId && (
        <div className="chips">
          {shown.map((e) => {
            const on = conv.chosen[groupId] === e.id;
            return <button key={e.id} className={"chip" + (on ? " on" : "")} aria-pressed={on} onClick={() => {
              const chosen = { ...conv.chosen };
              if (on) delete chosen[groupId];
              else chosen[groupId] = e.id;
              revealPick.current = true;
              setConv({ chosen });
            }}>{on && <Icon name="check" size={15} strokeWidth={2.25} />}<span>{chipLabel(e, gender === "f")}</span></button>;
          })}
          {shown.length < opts.length && <button className="chip" onClick={() => setAllChips(true)}>+{opts.length - shown.length}</button>}
        </div>
      )}
      {examples.length > 0 && (
        <div className="guide-examples">
          {examples.map((ex, i) => <GuideExample key={i} ex={ex} index={i} settings={settings} />)}
        </div>
      )}
      {turn.frames.length > 0 && (
        <div className="guide-examples guide-frames">
          {turn.frames.map((f, i) => (
            <div className="gx" key={i}>
              <div className="gx-text" tabIndex={0}>
                <Interlinear s={f.s} lt={settings.sayLt} ipa={settings.sayIpa} compactNat />
                {f.note && <div className="note">{f.note}</div>}
              </div>
            </div>
          ))}
          <div className="note own">{L("Vietoje „…“ pasakyk savo žodžius.")}</div>
        </div>
      )}
      {conv.suggest.length > 1 && (
        <div className="guide-alt">
          <span>{L("Arba:")}</span>
          {conv.suggest.map((x, i) => i === focus ? null : <button key={i} onClick={() => {
              revealPrompt.current = !!x.options;
              setAllChips(false);
              setConv({ focus: i });
            }}>{toImperative(x.lt)}</button>)}
        </div>
      )}
    </div>
  );
}

function GuideExample({ ex, index, settings }: {
  ex: Sentence; index: number; settings: Pick<Settings, "sayLt" | "sayIpa" | "textSize">;
}) {
  const rowRef = useRef<HTMLDivElement>(null);
  const buttonsRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const [inline, setInline] = useState(false);
  const { sayLt, sayIpa, textSize } = settings;
  const lastWord = ex.units.at(-1)?.en;
  const lastSaved = useCards((s) => !!lastWord && s.keys.has(cardKey(lastWord)));

  const measure = useCallback(() => {
    if (ANSWER_PANEL_V2) return;
    const row = rowRef.current;
    const buttons = buttonsRef.current;
    const phrase = textRef.current?.querySelector<HTMLElement>(".il");
    if (!row || !buttons || !phrase) return;
    const [speaker, mic] = buttons.children;
    if (!speaker || !mic) return;

    const rowGap = parseFloat(getComputedStyle(row).columnGap);
    const buttonGap = parseFloat(getComputedStyle(buttons).columnGap);
    const controlsWidth = speaker.getBoundingClientRect().width + mic.getBoundingClientRect().width + buttonGap;
    const availableWidth = row.getBoundingClientRect().width - controlsWidth;

    // Measure the actual units at their intrinsic width before either layout constrains them. The one-line
    // measurement can shorten the list for a moment; keep the scroller from clamping its position meanwhile.
    const scroller = row.closest<HTMLElement>(".yt-scroll");
    const scrollTop = scroller?.scrollTop;
    phrase.style.inlineSize = "max-content";
    const { width, left } = phrase.getBoundingClientRect();
    const savedDot = phrase.querySelector(".u:last-child .u-dot");
    const savedDotEnd = savedDot ? savedDot.getBoundingClientRect().right - left : 0;
    const star = phrase.querySelector(".nat-star");
    let starEnd = 0;
    if (star) {
      // The star's tap area extends past the glyph and takes no space in max-content.
      const hitArea = getComputedStyle(star, "::before");
      starEnd = star.getBoundingClientRect().left - left + parseFloat(hitArea.left) + parseFloat(hitArea.width);
    }
    phrase.style.removeProperty("inline-size");
    if (scroller && scrollTop !== undefined && scroller.scrollTop !== scrollTop) scroller.scrollTop = scrollTop;
    setInline(phraseFitsInline(availableWidth, width, rowGap, starEnd, savedDotEnd));
  }, []);

  useLayoutEffect(measure, [measure, ex, sayLt, sayIpa, textSize, lastSaved]);
  useLayoutEffect(() => {
    if (ANSWER_PANEL_V2) return;
    const row = rowRef.current;
    const buttons = buttonsRef.current;
    if (!row || !buttons) return;
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    observer.observe(buttons);
    document.fonts?.addEventListener("loadingdone", measure);
    window.addEventListener("orientationchange", measure);
    return () => {
      observer.disconnect();
      document.fonts?.removeEventListener("loadingdone", measure);
      window.removeEventListener("orientationchange", measure);
    };
  }, [measure]);

  return (
    <div ref={rowRef} className={ANSWER_PANEL_V2 || inline ? "gx gx-inline" : "gx"} style={{ "--scale": textSize } as CSSProperties}>
      <div ref={buttonsRef} className="gx-btns">
        <button className="play" onClick={() => { game?.activeSession?.stopListening(); playVoice(coachVoice(useStore.getState().progress.profile?.gender), 1, ex.say); }} title={L("Klausyti")} aria-label={L("Klausyti")}><Icon name="speaker" size={19} /></button>
        <RepeatButton ex={ex} />
      </div>
      <div ref={textRef} className="gx-text" tabIndex={0} role="region" aria-label={L("Atsakymo pavyzdys {n}", { n: index + 1 })}>
        <Interlinear s={ex} lt={sayLt} ipa={sayIpa} compactNat />
        <RepeatResult en={ex.en} />
      </div>
    </div>
  );
}

function CallClock({ ended }: { ended: boolean }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (ended) return;
    const start = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [ended]);
  return <span className="clock" role="timer">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</span>;
}

function PhoneCallHeader() {
  const { npcId, sitId, phase, speaking, transcript, introOpen } = useStore((s) => s.conv);
  const call = transcript.length === 0 ? PHONE_CALLS[sitId] : undefined;
  const callerId = call?.npc ?? npcId;
  const portrait = usePortrait(callerId);
  const name = NPCS[callerId]?.name ?? "";
  const ended = phase === "ended";
  return (
    <div className={ended ? "call-strip phone" : "phone-call-header"}>
      {ended ? <>{L("Skambutis baigtas")} · </> : <>
        <span className="phone-call-face" aria-hidden="true" style={portrait ? undefined : { "--caller-color": avatarColor(callerId) } as CSSProperties}>
          {portrait ? <img src={portrait} alt="" /> : name.replace(/^(Mr\.|Ms\.|Mrs\.|Officer) /, "").charAt(0)}
        </span>
        <div className="phone-call-identity">
          <strong>{call?.name ?? name}</strong>
          <small><Icon name="phoneCall" size={13} /> {L("Skambutis")}</small>
        </div>
        <span className="phone-call-wave" data-speaking={speaking !== null} aria-hidden="true"><i /><i /><i /></span>
      </>}
      {!introOpen && <CallClock ended={ended} />}
    </div>
  );
}

/** The participant strip for video calls and the light mode's call screen. */
function CallStrip({ sit }: { sit: SituationDef }) {
  const conv = useStore((s) => s.conv);
  const name = useStore((s) => normalizeLearnerName(s.progress.profile?.name)) || L("Tu");
  const ended = conv.phase === "ended";
  const clock = <CallClock ended={ended} />;
  const speakingNpc = conv.transcript.find((l) => l.id === conv.speaking)?.npc;
  const listening = ["listening", "starting", "reconnecting"].includes(conv.mic.status);
  if (sit.mode === "phone") {
    return <div className="call-strip phone">{ended ? L("Skambutis baigtas") : <><span className="dot" /> {L("Skambutis")}</>} · {clock}</div>;
  }
  const people = [sit.npc, ...(sit.npcs ?? [])].filter((id, i, a) => NPCS[id] && a.indexOf(id) === i);
  return (
    <div className="call-strip video" aria-label={L("Vaizdo skambutis")}>
      {people.map((id) => (
        <div key={id} className={"tile" + (speakingNpc === id ? " talking" : "")}>
          <span className="face" style={{ background: avatarColor(id) }}>{NPCS[id].name.charAt(0)}</span>
          <span className="nm">{NPCS[id].name}</span>
        </div>
      ))}
      <div className={"tile you" + (listening ? " talking" : "")}>
        <span className="face" style={{ background: "#1f6f78" }}>{[...name][0]}</span>
        <span className="nm">{name}</span>
      </div>
      {clock}
    </div>
  );
}


function optionEntities(sit: SituationDef, options?: string | string[]): EntityDef[] {
  if (!options) return [];
  const all = Object.values(sit.entities || {}).flat();
  if (Array.isArray(options)) return options.map((id) => all.find((e) => e.id === id)).filter(Boolean) as EntityDef[];
  return sit.entities?.[options] ?? [];
}

function Line({ l, speaking, lt, ipa, nat, animateMatch, footer }: { l: TranscriptLine; speaking: boolean; lt: boolean; ipa: boolean; nat: boolean; animateMatch: boolean; footer?: PartnerFooter }) {
  const situationId = useStore((s) => s.conv.sitId);
  const sayLt = useStore((s) => s.settings.sayLt);
  const sayIpa = useStore((s) => s.settings.sayIpa);
  if (l.who === "npc" && l.sentence) {
    const npc = NPCS[l.npc!];
    const replay = (slow: boolean) => void replayNpc([l], slow);
    return (
      <div className="msg npc">
        <div className="meta">
          <span>{npc?.name}</span>
          <ReplayButtons replay={replay} />
          {footer?.more}
        </div>
        <div className="bubble">
          <div className="bubble-content">
            <div className={"bubble-part" + (speaking ? " speaking" : "")}>
              <Interlinear s={l.sentence} source={{ situationId, speakerId: l.npc }} lt={lt} ipa={ipa} nat={nat} natTip />
            </div>
          </div>
          {footer?.preview}
        </div>
      </div>
    );
  }
  if (l.who === "you") {
    const matched = l.answerDisplay === "matched";
    const clarify = l.answerDisplay === "clarify";
    const retry = l.answerDisplay === "retry";
    const accepted = matched || (l.answerDisplay === undefined && l.understood);
    const appearance = matched ? " matched" : clarify ? " clarify" : retry ? " miss retry" : l.understood ? "" : " miss";
    return (
      <div className={"msg you" + appearance}>
        <div className="bubble">
          {l.via && <Via via={l.via} />}
          {l.sentence?.units.length && (sayLt || sayIpa)
            ? <Interlinear s={l.sentence} source={{ situationId }} lt={sayLt} ipa={sayIpa} compactNat />
            : <span lang={TL}>{clarify ? Lx("„{heard}“", { heard: l.text }) : l.text}</span>}
          {accepted && <span className={"ok" + (animateMatch ? " appear" : "")}><Icon name="check" size={matched ? 24 : 14} strokeWidth={2.5} label={L("Suprasta")} /></span>}
          {retry && <Icon name="restart" size={17} className="retry-mark" label={L("Bandyti dar")} />}
        </div>
      </div>
    );
  }
  return null;
}

// --------------------------------------------------------------------------------------------

function Hints({ sit, formal, gender }: { sit: SituationDef; formal: boolean; gender: "m" | "f" }) {
  const keyboardHints = useKeyboardHints();
  const conv = useStore((s) => s.conv);
  const settings = useStore((s) => s.settings);
  const setConv = useStore((s) => s.setConv);
  const used = useStore((s) => sitProgress(s.progress, sit.id).used);
  const open = conv.openHint !== null;
  const focused = conv.suggest[conv.focus]?.hint;
  const pickedGroup = focused && conv.chosen[focused] ? focused : undefined;
  const groups = useMemo(() => {
    if (pickedGroup) return [[pickedGroup, sit.hints[pickedGroup] ?? GLOBAL.hints[pickedGroup]]] as [string, HintGroup][];
    const ids = [...conv.hints];
    if (conv.openHint && !ids.includes(conv.openHint)) ids.unshift(conv.openHint);
    const own = ids.map((id) => [id, sit.hints[id] ?? GLOBAL.hints[id]] as [string, HintGroup | undefined]).filter((x) => x[1]) as [string, HintGroup][];
    // the open group first
    own.sort((a, b) => (a[0] === conv.openHint ? -1 : b[0] === conv.openHint ? 1 : 0));
    return own;
  }, [conv.hints, conv.openHint, pickedGroup, sit]);

  return (
    <div className="hints">
      <button className={"hint-toggle" + (open ? " open" : "")} onClick={() => setConv({ openHint: open ? null : (conv.hints[0] ?? "g_clarify") })} aria-expanded={open}>
        <Icon name="bulb" size={21} className="bulb" /> <span>{L(ANSWER_PANEL_V2 ? "Daugiau variantų" : "Daugiau frazių")}</span> {keyboardHints && <span className="key">(H)</span>}<Icon name="chevronDown" size={18} className="chev" />
      </button>
      {open && (
        <div>
          {groups.map(([id, g]) => <HintGroupView key={id} id={id} g={g} sit={sit} formal={formal} gender={gender} chosen={conv.chosen[id]} lt={settings.sayLt} ipa={settings.sayIpa} used={used} />)}
          {!conv.hints.includes("g_clarify") && (
            <details className="hint-group">
              <summary className="hint-summary">{L("Visada naudinga: paprašyti pakartoti, lėčiau, paraidžiui…")}</summary>
              <HintGroupView id="g_clarify" g={GLOBAL.hints.g_clarify} sit={sit} formal={formal} gender={gender} lt={settings.sayLt} ipa={settings.sayIpa} used={used} />
            </details>
          )}
        </div>
      )}
    </div>
  );
}

function HintGroupView({ id, g, sit, formal, gender, chosen, lt, ipa, used }: { id: string; g: HintGroup; sit: SituationDef; formal: boolean; gender: "m" | "f"; chosen?: string; lt: boolean; ipa: boolean; used: string[] }) {
  // In hints the learner speaks: {m:…|f:…} is the learner, {sm:…|sf:…} the NPC being spoken to
  // (the one who spoke last, e.g. Dan or Nora at dinner).
  const conv = useStore.getState().conv;
  const lastNpc = [...conv.transcript].reverse().find((l) => l.who === "npc" && l.npc)?.npc ?? conv.npcId;
  const npcGender = NPCS[lastNpc]?.gender ?? "f";
  const look = hintEntityLookup(sit, g);
  const selected = chosen === undefined ? undefined : look(chosen);
  const ents = g.slot ? sit.entities?.[g.slot] ?? [] : [];
  const examples = g.examples?.length ? g.examples : ents.slice(0, 4).map((e) => e.id);
  const { name, surname } = exampleVars();
  const items = hintItemsForChoice(g, chosen, selected).map(({ it, i }) => {
    const pool = ents.filter((e) => !it.only || it.only(e));
    let ex = selected?.id;
    if (!ex && g.slot) ex = examples.find((x) => pool.some((e) => e.id === x) && examples.indexOf(x) === i % examples.length) ?? pool.find((e) => examples.includes(e.id))?.id ?? pool[0]?.id;
    let gap: Sentence | null = null, full: Sentence | null = null;
    try {
      gap = compose(it.s, { name: "…" }, { look, addressee: gender, speaker: npcGender, formal });
      full = compose(it.s, { X: ex, name, surname, letters: surname }, { look, addressee: gender, speaker: npcGender, formal });
    } catch { return null; }
    return { it, gap, full, hasGap: gap.en !== full.en };
  }).filter(Boolean) as { it: any; gap: Sentence; full: Sentence; hasGap: boolean }[];

  return (
    <div className="hint-group">
      <h4>{g.lt}</h4>
      {items.map(({ it, gap, full, hasGap }, i) => (
        <div className={"hint-row" + (used.includes(it.id) ? " used" : "")} key={it.id + i}>
          {hasGap && <div className="pat"><span lang={TL}>{renderGap(gap.en)}</span>{it.register && <span className={"tag " + it.register}>{it.register === "polite" ? L("mandagu") : it.register === "casual" ? L("laisviau") : ""}</span>}</div>}
          <div className="ex">
            <Interlinear s={full} lt={lt} ipa={ipa} compactNat />
            {!hasGap && it.register && <span className={"tag " + it.register}>{it.register === "polite" ? L("mandagu") : L("laisviau")}</span>}
            {(variety() === "spain" && it.noteSpain || it.note || ownNameNote(it.s.en)) && <div className="note">{[variety() === "spain" && it.noteSpain || it.note, ownNameNote(it.s.en)].filter(Boolean).join(" ")}</div>}
          </div>
          <button className="play" onClick={() => { game?.activeSession?.stopListening(); playVoice(coachVoice(useStore.getState().progress.profile?.gender), 1, full.say); }} title={L("Klausyti")} aria-label={L("Klausyti")}><Icon name="speaker" size={20} /></button>
        </div>
      ))}
    </div>
  );
}

const VIA: Record<NonNullable<TranscriptLine["via"]>, [IconName, string]> = {
  voice: ["mic", L("Pasakyta balsu")],
  typed: ["keyboard", L("Parašyta")],
  picked: ["bulb", L("Pasirinkta iš pasiūlymų")],
  helped: ["bulb", L("Pasirinkta, kai nepavyko pasakyti")],
};
/** How the learner answered: a tiny mic (spoken) or keyboard (typed) in the bubble. */
function Via({ via }: { via: NonNullable<TranscriptLine["via"]> }) {
  const [icon, label] = VIA[via];
  return <span className="via" title={label}><Icon name={icon} size={15} strokeWidth={2} label={label} /></span>;
}

// --------------------------------------------------------------------------------------------
// "Did you mean…?" (after an answer that wasn't understood) and "Listen and repeat" (in the guide)

/** Words, with the marked ones highlighted (heard words not in the suggestion / model words not heard). */
function Marked({ words }: { words: (HeardWord | RepeatWord)[] }) {
  return <>{words.map((x, i) => <span key={i}>{i > 0 && " "}{("miss" in x ? x.miss : !x.ok) ? <mark className="hw-miss">{x.w}</mark> : x.w}</span>)}</>;
}

function DidYouMean({ guess, lt }: { guess: Guess; lt: boolean }) {
  // after two misses in a row the learner is never stuck: tap what you wanted to say, or skip this answer
  const via = guess.stuck ? "helped" : "picked";
  return (
    <div className="dym">
      <div className="dym-q">{guess.stuck ? L("Nepavyksta? Pasirink, ką norėjai pasakyti:") : L("Ar norėjai pasakyti:")}</div>
      {guess.options.map((o) => (
        <button key={o.en} className="dym-opt" data-pad-answer onClick={() => game?.activeSession?.submit(o.en, [], via)}>
          <span className="dym-text">
            <span className="dym-en" lang={TL}>{o.en}</span>
            {lt && <span className="dym-lt" lang={EDITION.helper}>{o.nat}</span>}
          </span>
          <Icon name="arrowRight" size={18} className="dym-go" />
        </button>
      ))}
      <div className="dym-hint">{speechSupported() ? L("Paliesk sakinį arba pasakyk „yes“.") : L("Paliesk sakinį arba parašyk „yes“.")}
        {guess.stuck && <> <button className="link-btn" onClick={() => game?.activeSession?.submit(guess.options[0].en, [], "helped")}>{L("Praleisti")}</button></>}
      </div>
    </div>
  );
}

/** Practice plays the example, then listens once. While busy it stops or cancels. Icon only (owner, 29 Nov):
 *  the name lives in aria-label and title. */
function RepeatButton({ ex }: { ex: Sentence }) {
  const p = useStore((s) => s.conv.practice);
  if (!speechSupported()) return null;
  const state = p?.en === ex.en && (p.status === "playing" || p.status === "listening") ? p.status : null;
  const label = state === "listening" ? L("Baigti praktiką") : state === "playing" ? L("Atšaukti praktiką") : L("Praktikuotis");
  return (
    <button className={"rp-btn" + (state ? " " + state : "")} aria-pressed={!!state} aria-label={label}
      title={state ? label : L("Praktikuotis: paklausyk ir pakartok garsiai")}
      onClick={() => { const s = game?.activeSession; if (!s) return; if (state) s.stopPractice(); else s.practice(ex.en, ex.say); }}>
      <Icon name={state === "listening" ? "stop" : "mic"} size={18} />
    </button>
  );
}

const VERDICT = { great: L("Puiku!"), almost: L("Beveik!"), again: L("Pabandyk dar kartą") } as const;
const PRACTICE_STATUS = {
  playing: L("Klausyk…"),
  listening: L("Dabar tu – pakartok garsiai"),
  nothing: L("Nieko negirdėjau. Spausk mikrofoną prie pavyzdžio ir kalbėk."),
  denied: L("Leisk naršyklei naudoti mikrofoną ir bandyk dar."),
  error: L("Nepavyko išgirsti. Pabandyk dar kartą."),
};

/** Under a guide example: what happens now, then which words were said and a short verdict. */
function RepeatResult({ en }: { en: string }) {
  const p = useStore((s) => s.conv.practice);
  if (!p || p.en !== en) return null;
  const result = p.status === "done" ? p.result : undefined;
  const message = p.status === "done" ? result && VERDICT[result.verdict] : PRACTICE_STATUS[p.status];
  if (!message) return null;
  const listening = p.status === "listening";
  const waiting = listening || p.status === "playing";
  return (
    <div className={"rp-res" + (result ? " done " + result.verdict : waiting ? " wait" : "")}>
      <span className="rp-verdict" role="status">
        {listening ? <ListeningBars /> : !waiting && <Icon name={result?.verdict === "great" ? "check" : "restart"} size={17} strokeWidth={2.5} />}
        {message}
      </span>
      {listening && p.heard && <LiveQuote className="rp-heard" heard={p.heard} />}
      {result && <span className="rp-words" lang={TL}><Marked words={result.words} /></span>}
      {result && result.verdict !== "great" && <span className="rp-heard">{L("Girdėjau:")} <span lang={TL}>{Lx("„{heard}“", { heard: p.heard })}</span></span>}
    </div>
  );
}

function renderGap(en: string) {
  const parts = en.split("…");
  return parts.map((p, i) => <span key={i}>{p}{i < parts.length - 1 && <span className="gap">…</span>}</span>);
}

// --------------------------------------------------------------------------------------------

function MicButton({ capturing, supported, disabled }: { capturing: boolean; supported: boolean; disabled: boolean }) {
  const keyboardHints = useKeyboardHints();
  const label = L("Atsakyti balsu");
  const title = !supported ? whySpeechOff() ?? L("Balso atpažinimas šioje naršyklėje nepalaikomas")
    : capturing ? (keyboardHints ? L("Baigti atsakymą (tarpo klavišas)") : L("Baigti atsakymą"))
      : (keyboardHints ? L("Atsakyti balsu (tarpo klavišas)") : label);
  return (
    <button className={"mic" + (capturing ? " listening" : "")} disabled={disabled || !supported} aria-pressed={capturing}
      title={title} aria-label={label}
      onClick={() => { const s = game?.activeSession; if (!s) return; if (capturing) s.finishListening(); else s.listen(); }}>
      {capturing ? <Icon name="stop" size={24} /> : <Icon name="mic" size={24} />}
      <span>{label}</span>
    </button>
  );
}

const MIC = <InlineIcon name="mic" label={L("mikrofono mygtuką")} />;
const KEYS = <InlineIcon name="keyboard" label={L("klaviatūra")} />;

function ListeningBars() {
  return <span className="listening-bars" aria-hidden="true"><i /><i /><i /></span>;
}

function LiveQuote({ className, heard }: { className: string; heard: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const quote = ref.current;
    if (quote) quote.scrollTop = quote.scrollHeight;
  }, [heard]);
  return <span className={className + " live-quote"} ref={ref} lang={TL} tabIndex={0}>{Lx("„{heard}“", { heard })}</span>;
}

function MicStatus({ capturing, supported, confirmationQuestion }: { capturing: boolean; supported: boolean; confirmationQuestion?: string }) {
  const keyboardHints = useKeyboardHints();
  const conv = useStore((s) => s.conv);
  const f = useStore((s) => s.progress.profile?.gender === "f");
  const m = conv.mic;
  const listening = capturing && (m.status === "listening" || m.status === "reconnecting");
  const confirming = conv.phase === "you" && confirmationQuestion;
  let title: string | undefined;
  let helper: ReactNode;
  let recoveryIcon: IconName | undefined;
  if (conv.phase === "npc") {
    helper = conv.typing || !supported ? L("Klausyk…") : L("Klausyk… (mikrofonas įsijungs, kai baigs kalbėti)");
  } else if (conv.phase === "thinking" || m.status === "processing") {
    helper = "…";
  } else if (!confirming) {
    if (!supported || m.status === "unsupported") {
      title = L("Rašyk atsakymą");
      helper = whySpeechOff() ?? L("Ši naršyklė neturi balso atpažinimo (Chrome, Edge ir Safari turi).");
      recoveryIcon = "keyboard";
    } else if (conv.typing) {
      title = L("Rašyk atsakymą");
      helper = Lx("Jei nori kalbėti, spausk {mic}.", { mic: MIC });
    } else if (listening) {
      title = ANSWER_PANEL_V2 ? L("Klausau…") : L("Klausau – kalbėk {calmly}", { calmly: f ? L("neskubėdama") : L("neskubėdamas") });
      helper = L("Gali daryti pauzes – palauksiu.");
    } else if (capturing && m.status === "starting") {
      title = L("Jungiamas mikrofonas…");
    } else if (m.status === "denied") {
      title = L("Leisk naudoti mikrofoną");
      helper = Lx("Naršyklės adreso juostoje leisk mikrofoną ir spausk {mic} dar kartą. Arba rašyk {keys}.", { mic: MIC, keys: KEYS });
      recoveryIcon = "restart";
    } else if (m.status === "error") {
      title = m.error === "network" ? L("Nepavyko prisijungti prie atpažinimo") : m.error === "audio-capture" ? L("Nerastas mikrofonas") : L("Klausymas nepavyko");
      helper = Lx("Spausk {mic} ir bandyk dar arba rašyk {keys}.", { mic: MIC, keys: KEYS });
      recoveryIcon = "restart";
    } else if (m.status === "nothing") {
      title = L("Nieko negirdėjau");
      const ready = f ? L("pasiruošusi") : L("pasiruošęs");
      helper = keyboardHints ? Lx("Spausk {mic} (arba tarpo klavišą), kai būsi {ready}.", { mic: MIC, ready }) : Lx("Spausk {mic}, kai būsi {ready}.", { mic: MIC, ready });
      recoveryIcon = "restart";
    } else if (conv.practice?.status === "playing") {
      helper = L("Klausyk…");
    } else if (conv.practice?.status !== "listening") {
      title = L("Tavo eilė");
      helper = keyboardHints ? Lx("Mikrofonas įsijungia automatiškai. Jei reikia bandyti dar kartą, spausk {mic} arba tarpo klavišą. Rašyti – {keys} (T).", { mic: MIC, keys: KEYS }) : Lx("Mikrofonas įsijungia automatiškai. Jei reikia bandyti dar kartą, spausk {mic}. Rašyti – {keys}.", { mic: MIC, keys: KEYS });
    }
  }
  return (
    <div className="mic-status" data-reading-hint={!confirming && !["denied", "error", "nothing"].includes(m.status) || undefined}>
      <div role="status">
        {confirming && <span className="confirmation-announcement">{confirmationQuestion}</span>}
        {title && <b>{listening && <ListeningBars />}{recoveryIcon && <Icon name={recoveryIcon} size={17} />}{title}</b>}
        {helper && <span className="sub">{helper}</span>}
      </div>
      {!ANSWER_PANEL_V2 && listening && m.heard && <LiveQuote className="heard" heard={m.heard} />}
    </div>
  );
}
