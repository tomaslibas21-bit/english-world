import { ANSWER_PANEL_V2 } from "./answerPanel";
import { normalizeLearnerName } from "../state/learnerName";
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { SceneIntro, sceneText } from "./SceneIntro";
import { isTownQuest } from "../content/townQuests";
import { PHOTO_WALK_SITUATION } from "../content/photo-walk-lines";
import { picturesOn, useStore, type Settings, type TranscriptLine } from "../state/store";
import { cardKey, useCards } from "../state/cards";
import { Interlinear } from "./Interlinear";
import { useTranscriptScroll } from "./conversationScroll";
import { usePartnerTurnSpace } from "./conversationSplit";
import { lastPartnerSentence, lithuanianCountForm, questionStart, useConversationRows } from "./conversationRows";
import { PhraseSave } from "./kit/PhraseSave";
import { NPCS } from "../content/npcs";
import { PHONE_CALLS } from "../content/phoneCalls";
import { coachVoice, npcVoice } from "../content/voices";
import { getSituation, KEEPER_SIT, SITUATION_BY_ID } from "../content/situations/catalog";
import { KIND, keepsakeFor } from "../content/keepsakes";
import { GLOBAL } from "../content/global";
import { placeLtNamed } from "../content/locations";
import { compose, type Sentence } from "../convo/compose";
import type { EntityDef, HintGroup, SituationDef, SituationMeta } from "../content/types";
import { audio } from "../game/audio";
import { game } from "../game/gameRef";
import { replayNpc } from "./replayNpc";
import { speechSupported, whySpeechOff } from "../convo/speech";
import { sitProgress, stars } from "../state/progress";
import { toImperative } from "./lt";
import { Icon, InlineIcon, KeepsakeIcon, Stars, type IconName } from "./icons";
import { isPhone, objectiveLabels, sitIcon, walkToSituation } from "./objective";
import { showToast, Toasts } from "./Toasts";
import { answerFrames, hintEntityLookup, hintItemsForChoice, hintVars, modelAnswers, ownNameNote, type Guess, type HeardWord, type RepeatWord } from "../convo/suggest";
import "./answer.css";
import {ReportProblem} from "./ReportProblem";
import { SectionHelpButton } from "./sectionHelp";
import { useKeyboardHints } from "./keyboardHints";
import { usePortrait } from "./usePortrait";

const KeeperAnswer = lazy(() => import("./KeeperAnswer"));
const activeSession = () => game?.activeSession;

