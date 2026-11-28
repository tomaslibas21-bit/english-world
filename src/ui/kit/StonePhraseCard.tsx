import { GameExit } from "./GameExit";
import { useCallback, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { PHRASE_CARD_UI } from "../../content/phrase-card-ui";
import type { Sentence } from "../../convo/compose";
import { ipaForSentence } from "../../convo/ipa";
import { useStore } from "../../state/store";
import { Icon } from "../icons";
import { Interlinear } from "../Interlinear";
import { resolvePhrase, type PhraseLine } from "./phraseLine";
import { PhraseSave, type PhraseSaveLabels, type PhraseSource } from "./PhraseSave";
import "./stonePhraseCard.css";

type StoneLabels = PhraseSaveLabels & {
  close: string; replay: string; translation: string; translationTitle: string; ipa: string; ipaTitle: string;
};
type StoneClassNames = Partial<Record<"veil" | "card" | "heading" | "close" | "reading" | "replay" | "text" | "line", string>>;

export type StonePhraseCardProps = {
  title: string;
  labels?: StoneLabels;
  classNames?: StoneClassNames;
  targetLang?: string;
  helperLang?: string;
  source: PhraseSource;
  phrase: PhraseLine;
  shown: boolean;
  solved: boolean;
  onReplay(): void;
  onDismiss(): void;
  returnFocus?: HTMLElement | null;
  onQuizLayout?(panel: DOMRectReadOnly): void;
  quizKeys?: { count: number; pick(index: number): void };
  heading?: ReactNode;
  reveal?: ReactNode;
  quiz?: ReactNode;
  mic?: ReactNode;
  expedition?: {
    label: string;
    exit(): void;
    docked: boolean;
    phone: boolean;
    toggle(): void;
    text: string;
  };
};

const withClass = (base: string, extra?: string) => extra ? `${base} ${extra}` : base;

function flip(key: "lt" | "ltNatural" | "ipa") {
  const { settings, setSettings } = useStore.getState();
  setSettings({ [key]: !settings[key] });
}

/** The revealed quiz cue and unaligned pairs have no tappable or translated units. */
function ReadingText({ sentence, ipa, targetLang }: { sentence: Sentence; ipa: boolean; targetLang: string }) {
  const line = useMemo(() => {
    if (!ipa) return null;
    const units = sentence.units.length ? sentence.units.map((unit) => unit.en) : sentence.en.trim().split(/\s+/);
    const sounds = ipaForSentence(units, sentence.say);
    return units.map((text, index) => ({ text, sound: sounds[index] }));
  }, [sentence, ipa]);
  if (!line) return <div className="il plain" lang={targetLang}>{sentence.en}</div>;
  return <div className="il" lang={targetLang}>
    {line.map(({ text, sound }, index) => <span className="u" key={index}>
      <span className="en">{text}</span><span className="ipa">{sound || " "}</span>
    </span>)}
  </div>;
}

/** Mount this dialog for one stone opening. The caller owns quiz and playback state. */
export default function StonePhraseCard({ title, labels = PHRASE_CARD_UI, classNames = {}, targetLang = "en", helperLang = "lt",
  source, phrase, shown, solved, onReplay, onDismiss, returnFocus, onQuizLayout, quizKeys, heading, reveal, quiz, mic, expedition }: StonePhraseCardProps) {
  const docked = expedition?.docked ?? false;
  const [veil, setVeil] = useState<HTMLDialogElement | null>(null);
  const panel = useRef<HTMLElement>(null);
  const invoker = useRef(returnFocus);
  const dismissed = useRef(false);
  const start = useRef<{ id: number; x: number; y: number } | null>(null);
  const backdropClick = useRef(false);

  const lt = useStore((s) => s.settings.lt);
  const nat = useStore((s) => s.settings.ltNatural);
  const ipa = useStore((s) => s.settings.ipa);
  const sentence = useMemo(() => resolvePhrase(phrase), [phrase]);
  const reading = (shown || solved) && sentence;
  const interlinear = solved && reading && sentence.units.length > 0;

  const dismiss = useCallback(() => {
    if (dismissed.current) return;
    dismissed.current = true;
    onDismiss();
  }, [onDismiss]);

  useLayoutEffect(() => {
    if (!veil) return;
    const previous = invoker.current ?? document.activeElement;
    if (docked) {
      veil.show();
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
    }
    else {
      veil.showModal();
      panel.current?.focus({ preventScroll: true });
    }
    return () => {
      veil.close();
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
    };
  }, [veil, docked]);

  useLayoutEffect(() => {
    const card = panel.current;
    if (!veil || solved || !card || !onQuizLayout) return;
    let measured = "";
    const measure = () => {
      const rect = card.getBoundingClientRect();
      const layout = `${rect.left},${rect.top},${window.innerWidth},${window.innerHeight}`;
      if (measured === layout) return;
      measured = layout;
      onQuizLayout(rect);
    };
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(card);
    window.addEventListener("resize", measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [veil, solved, onQuizLayout]);

  useLayoutEffect(() => {
    if (!veil) return;
    // WordPopover and NatTip handle Esc at window capture. The stone receives it at document capture next.
    const keyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (docked) {
        const { conv, hud } = useStore.getState();
        if (conv.active || hud.panel) return;
      }
      const key = event.key.toLowerCase();
      if (docked && key === "r") return; // The world owns R while the expedition dock is nonmodal.
      if (key === "escape") {
        event.preventDefault();
        event.stopPropagation();
        if (!event.repeat) dismiss();
        return;
      }
      const target = event.target instanceof Element ? event.target : null;
      if (!docked && !veil.contains(target)) event.stopPropagation();
      if (event.altKey || event.ctrlKey || event.metaKey || target?.closest("input, select, textarea, [contenteditable]:not([contenteditable=false])")) return;
      if (key === " " && target?.closest("button, a, summary, [role=button]")) return;
      const digit = Number(key);
      const choice = !solved && quizKeys && /^[1-3]$/.test(key) && digit <= quizKeys.count;
      if (!(key === "l" || key === "n" || key === "i" || key === "r" || (!solved && key === " ") || choice)) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.repeat) return;
      if (key === "l") flip("lt");
      else if (key === "n") flip("ltNatural");
      else if (key === "i") flip("ipa");
      else if (choice) quizKeys.pick(digit - 1);
      else onReplay();
    };
    document.addEventListener("keydown", keyDown, true);
    return () => document.removeEventListener("keydown", keyDown, true);
  }, [veil, solved, quizKeys, dismiss, onReplay, docked]);

  const dialog = <dialog ref={setVeil} className={[
    withClass("stone-phrase-veil", classNames.veil),
    expedition && "stone-expedition",
    expedition?.phone && "stone-phrase-phone",
    expedition && solved && "stone-phrase-study",
    docked && "stone-phrase-docked",
  ].filter(Boolean).join(" ")} aria-label={title}
    onKeyDown={(event) => {
      if (!docked || event.key === "Enter" || event.key === " ") event.stopPropagation();
    }}
    onCancel={(event) => { event.preventDefault(); event.stopPropagation(); dismiss(); }}
    onPointerDown={(event) => {
      event.stopPropagation();
      if (!event.isPrimary) return;
      backdropClick.current = false;
      start.current = event.target === event.currentTarget && event.button === 0
        ? { id: event.pointerId, x: event.clientX, y: event.clientY } : null;
    }}
    onPointerUp={(event) => {
      event.stopPropagation();
      const down = start.current;
      if (!down || down.id !== event.pointerId) return;
      start.current = null;
      backdropClick.current = event.target === event.currentTarget
        && Math.hypot(event.clientX - down.x, event.clientY - down.y) <= 8
        && document.elementFromPoint(event.clientX, event.clientY) === event.currentTarget;
    }}
    onPointerCancel={(event) => {
      event.stopPropagation();
      if (event.isPrimary) { start.current = null; backdropClick.current = false; }
    }}
    onClick={(event) => {
      event.stopPropagation();
      const outside = backdropClick.current && event.target === event.currentTarget;
      backdropClick.current = false;
      if (outside && !docked) { event.preventDefault(); dismiss(); }
    }}>
    <section ref={panel} tabIndex={-1} data-pad-scope={docked ? undefined : "glyph"} className={withClass("stone-phrase-card", classNames.card) + (solved ? " solved" : "")}>
      <header className="stone-phrase-header">
        <div className={withClass("stone-phrase-heading", classNames.heading)}>{heading ?? <h2>{title}</h2>}</div>
        {expedition && solved && !docked && <button type="button" className="btn soft stone-phrase-fold"
          aria-label={title} title={title} aria-expanded onClick={expedition.toggle}><Icon name="chevronDown" size={18} /></button>}
        <GameExit iconOnly className={classNames.close} label={labels.close} aria-keyshortcuts="Escape"
          onClick={(event) => { event.stopPropagation(); dismiss(); }} />
      </header>
      <div className={withClass("stone-phrase-reading", classNames.reading)}>
        <div className="stone-phrase-controls">
          <button type="button" className={withClass("stone-phrase-replay", classNames.replay)} aria-label={labels.replay} title={labels.replay}
            onClick={onReplay} onTouchEnd={docked ? (event) => {
              const touch = event.changedTouches[0];
              if (!touch || !event.currentTarget.contains(document.elementFromPoint(touch.clientX, touch.clientY))) return;
              event.preventDefault();
              onReplay();
            } : undefined}><Icon name="speaker" size={20} /></button>
          {expedition && docked && <button type="button" className="stone-phrase-expand" aria-expanded={false}
            onClick={expedition.toggle}><span lang={targetLang}>{expedition.text}</span><Icon name="chevronUp" size={16} /></button>}
          <div className="toggles">
            <button type="button" className={"toggle" + (lt ? " on" : "")} onClick={() => flip("lt")}
              title={labels.translationTitle} aria-pressed={lt}>{labels.translation}</button>
            <button type="button" className={"toggle" + (ipa ? " on" : "")} onClick={() => flip("ipa")}
              title={labels.ipaTitle} aria-pressed={ipa}>{labels.ipa}</button>
          </div>
        </div>
        {reading ? <>
          <div className={withClass(withClass("stone-phrase-text", classNames.text), interlinear ? classNames.line : undefined)}>
            {interlinear ? <Interlinear s={reading} lt={lt} nat={nat} ipa={ipa} natTip source={source} portalHost={veil ?? undefined} /> : <>
              <ReadingText sentence={reading} ipa={ipa} targetLang={targetLang} />
              {solved && lt && nat && <div className="nat" lang={helperLang}>{reading.nat}</div>}
            </>}
          </div>
          <PhraseSave sentence={reading} {...source} labels={labels} />
        </> : !shown && !solved && reveal}
      </div>
      {!solved && quiz}
      {!solved && mic}
    </section>
    {expedition && !docked && <GameExit corner label={expedition.label} data-pad-back={undefined} onClick={expedition.exit} />}
  </dialog>;
  return typeof document === "undefined" ? dialog : createPortal(dialog, document.body);
}
