import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { NPCS } from "../content/npcs";
import { TEXT_THREADS, type TextLine, type TextThread as Thread } from "../content/texts";
import { coachVoice, npcVoice } from "../content/voices";
import { EDITION } from "../edition";
import { townLineText } from "../game/life/lineText";
import { speakTownLine } from "../game/life/townVoice";
import { useStore } from "../state/store";
import type { TextProgress } from "../state/progress";
import { Icon } from "./icons";
import { HL, L, TL } from "./i18n";
import { resolvePhrase } from "./kit/phraseLine";
import { PhraseSave } from "./kit/PhraseSave";
import { usePortrait } from "./usePortrait";

const LABELS = {
  list: L("Žinutės"),
  back: L("Atgal"),
  hint: L("Paliesk žinutę – pamatysi vertimą."),
  reply: L("Atsakyk:"),
  sent: L("Išsiųsta"),
};

export function TextFace({ npc, name }: { npc: string; name: string }) {
  const portrait = usePortrait(npc);
  return <span className="phone-ring-avatar text-face" aria-hidden>{portrait ? <img src={portrait} alt="" /> : name.charAt(0)}</span>;
}

export function openText(id: string) {
  const st = useStore.getState();
  if (!st.progress.texts?.got[id]) return;
  if (!st.progress.texts.got[id].read) st.updateProgress((p) => { p.texts!.got[id].read = true; });
  st.setHud({ panel: "phone", textThread: id, textArrival: null });
}

export function TextList({ got }: { got: TextProgress["got"] | undefined }) {
  if (!got) return null;
  const threads = TEXT_THREADS.filter(({ id, from }) => got[id] && NPCS[from]).sort((a, b) => got[b.id].at - got[a.id].at);
  if (!threads.length) return null;
  return <section className="text-list">
    <h2>{LABELS.list}</h2>
    {threads.map((thread) => {
      const npc = NPCS[thread.from], entry = got[thread.id], reply = thread.replies[entry.reply ?? -1];
      const line = reply?.answer.at(-1) ?? reply ?? thread.lines.at(-1);
      return <button key={thread.id} className="contact text-contact" data-thread={thread.id} onClick={() => openText(thread.id)}>
        <TextFace npc={npc.id} name={npc.name} />
        <span className="txt"><b>{npc.name}</b><span lang={TL}>{line && townLineText(line)}</span></span>
        {!entry.read && <span className="text-unread" />}
      </button>;
    })}
  </section>;
}

function TextSave({ text, helper, situationId }: { text: string; helper: string; situationId: string }) {
  const sentence = resolvePhrase({ targetText: text, helperText: helper });
  return sentence && <PhraseSave sentence={sentence} situationId={situationId} />;
}

function Bubble({ line, situationId, mine = false, onTranslation }: {
  line: TextLine; situationId: string; mine?: boolean; onTranslation: (text: string, mine: boolean, visible: boolean) => void;
}) {
  const [translated, show] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (!translated) return;
    const bubble = button.current;
    const scroller = bubble?.closest(".text-thread-body");
    if (!bubble || !scroller) return;
    const bounds = bubble.getBoundingClientRect();
    const top = scroller.getBoundingClientRect().top + scroller.clientTop;
    const offset = bounds.top < top || bounds.height > scroller.clientHeight
      ? bounds.top - top : Math.max(0, bounds.bottom - top - scroller.clientHeight);
    if (offset) {
      const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
      scroller.scrollBy({ top: offset, behavior: reducedMotion ? "instant" : "smooth" });
    }
  }, [translated]);
  const text = townLineText(line);
  const toggle = () => {
    show(!translated);
    onTranslation(text, mine, !translated);
    const st = useStore.getState();
    if (!st.progress.texts?.translated) st.updateProgress((p) => { if (p.texts) p.texts.translated = true; });
  };
  return <div className={"text-message" + (mine ? " mine" : "")}>
    <div className="text-bubble-row">
      <button ref={button} type="button" className="text-bubble" onClick={toggle} aria-expanded={translated}>
        <span lang={TL}>{text}</span>
        {translated && <small lang={HL}>{line.lt}</small>}
      </button>
      <TextSave text={text} helper={line.lt} situationId={situationId} />
    </div>
    {mine && <small className="text-sent">{LABELS.sent}</small>}
  </div>;
}

export function TextThread({ thread, entry }: { thread: Thread; entry: TextProgress["got"][string] }) {
  const npc = NPCS[thread.from];
  const translated = useStore((s) => s.progress.texts?.translated);
  const [typing, setTyping] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const voice = useRef<AbortController | undefined>(undefined);
  const body = useRef<HTMLDivElement>(null);
  const reply = thread.replies[entry.reply ?? -1];
  useEffect(() => () => { clearTimeout(timer.current); voice.current?.abort(); }, []);
  useLayoutEffect(() => {
    const scroller = body.current;
    if (scroller) scroller.scrollTop = reply ? scroller.scrollHeight : 0;
    if (typing && document.documentElement.dataset.look === "film" && document.activeElement === document.body)
      scroller?.querySelector<HTMLButtonElement>(".mine .text-bubble")?.focus();
  }, [thread.id, reply, typing]);

  const send = (index: number) => {
    const st = useStore.getState();
    if (st.progress.texts?.got[thread.id]?.reply !== undefined) return;
    voice.current?.abort();
    setTyping(true);
    st.updateProgress((p) => { p.texts!.got[thread.id].reply = index; });
    timer.current = setTimeout(() => setTyping(false), 1200);
  };

  const read = (text: string, mine: boolean, visible: boolean) => {
    if (EDITION.id !== "es") return;
    voice.current?.abort();
    if (!visible) return;
    const gender = useStore.getState().progress.profile?.gender;
    const controller = voice.current = new AbortController();
    speakTownLine(undefined, mine ? coachVoice(gender) : npcVoice(npc), (mine ? gender : npc.gender) === "f", text, 0, controller.signal);
  };

  return <section className="text-thread" data-pad-scope="thread" data-thread={thread.id}>
    <header className="text-thread-head">
      <button className="phone-close" data-pad-back aria-label={LABELS.back} onClick={() => useStore.getState().setHud({ textThread: null })}><Icon name="arrowLeft" size={20} /></button>
      <TextFace npc={npc.id} name={npc.name} /><div><strong>{npc.name}</strong><small lang={HL}>{npc.role.lt}</small></div>
    </header>
    <div className="text-thread-body" ref={body}>
      {!translated && <p className="text-hint">{LABELS.hint}</p>}
      {thread.lines.map((line, i) => <Bubble key={i} line={line} situationId={thread.after} onTranslation={read} />)}
      {reply ? <>
        <Bubble line={reply} situationId={thread.after} mine onTranslation={read} />
        {typing ? <div className="text-typing" aria-hidden><i /><i /><i /></div>
          : reply.answer.map((line, i) => <Bubble key={`a${i}`} line={line} situationId={thread.after} onTranslation={read} />)}
      </> : <div className="text-replies">
        <strong>{LABELS.reply}</strong>
        {thread.replies.map((choice, i) => {
          const text = townLineText(choice);
          return <div className="phrase-save-row" key={i}>
            <button type="button" className="text-reply" data-pad-answer={i} onClick={() => send(i)}><span lang={TL}>{text}</span><small lang={HL}>{choice.lt}</small></button>
            <TextSave text={text} helper={choice.lt} situationId={thread.after} />
          </div>;
        })}
      </div>}
    </div>
  </section>;
}