const SENTENCES = { one: "sakinys", few: "sakiniai", many: "sakinių" } as const;
/** „Rodyti visą tekstą (dar 2 sakiniai) ↓“: how much of the partner's turn is still below. */
function moreTextLabel(sentences: number) {
  return sentences > 0 ? `Rodyti visą tekstą (dar ${sentences} ${SENTENCES[lithuanianCountForm(sentences)]}) ↓` : "Rodyti visą tekstą ↓";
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
  const capturing = conv.phase === "you" && !conv.typing && !conv.speechChoices?.length
    && ["starting", "listening", "reconnecting"].includes(conv.mic.status);
  const settings = useStore((s) => s.settings);
  const setSettings = useStore((s) => s.setSettings);
  const setConv = useStore((s) => s.setConv);
  const sit = getSituation(conv.sitId);
  const npc = NPCS[conv.npcId];
  const panelRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [typed, setTyped] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const typingFocusRun = useRef<number | null>(null);
  const recoveryRef = useRef<HTMLDivElement>(null);

  const lastAnswer = conv.transcript.findLast((line) => line.who === "you");
  const pendingChoices = conv.speechChoices?.length ? conv.speechChoices : undefined;
  const confirmationQuestion = pendingChoices && (pendingChoices.length > 1
    ? "Atpažinimo variantai skiriasi žodžiu „ne“. Ką norėjai pasakyti?"
    : "Ar teisingai išgirdo? Paspausk tekstą, kad išsiųstum, arba pataisyk.");
  const retry = lastAnswer?.answerDisplay === undefined ? conv.failures > 0 : lastAnswer.answerDisplay === "retry";
  const showMiss = !pendingChoices && retry && conv.phase === "you" && !!conv.lastHeard;
  const missKey = showMiss ? lastAnswer?.id ?? conv.lastHeard : null;
  const revealed = useRef<{ run: number; miss: typeof missKey; choices?: string[] }>({ run: conv.run, miss: null });

  const matchKey = conv.active && conv.phase !== "ended" && lastAnswer?.answerDisplay === "matched" ? `${conv.run}:${lastAnswer.id}` : null;
  const interruptMatch = conv.phase === "thinking" || !!pendingChoices || !!conv.practice
    || (conv.mic.status !== "off" && conv.mic.status !== "unsupported");
  const lastMatch = useRef(matchKey);
  const [matchEcho, setMatchEcho] = useState<string | null>(null);
  useEffect(() => {
    const newMatch = matchKey !== null && matchKey !== lastMatch.current;
    lastMatch.current = matchKey;
    if (!newMatch || interruptMatch) { setMatchEcho(null); return; }
    setMatchEcho(matchKey);
    const timer = setTimeout(() => setMatchEcho(null), 800);
    return () => clearTimeout(timer);
  }, [matchKey, interruptMatch]);

  usePartnerTurnSpace(scrollRef, conv);
  useTranscriptScroll(scrollRef, conv, settings);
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
  // Reveal each attempt's explanation in its own scroller, even when there are no suggestions.
  useLayoutEffect(() => {
    if (revealed.current.run !== conv.run) revealed.current = { run: conv.run, miss: null };
    if (pendingChoices ? pendingChoices === revealed.current.choices : missKey === null || missKey === revealed.current.miss) return;
    const box = recoveryRef.current;
    const scroll = box?.closest<HTMLElement>(".yt-scroll");
    if (!box || !scroll) return;
    if (pendingChoices) revealed.current.choices = pendingChoices;
    else revealed.current.miss = missKey;
    const card = box.getBoundingClientRect();
    const viewport = scroll.getBoundingClientRect();
    const top = card.top - viewport.top;
    const bottom = card.bottom - viewport.bottom;
    if (top < 0 || card.height + 8 > scroll.clientHeight) scroll.scrollTop += top - 4;
    else if (bottom > 0) scroll.scrollTop += bottom + 4;
  }, [conv.run, missKey, pendingChoices]);

  // keyboard shortcuts while talking
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) {
        if (e.key === "Escape") { (t as HTMLInputElement).blur(); }
        return;
      }
      const k = e.key.toLowerCase();
      if (e.defaultPrevented) return;
      const st = useStore.getState();
      if (!st.conv.active) return; // walking around: the world has its own keys (Game.onKeyDown)
      if (st.hud.panel || ((k === " " || k === "enter") && t.closest("button, a, summary, .scene-intro-description, .convo-tools .toasts, .mic-status .heard, [contenteditable='true']"))) return;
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
  const formal = !npc?.informal;
  const gender = useStore.getState().progress.profile?.gender ?? "m";

  const send = () => {
    const v = typed.trim();
    if (!v) return;
    setTyped("");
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
  const openingCall = townPhone && conv.phase === "npc" && !conv.transcript.length && !conv.note;
  const livePhone = townPhone && conv.phase !== "ended";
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
            {"Rodyti visą tekstą ↓"}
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
    <div ref={panelRef} className="convo" data-answer-panel-v2={ANSWER_PANEL_V2 || undefined} data-pad-scope="convo" data-pad-phase={conv.phase} data-phase={conv.phase} data-partner-turn={partnerFooter ? "" : undefined} data-call-opening={openingCall || undefined} role="dialog" aria-label={`Pokalbis: ${npc?.name ?? ""}`}>
      <div className="convo-tools">
      {townPhone && <PhoneCallHeader key={conv.run} />}
      <div className="convo-head">
        <div className="toggles">
          <button className={"toggle" + (settings.lt ? " on" : "")} onClick={() => setSettings({ lt: !settings.lt })} title="Lietuviškas vertimas (L) · visas sakinys lietuviškai (N)" aria-pressed={settings.lt}>LT</button>
          <button className={"toggle" + (settings.ipa ? " on" : "")} onClick={() => setSettings({ ipa: !settings.ipa })} title="Tarimas IPA (I)" aria-pressed={settings.ipa}>IPA</button>
          <button className={"toggle slow-toggle" + (conv.slowMode || settings.slowVoice ? " on" : "")} onClick={() => game?.activeSession?.setSlowMode(!conv.slowMode)} disabled={settings.slowVoice}
            title={settings.slowVoice ? "Visi kalba lėčiau (Nustatymai)" : conv.slowMode ? "Šis pašnekovas kalba lėčiau – paspausk, kad kalbėtų įprastai" : "Kad šis pašnekovas kalbėtų lėčiau"} aria-pressed={conv.slowMode || settings.slowVoice} aria-label="Lėčiau">
            <Icon name="turtle" size={20} /><span className="long">Lėčiau</span>
          </button>
        </div>
        <NpcInfo sit={sit} />
        <div className="head-actions">
          <button className="close-x" onClick={() => game?.restartScenario()} title="Pradėti šį pokalbį iš naujo" aria-label="Pradėti iš naujo"><Icon name="restart" /></button>
          <button className="close-x" onClick={() => { game?.closeConversation(); useStore.getState().setHud({ panel: "scenarios" }); }} title="Visos situacijos" aria-label="Visos situacijos"><Icon name="list" /></button>
          <button className={"close-x" + (livePhone ? " hang-up" : "")} data-pad-back onClick={() => game?.closeConversation()} title={keyboardHints ? "Baigti pokalbį (Esc)" : "Baigti pokalbį"} aria-label="Baigti pokalbį"><Icon name={livePhone ? "phoneCall" : "close"} /></button>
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
          : <Line key={grp[0].id} l={grp[0]} speaking={conv.speaking === grp[0].id} lt={settings.lt || !!conv.reveal[grp[0].id]} ipa={settings.ipa} nat={settings.ltNatural || !!conv.reveal[grp[0].id]} footer={grp[0] === partnerLine ? partnerFooter : undefined} />)}
        {conv.note && <div className="msg note"><div className="bubble"><Icon name="note" size={22} className="note-ico" /><span>{conv.note.en}</span></div></div>}
      </div>
      </div>

      {conv.phase !== "ended" ? (
        <div className="yourturn">
          <div className={"yt-title phase-" + conv.phase}>
            <button type="button" className="yt-read-switch" disabled={conv.phase !== "you"} aria-expanded="false" aria-controls="conversation-choices"
              onClick={() => setConv({ guideHidden: false })}>{conv.phase === "npc" ? `${npc?.name ?? ""} kalba…` : conv.phase === "thinking" ? "…" : "Tavo eilė"}</button>
            <div className="yt-actions">
              {conv.phase === "you" && (!conv.guideHidden || conv.openHint !== null) && (
                <div className="toggles say-toggles" role="group" aria-label="Po tavo atsakymų pavyzdžiais">
                  <button className={"toggle" + (settings.sayLt ? " on" : "")} onClick={() => setSettings({ sayLt: !settings.sayLt })} aria-pressed={settings.sayLt} title="Vertimas po tavo atsakymų pavyzdžiais"><span className="long">Vertimas</span><span className="short">LT</span></button>
                  <button className={"toggle" + (settings.sayIpa ? " on" : "")} onClick={() => setSettings({ sayIpa: !settings.sayIpa })} aria-pressed={settings.sayIpa} title="Tarimas (IPA) po tavo atsakymų pavyzdžiais">IPA</button>
                </div>
              )}
            </div>
          </div>
          <div className="choices-window">
          <div className="yt-scroll" id="conversation-choices" tabIndex={ANSWER_PANEL_V2 ? 0 : undefined} aria-label={ANSWER_PANEL_V2 ? "Atsakymų pavyzdžiai" : undefined}>

          {pendingChoices && <div className="miss-box speech-confirm" ref={recoveryRef}>
            <p className="recovery-title">{confirmationQuestion}</p>
            {pendingChoices.map(text => <button className="dym-opt" data-pad-answer={text} key={text} lang="en" disabled={conv.phase !== "you"}
              onClick={() => void game?.activeSession?.submit(text, [], "voice", true)}>{text}</button>)}
            <button className="btn ghost small" disabled={conv.phase !== "you"}
              onClick={() => edit(conv.lastHeard)}>Pataisyti tekstą</button>
          </div>}
          {showMiss && (
            <div className="miss-box" ref={recoveryRef}>
              <div className="recovery-title"><Icon name="restart" size={16} /><span>Neatpažinau{conv.prefix ? " – atrodo, sakinys nebaigtas" : ""}. Girdėjau:</span></div>
              <div className="heard" lang="en">„{conv.guess ? <Marked words={conv.guess.heard} /> : conv.lastHeard}“</div>
              {conv.guess && <DidYouMean guess={conv.guess} lt={settings.sayLt} />}
              <div className="acts">
                {speechSupported() && <button className="btn small" onClick={() => game?.activeSession?.listen()}><Icon name="mic" size={17} /> Bandyti dar</button>}
                <button className="btn soft small" onClick={() => game?.activeSession?.repeatLast(true)}><Icon name="turtle" size={17} /> Paklausyk lėčiau</button>
                <button className={speechSupported() ? "btn soft small" : "btn small"} onClick={() => edit(conv.lastHeard)}><Icon name="pencil" size={17} /> Pataisyti tekstą</button>
                <button className="btn ghost small" onClick={() => copyConversation(sit)} title="Nukopijuok ir atsiųsk mokytojui"><Icon name="clipboard" size={17} /> Kopijuoti</button>
              </div>
            </div>
          )}

          {!conv.guideHidden && <Guide sit={sit} formal={formal} gender={gender} turn={turn} />}

          {!(turn.moved && !conv.guideHidden) && <Hints sit={sit} formal={formal} gender={gender} />}
          </div>
          {!ANSWER_PANEL_V2 && <>
            <button type="button" className="btn soft choices-earlier" hidden aria-controls="conversation-choices">↑ Ankstesni atsakymai</button>
            <button type="button" className="btn soft choices-more" hidden aria-controls="conversation-choices">
              <span className="choices-show-label">Rodyti atsakymus ↓</span>
              <span className="choices-more-label">Daugiau atsakymų ↓</span>
            </button>
          </>}

          </div>

          <div className="yt-bottom">
          <div className="inputbar">
            <div className="mic-control">
              <MicButton />
              {!interruptMatch && matchEcho !== null && matchEcho === matchKey && (
                <span className="match-echo" aria-hidden="true">
                  <span className="ok"><Icon name="check" size={16} strokeWidth={2.5} /></span>
                </span>
              )}
            </div>
            <MicStatus confirmationQuestion={confirmationQuestion} />
            <button className={"type-toggle" + (conv.typing ? " on" : "")} onClick={() => {
              typingFocusRun.current = conv.typing ? null : conv.run;
              setConv({ typing: !conv.typing });
            }} title={keyboardHints ? "Rašyti (T)" : "Rašyti"} aria-label={keyboardHints ? "Rašyti (T)" : "Rašyti"} aria-pressed={conv.typing}><Icon name="keyboard" size={24} /></button>
          </div>
          {ANSWER_PANEL_V2 && <div className="mic-transcript">
            {capturing && conv.mic.heard && <span className="heard" lang="en" title={conv.mic.heard}>
              „{conv.mic.heard}“
            </span>}
          </div>}
          {conv.typing && (
            <form className="typebox" onSubmit={(e) => { e.preventDefault(); send(); }}>
              <input ref={inputRef} value={typed} onChange={(e) => { setTyped(e.target.value); setMatchEcho(null); }} placeholder="Parašyk angliškai…" lang="en" autoCapitalize="sentences" autoComplete="off" disabled={conv.phase !== "you"} />
              <button className="btn" type="submit" disabled={conv.phase !== "you" || !typed.trim()}>Siųsti</button>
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
  const { bestPhrase: phraseLabels, received = "Gavai", Ending } = sit.conversationCopy ?? {};
  const progress = useStore((s) => s.progress);
  const earned = stars(sitProgress(progress, sit.id));
  const kind = keepsakeFor(sit.id);
  const light = game?.light;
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
    <button className={`btn ${modeOffer.id}-cta ended-offer${baristaOffer ? " soft" : ""}`} onClick={() => game?.modeFromConversation(modeOffer.id)}>
      <Icon name="star" size={19} />
      {modeOffer.labelEn ? <span><span lang="lt">{modeOffer.label}</span>{" "}<small className="ended-offer-en" lang="en">{modeOffer.labelEn}</small></span> : modeOffer.label}
    </button>
  );

  return (
    <div className="yourturn ended-box" data-pad-scope="ended">
      <div className="ended-heading">
        {completed && <span className="ended-badge"><Icon name="check" size={17} strokeWidth={2.5} /></span>}
        <h2 className="ended-title">{completed ? "Užduotis įvykdyta!" : "Pokalbis baigtas"}</h2>
        {earned > 0 && <Stars n={earned} size={17} />}
      </div>
      {bestPhrase && <div className="ended-phrase">
        <div>
          <div className="ended-phrase-label">{bestPhrase.spoken ? phraseLabels?.spoken ?? "Geriausiai pasakei" : phraseLabels?.typed ?? "Tavo frazė"}</div>
          <div className="ended-phrase-en" lang="en">{bestPhrase.en}</div>
          {bestPhrase.nat && <div className="nat" lang="lt">{bestPhrase.nat}</div>}
        </div>
        <button className="play" title="Klausyti" aria-label="Klausyti" onClick={() => {
          game?.activeSession?.stopListening();
          void audio.play(coachVoice(progress.profile?.gender), 1, bestPhrase.say);
        }}><Icon name="speaker" size={20} /></button>
        {bestPhrase.nat && <PhraseSave sentence={{ en: bestPhrase.en, nat: bestPhrase.nat, say: bestPhrase.say, units: [] }} situationId={sit.id} iconOnly />}
      </div>}
      {(completed || newExpressions.length > 0) && <div className="ended-rewards">
        {completed && <div className="ended-keepsake"><KeepsakeIcon kind={kind} /> {received} {KIND[kind].accusative}</div>}
        {newExpressions.length > 0 && <div className="ended-sub">Naujų frazių užrašinėje: {newExpressions.length}</div>}
      </div>}
      {completed && Ending && <Suspense fallback={null}><Ending /></Suspense>}
      {!baristaOffer && !photoAccepted && modeAction}
      {light ? (
        <div className="sit-actions">
          <button className="btn" onClick={startNext}><Icon name="arrowRight" size={18} /> Kita situacija</button>
          <button className="btn soft" onClick={restart}><Icon name="restart" size={18} /> Dar kartą</button>
          <button className="btn ghost" onClick={showAll}><Icon name="list" size={18} /> Visos situacijos</button>
        </div>
      ) : completed ? (
        <>
          {photoAccepted ? <div className="ended-main">
            <button className="btn" onClick={close}><Icon name="walk" size={18} /> Tęsti</button>
          </div> : next && !Ending && <EndDestination sit={next} close={close} />}
          <div className="sit-actions ended-secondary">
            <div>
              {!photoAccepted && <button className="btn soft small" onClick={close}><Icon name="walk" size={17} /> Tęsti</button>}
              <button className="btn ghost small" onClick={startNext}><Icon name="arrowRight" size={17} /> Kita situacija</button>
            </div>
            <div>
              <button className="btn ghost small" onClick={showAll}><Icon name="list" size={17} /> Visos situacijos</button>
              <button className="btn ghost small" onClick={restart}><Icon name="restart" size={17} /> Dar kartą</button>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="ended-main">
            <button className={"btn" + (modeOffer ? " soft" : "")} onClick={close}><Icon name="walk" size={18} /> Tęsti</button>
            <button className="btn soft" onClick={startNext}><Icon name="arrowRight" size={18} /> Kita situacija</button>
          </div>
          <div className="sit-actions">
            <button className="btn soft small" onClick={restart}><Icon name="restart" size={17} /> Dar kartą</button>
            <button className="btn ghost small" onClick={showAll}><Icon name="list" size={17} /> Visos situacijos</button>
          </div>
        </>
      )}
      {baristaOffer && modeAction}
      <button className="copy-link" onClick={() => copyConversation(sit)}><Icon name="clipboard" size={17} /> Kopijuoti pokalbį mokytojui</button>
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
    <div><b>{title}</b><small>{where}</small></div>
    <button className="btn" onClick={go}>
      <Icon name={phone ? "smartphone" : "walk"} size={18} /> {label ?? (phone ? "Paskambinti" : "Nuvesk mane")}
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
    <button className="npc-info-button" data-pad-focus-opens aria-label="Apie pašnekovą" aria-expanded={open} aria-controls="npc-info-card"
      onPointerEnter={(e) => { if (e.pointerType === "mouse" && !dismissed.current) setHover(true); }}
      onFocus={(e) => setFocused(e.currentTarget.matches(":focus-visible"))} onClick={() => { dismissed.current = false; setTapped(!tapped); }}>
      <span aria-hidden="true">i</span>
    </button>
    <SectionHelpButton className="npc-info-button" onOpen={close} />
    {open && <div className="npc-info-card" data-pad-scope="info" id="npc-info-card" role="region" aria-label="Apie pašnekovą">
      <div className="npc-identity">
        <div className="avatar" style={{ background: avatarColor(npcId) }}>{(npc?.name ?? "?").replace(/^(Mr\.|Ms\.|Mrs\.|Officer) /, "").charAt(0)}</div>
        <div className="who"><b>{npc?.name}</b><span className="role"><em lang="en">{npc?.role.en}</em>{ltRole && <small>{ltRole}</small>}</span></div>
        <button className="close-x" data-pad-default data-pad-back onClick={close} aria-label="Uždaryti informaciją"><Icon name="close" size={20} /></button>
      </div>
      <p className="place" lang="lt">{sit.mode === "video" ? "Vaizdo skambutis" : placeLtNamed(sit.location)}</p>
      {intro && <p className="scene-intro-text" lang="lt">{sceneText(intro, useStore.getState().progress.profile?.gender ?? "m")}</p>}
      <ReportProblem />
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
    <span>{state === "blocked" ? "Spausk „Klausyti“, kad įrašas tęstųsi." : "Balso įrašo nepavyko paleisti. Spausk „Bandyti dar“."}</span>
    <button className="btn small" onClick={required ? () => audio.retryRequiredLine(turnId) : audio.retry}><Icon name="speaker" size={18} />{state === "blocked" ? "Klausyti" : "Bandyti dar"}</button>
    {state === "unavailable" && <>
      {audio.canUseBrowserVoice() && <button className="link-btn" onClick={audio.useBrowserVoice}>Klausyti įrenginio balsu</button>}
    </>}
    {(required || state === "unavailable") && <button className="link-btn" onClick={required ? () => audio.readRequiredLine(turnId) : audio.continueReading}>Tęsti skaitant</button>}
  </div>;
}

/** Plain-text copy of the conversation, for students to send to the teacher (nothing is uploaded). */
async function copyConversation(sit: SituationDef) {
  const conv = useStore.getState().conv;
  const when = new Date().toLocaleString("lt-LT");
  const lines = conv.transcript.map((l) => l.who === "npc"
    ? `${NPCS[l.npc ?? ""]?.name ?? "NPC"}: ${l.sentence?.en ?? ""}`
    : l.who === "you" ? `Aš: ${l.text ?? ""}${l.understood ? "" : "   ← NEATPAŽINTA"}` : "");
  const text = [`English World – „${sit.title.lt}“ (${sit.title.en}) · ${when}`, "", ...lines.filter(Boolean)].join("\n");
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch {
    const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select();
    try { ok = document.execCommand("copy"); } catch { ok = false; }
    ta.remove();
  }
  showToast(ok ? { kind: "success", icon: "clipboard", title: "Pokalbis nukopijuotas", body: "Įklijuok jį į žinutę mokytojui (Ctrl/Cmd + V).", ms: 5000 }
    : { kind: "info", title: "Nepavyko nukopijuoti", body: "Padaryk ekrano nuotrauką ir atsiųsk ją mokytojui." });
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
      <button disabled={speaking} onClick={() => replay(false)} title="Pakartoti" aria-label="Pakartoti"><Icon name="speaker" size={18} /></button>
      <button disabled={speaking} onClick={() => replay(true)} title="Lėčiau" aria-label="Lėčiau"><Icon name="turtle" size={23} /></button>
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
  return (
    <div className={"mission" + (conv.completed ? " complete" : "")}>
      <button className="mission-bar" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="mission-count">{done}/{items.length}</span>
        <span className="mission-dots" aria-hidden>{items.map((i) => <i key={i.id} className={i.done ? "d" : i.current ? "c" : ""} />)}</span>
        <span className="mission-now">{conv.completed ? <><Icon name="check" size={17} strokeWidth={2.25} className="done-ico" /> Užduotis įvykdyta!</> : cur ? toImperative(cur.lt) : ""}</span>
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
  const opts = (group: HintGroup) => ({
    formal, gender, npcGender: NPCS[lastNpc]?.gender ?? "f", vars: hintVars(group, useStore.getState().progress.profile),
  } as const);
  const own = sg.hint && groupOf(sg.hint) ? modelAnswers(sit, groupOf(sg.hint), conv.chosen[sg.hint], opts(groupOf(sg.hint)), 3) : [];
  if (own.length) return { ...none, examples: own };
  const more = conv.hints.filter((id) => id !== "g_clarify" && id !== sg.hint && groupOf(id));
  const examples: Sentence[] = [];
  for (const id of more) for (const s of modelAnswers(sit, groupOf(id), conv.chosen[id], opts(groupOf(id)), 3)) if (examples.length < 3 && !examples.some((e) => e.en === s.en)) examples.push(s);
  if (examples.length) return { ...none, examples, moved: true };
  const frames: TurnAnswers["frames"] = [];
  for (const id of [sg.hint, ...more]) if (id && groupOf(id)) for (const f of answerFrames(sit, groupOf(id), conv.chosen[id], opts(groupOf(id)), 3)) if (frames.length < 3 && !frames.some((x) => x.s.en === f.s.en)) frames.push(f);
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
            }}>{on && <Icon name="check" size={15} strokeWidth={2.25} />}{chipLabel(e, gender === "f")}</button>;
          })}
          {shown.length < opts.length && <button className="chip" onClick={() => setAllChips(true)}>+{opts.length - shown.length}</button>}
        </div>
      )}
      {examples.length > 0 && (
        <div className="guide-examples">
          {examples.map((ex, i) => <GuideExample key={i} ex={ex} index={i} settings={settings} keeper={sit.id === KEEPER_SIT} />)}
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
          <div className="note own">{"Vietoje „…“ pasakyk savo žodžius."}</div>
        </div>
      )}
      {conv.suggest.length > 1 && (
        <div className="guide-alt">
          <span>Arba:</span>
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

function GuideExample({ ex, index, settings, keeper }: {
  ex: Sentence; index: number; settings: Pick<Settings, "sayLt" | "sayIpa" | "textSize">; keeper: boolean;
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
    const inlineControls = speaker.getBoundingClientRect().width + mic.getBoundingClientRect().width + buttonGap;
    const keeperAction = row.querySelector("[data-keeper-answer]");
    const keeperSpace = keeperAction ? keeperAction.getBoundingClientRect().width + rowGap : 0;
    const available = row.getBoundingClientRect().width - inlineControls - keeperSpace;

    // Measure the actual units at their intrinsic width, before either layout constrains them. The one-line
    // measurement can shorten the list for a moment; keep the scroller from clamping its position meanwhile.
    const scroller = row.closest<HTMLElement>(".yt-scroll");
    const scrollTop = scroller?.scrollTop;
    phrase.style.inlineSize = "max-content";
    const { width, left } = phrase.getBoundingClientRect();
    let phraseWidth = width;
    const savedDot = phrase.querySelector(".u:last-child .u-dot");
    if (savedDot) phraseWidth = Math.max(phraseWidth, savedDot.getBoundingClientRect().right - left);
    const star = phrase.querySelector(".nat-star");
    if (star) {
      // The star's invisible tap area extends past its glyph and takes no space in max-content.
      const hitArea = getComputedStyle(star, "::before");
      const hitRight = star.getBoundingClientRect().left + parseFloat(hitArea.left) + parseFloat(hitArea.width);
      phraseWidth = Math.max(phraseWidth, hitRight - left);
    }
    phrase.style.removeProperty("inline-size");
    if (scroller && scrollTop !== undefined && scroller.scrollTop !== scrollTop) scroller.scrollTop = scrollTop;
    setInline(phraseWidth + rowGap <= available);
  }, []);

  useLayoutEffect(measure, [measure, ex, sayLt, sayIpa, textSize, lastSaved]);
  useLayoutEffect(() => {
    if (ANSWER_PANEL_V2) return;
    const observer = new ResizeObserver(measure);
    observer.observe(rowRef.current!);
    observer.observe(buttonsRef.current!);
    // The lazy Keeper action can take up space without changing the outer row's size.
    observer.observe(textRef.current!);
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
        <button className="play" onClick={() => { game?.activeSession?.stopListening(); audio.play(coachVoice(useStore.getState().progress.profile?.gender), 1, ex.say); }} title="Klausyti" aria-label="Klausyti"><Icon name="speaker" size={19} /></button>
        <RepeatButton ex={ex} />
      </div>
      <div ref={textRef} className="gx-text" tabIndex={0} role="region" aria-label={`Atsakymo pavyzdys ${index + 1}`}>
        <Interlinear s={ex} lt={sayLt} ipa={sayIpa} compactNat />
        <RepeatResult en={ex.en} />
      </div>
      {keeper && <Suspense><KeeperAnswer en={ex.en} activeSession={activeSession} /></Suspense>}
    </div>
  );
}

function CallClock({ ended }: { ended: boolean }) {
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    if (ended) return;
    const start = Date.now();
    const timer = setInterval(() => setSecs(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [ended]);
  return <span className="clock" role="timer">{Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}</span>;
}

function PhoneCallHeader() {
  const { npcId, sitId, phase, speaking, transcript, introOpen } = useStore((s) => s.conv);
  const portrait = usePortrait(npcId);
  const name = NPCS[npcId].name;
  const caller = transcript.length ? name : PHONE_CALLS[sitId]?.name ?? name;
  const ended = phase === "ended";
  return <div className={ended ? "call-strip phone" : "phone-call-header"}>
    {ended ? "Skambutis baigtas · " : <>
      <span className="phone-call-face" aria-hidden="true" style={portrait ? undefined : { "--caller-color": avatarColor(npcId) } as CSSProperties}>
        {portrait ? <img src={portrait} alt="" /> : name.replace(/^(Mr\.|Ms\.|Mrs\.|Officer) /, "").charAt(0)}
      </span>
      <div className="phone-call-identity">
        <strong>{caller}</strong>
        <small><Icon name="phoneCall" size={13} /> Skambutis</small>
      </div>
      <span className="phone-call-wave" data-speaking={speaking !== null} aria-hidden="true"><i /><i /><i /></span>
    </>}
    <CallClock ended={ended || introOpen} />
  </div>;
}

/** The participant strip for video calls and the light mode's call screen. */
function CallStrip({ sit }: { sit: SituationDef }) {
  const conv = useStore((s) => s.conv);
  const name = useStore((s) => normalizeLearnerName(s.progress.profile?.name)) || "Tu";
  const ended = conv.phase === "ended";
  const clock = <CallClock ended={ended} />;
  const speakingNpc = conv.transcript.find((l) => l.id === conv.speaking)?.npc;
  const listening = ["listening", "starting", "reconnecting"].includes(conv.mic.status);
  if (sit.mode === "phone") {
    return <div className="call-strip phone">{ended ? "Skambutis baigtas" : <><span className="dot" /> Skambutis</>} · {clock}</div>;
  }
  const people = [sit.npc, ...(sit.npcs ?? [])].filter((id, i, a) => NPCS[id] && a.indexOf(id) === i);
  return (
    <div className="call-strip video" aria-label="Vaizdo skambutis">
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

function chipLabel(e: EntityDef, fem = false) {
  if (fem && e.ltF) return e.ltF.split(" | ").map((p) => p.split("/")[0]).join(" ");
  if (e.chip) return e.chip;
  const parts = e.lt.split(" | ").map((p) => p.split("/")[0]);
  return parts.join(" ");
}

function optionEntities(sit: SituationDef, options?: string | string[]): EntityDef[] {
  if (!options) return [];
  const all = Object.values(sit.entities || {}).flat();
  if (Array.isArray(options)) return options.map((id) => all.find((e) => e.id === id)).filter(Boolean) as EntityDef[];
  return sit.entities?.[options] ?? [];
}

function Line({ l, speaking, lt, ipa, nat, footer }: { l: TranscriptLine; speaking: boolean; lt: boolean; ipa: boolean; nat: boolean; footer?: PartnerFooter }) {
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
    const appearance = matched ? " matched" : clarify ? " clarify" : retry || !l.understood ? " miss" : "";
    return (
      <div className={"msg you" + appearance}>
        <div className="bubble">
          {l.via && <Via via={l.via} />}
          {l.sentence?.units.length && (sayLt || sayIpa)
            ? <Interlinear s={l.sentence} source={{ situationId }} lt={sayLt} ipa={sayIpa} compactNat />
            : <span lang="en">{clarify ? `„${l.text}“` : l.text}</span>}
          {accepted && <span className="ok"><Icon name="check" size={matched ? 16 : 14} strokeWidth={2.5} label="Suprasta" /></span>}
          {retry && <Icon name="restart" size={16} className="retry-mark" />}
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
        <Icon name="bulb" size={21} className="bulb" /> <span>{ANSWER_PANEL_V2 ? "Daugiau variantų" : "Daugiau frazių"}</span> {keyboardHints && <span className="key">(H)</span>}<Icon name="chevronDown" size={18} className="chev" />
      </button>
      {open && (
        <div>
          {groups.map(([id, g]) => <HintGroupView key={id} id={id} g={g} sit={sit} formal={formal} gender={gender} chosen={conv.chosen[id]} lt={settings.sayLt} ipa={settings.sayIpa} used={used} />)}
          {!conv.hints.includes("g_clarify") && (
            <details className="hint-group">
              <summary className="hint-summary">{sit.conversationCopy?.clarification ?? "Visada naudinga: paprašyti pakartoti, lėčiau, paraidžiui…"}</summary>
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
  const { name, surname } = hintVars(g, useStore.getState().progress.profile);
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
      {items.map(({ it, gap, full, hasGap }, i) => {
        const note = [it.note, g.ownName ? undefined : ownNameNote(it.s.en, sit.conversationCopy?.ownName)].filter(Boolean).join(" ");
        return (
          <div className={"hint-row" + (used.includes(it.id) ? " used" : "")} key={it.id + i}>
            {hasGap && <div className="pat">{renderGap(gap.en)}{it.register && <span className={"tag " + it.register}>{it.register === "polite" ? "mandagu" : it.register === "casual" ? "laisviau" : ""}</span>}</div>}
            <div className="ex">
              <Interlinear s={full} lt={lt} ipa={ipa} compactNat />
              {!hasGap && it.register && <span className={"tag " + it.register}>{it.register === "polite" ? "mandagu" : "laisviau"}</span>}
              {note && <div className="note">{note}</div>}
            </div>
            <button className="play" onClick={() => { game?.activeSession?.stopListening(); audio.play(coachVoice(useStore.getState().progress.profile?.gender), 1, full.say); }} title="Klausyti" aria-label="Klausyti"><Icon name="speaker" size={20} /></button>
          </div>
        );
      })}
    </div>
  );
}

const VIA: Record<NonNullable<TranscriptLine["via"]>, [IconName, string]> = {
  voice: ["mic", "Pasakyta balsu"],
  typed: ["keyboard", "Parašyta"],
  picked: ["bulb", "Pasirinkta iš pasiūlymų"],
  helped: ["bulb", "Pasirinkta, kai nepavyko pasakyti"],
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
      <div className="dym-q">{guess.stuck ? "Nepavyksta? Pasirink, ką norėjai pasakyti:" : "Ar norėjai pasakyti:"}</div>
      {guess.options.map((o) => (
        <button key={o.en} className="dym-opt" onClick={() => game?.activeSession?.submit(o.en, [], via)}>
          <span className="dym-text">
            <span className="dym-en" lang="en">{o.en}</span>
            {lt && <span className="dym-lt" lang="lt">{o.nat}</span>}
          </span>
          <Icon name="arrowRight" size={18} className="dym-go" />
        </button>
      ))}
      <div className="dym-hint">Paliesk sakinį arba {speechSupported() ? "pasakyk" : "parašyk"} „yes“.
        {guess.stuck && <> <button className="link-btn" onClick={() => game?.activeSession?.submit(guess.options[0].en, [], "helped")}>Praleisti</button></>}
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
  const label = state === "listening" ? "Baigti praktiką" : state === "playing" ? "Atšaukti praktiką" : "Praktikuotis";
  return (
    <button className={"rp-btn" + (state ? " " + state : "")} aria-pressed={!!state} aria-label={label}
      title={state ? label : "Praktikuotis: paklausyk ir pakartok garsiai"}
      onClick={() => { const s = game?.activeSession; if (!s) return; if (state) s.stopPractice(); else s.practice(ex.en, ex.say); }}>
      <Icon name={state === "listening" ? "stop" : "mic"} size={18} />
    </button>
  );
}

const VERDICT = { great: "Puiku!", almost: "Beveik!", again: "Pabandyk dar kartą" } as const;
const PRACTICE_STATUS = {
  playing: "Klausyk…",
  listening: "Dabar tu – pakartok garsiai",
  nothing: "Nieko negirdėjau. Spausk mikrofoną prie pavyzdžio ir kalbėk.",
  denied: "Leisk naršyklei naudoti mikrofoną ir bandyk dar.",
  error: "Nepavyko išgirsti. Pabandyk dar kartą.",
} as const;

/** Under a guide example: what happens now, then which words were said and a short verdict. */
function RepeatResult({ en }: { en: string }) {
  const p = useStore((s) => s.conv.practice);
  if (!p || p.en !== en) return null;
  const result = p.status === "done" ? p.result : null;
  const waiting = p.status === "playing" || p.status === "listening";
  const liveWords = p.status === "listening" ? p.heard : "";
  const message = p.status === "done" ? result && VERDICT[result.verdict] : PRACTICE_STATUS[p.status];
  if (!message) return null;
  return (
    <div className={"rp-res" + (result ? ` done ${result.verdict}` : waiting ? " wait" : "")}>
      {p.status === "listening" && <span className="rp-dot" aria-hidden="true" />}
      <span className={result ? "rp-verdict" : liveWords ? "status-only" : undefined} role="status">
        {result && <Icon name={result.verdict === "great" ? "check" : "restart"} size={16} strokeWidth={2.5} />}
        {message}
      </span>
      {liveWords && <span className="rp-heard" lang="en">„{liveWords}“</span>}
      {result && <span className="rp-words" lang="en"><Marked words={result.words} /></span>}
      {result && result.verdict !== "great" && <span className="rp-heard">Girdėjau: <span lang="en">„{p.heard}“</span></span>}
    </div>
  );
}

function renderGap(en: string) {
  const parts = en.split("…");
  return parts.map((p, i) => <span key={i}>{p}{i < parts.length - 1 && <span className="gap">…</span>}</span>);
}

// --------------------------------------------------------------------------------------------

function MicButton() {
  const keyboardHints = useKeyboardHints();
  const conv = useStore((s) => s.conv);
  const supported = speechSupported();
  const listening = conv.phase === "you" && !conv.typing && !conv.speechChoices?.length
    && ["listening", "starting", "reconnecting"].includes(conv.mic.status);
  const label = "Atsakyti balsu";
  const title = !supported ? whySpeechOff() ?? "Balso atpažinimas šioje naršyklėje nepalaikomas"
    : (listening ? "Baigti atsakymą" : label) + (keyboardHints ? " (tarpo klavišas)" : "");
  return (
    <button className={"mic" + (listening ? " listening" : "")} disabled={conv.phase !== "you" || !supported} aria-pressed={listening}
      title={title} aria-label={label}
      onClick={() => { const s = game?.activeSession; if (!s) return; if (listening) s.finishListening(); else s.listen(); }}>
      {listening ? <Icon name="stop" size={24} /> : <Icon name="mic" size={24} />}
      <span>{label}</span>
    </button>
  );
}

const MIC = <InlineIcon name="mic" label="mikrofono mygtuką" />;
const KEYS = <InlineIcon name="keyboard" label="klaviatūra" />;

function MicStatus({ confirmationQuestion }: { confirmationQuestion?: string }) {
  const keyboardHints = useKeyboardHints();
  const conv = useStore((s) => s.conv);
  const f = useStore((s) => s.progress.profile?.gender === "f");
  const m = conv.mic;
  const supported = speechSupported();
  let title: string | undefined;
  let helper: ReactNode;
  let listening = false;
  let liveWords = "";
  const confirming = conv.phase === "you" && !!confirmationQuestion;

  if (conv.phase === "npc") {
    helper = conv.typing || !supported ? "Klausyk…" : "Klausyk… (mikrofonas įsijungs, kai baigs kalbėti)";
  } else if (conv.phase === "thinking" || m.status === "processing") {
    helper = "…";
  } else if (confirming) {
    title = confirmationQuestion;
  } else if (!supported) {
    title = "Rašyk atsakymą";
    helper = whySpeechOff() ?? "Ši naršyklė neturi balso atpažinimo (Chrome, Edge ir Safari turi).";
  } else if (conv.typing) {
    title = "Rašyk atsakymą";
    helper = <>Jei nori kalbėti, spausk {MIC}.</>;
  } else {
    switch (m.status) {
      case "starting":
        title = "Jungiamas mikrofonas…";
        break;
      case "listening": case "reconnecting":
        title = ANSWER_PANEL_V2 ? "Klausau…" : `Klausau – kalbėk ${f ? "neskubėdama" : "neskubėdamas"}`;
        helper = "Gali daryti pauzes – palauksiu.";
        listening = true;
        liveWords = ANSWER_PANEL_V2 ? "" : m.heard;
        break;
      case "denied":
        title = "Leisk naudoti mikrofoną";
        helper = <>Naršyklės adreso juostoje leisk mikrofoną ir spausk {MIC} dar kartą. Arba rašyk {KEYS}.</>;
        break;
      case "error":
        title = m.error === "network" ? "Nepavyko prisijungti prie kalbos atpažinimo paslaugos" : m.error === "audio-capture" ? "Nerastas mikrofonas" : "Klausymas nepavyko";
        helper = <>Spausk {MIC} ir bandyk dar arba rašyk {KEYS}.</>;
        break;
      case "nothing":
        title = "Nieko negirdėjau";
        helper = <>Spausk {MIC}{keyboardHints && " (arba tarpo klavišą)"}, kai būsi {f ? "pasiruošusi" : "pasiruošęs"}.</>;
        break;
      default:
        title = "Tavo eilė";
        helper = <>Mikrofonas įsijungia automatiškai. Jei reikia bandyti dar kartą, spausk {MIC}{keyboardHints && " arba tarpo klavišą"}. Rašyti – {KEYS}{keyboardHints && " (T)"}.</>;
    }
  }
  return (
    <div className="mic-status" data-reading-hint={!confirming && !["denied", "error", "nothing"].includes(m.status) || undefined}>
      <div className={confirming || liveWords ? "status-only" : undefined} role="status">
        {title && <b>{listening && <span className="listening-bars" aria-hidden="true"><i /><i /><i /></span>}{title}</b>}
        {helper && <span className="sub">{helper}</span>}
      </div>
      {liveWords && <span className="heard" lang="en" tabIndex={0}>„{liveWords}“</span>}
    </div>
  );
}
