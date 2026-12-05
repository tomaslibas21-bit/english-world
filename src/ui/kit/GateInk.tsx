import { Fragment, useLayoutEffect, useMemo, useRef } from "react";
import { targetLang } from "../../content/gym";
import type { Sentence } from "../../convo/compose";
import { ridePhraseParts } from "../../game/road/ridePhraseText";
import { karaokeWords, readingTimings } from "../../game/road/karaoke";
import type { CueClock } from "../../game/road/pacer";
import type { Phrase } from "../../game/road/words";
import { Interlinear } from "../Interlinear";
import { TL } from "../i18n";
import { GlossLine } from "./GlossLine";

export function followGateInk(root: HTMLElement, schedule: Phrase["t"], cue: CueClock | undefined, answered: boolean, motion: MediaQueryList) {
  const spans = root.querySelectorAll(".gate-ink-word, .u .en");
  let written = -1;
  const paint = () => {
    const { lit } = karaokeWords(schedule, cue?.readingTime ?? Infinity, motion.matches);
    if (lit !== written) {
      spans.forEach((word, i) => word.classList.toggle("lit", i < lit));
      written = lit;
    }
    if (answered && (!cue || cue.end !== undefined)) root.classList.add("settled");
  };
  root.classList.remove("settled");
  paint();
  const unsubscribe = cue?.subscribe(paint);
  motion.addEventListener("change", paint);
  return () => { unsubscribe?.(); motion.removeEventListener("change", paint); };
}

export function GateInk({ text, gap, cue, answered = false, timings, situationId }: {
  text: string; gap?: Sentence; cue?: CueClock; answered?: boolean; timings?: Phrase["t"]; situationId?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const words = useMemo(() => gap ? gap.units.map((unit) => unit.en) : text.trim().split(/\s+/), [text, gap]);
  const displayWords = useMemo(() => ridePhraseParts(words), [words]);
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const schedule = timings?.length === words.length ? timings : readingTimings(words, cue?.estimate ?? 0);
    return followGateInk(root, schedule, cue, answered, motion);
  }, [cue, answered, timings, words, gap]);
  if (gap) return <div ref={ref} className="road-gap gate-ink-gap">
    {situationId && TL === "es" ? <Interlinear s={gap} unitText={displayWords} lt ipa={false} partial source={{ situationId }} /> : <GlossLine sentence={gap} unitText={displayWords} gloss />}
  </div>;
  return <div ref={ref} className="gate-ink" data-silent-answer={answered && !cue || undefined}><span lang={targetLang.split("-")[0]}>
    {displayWords.map((word, i) => <Fragment key={i}>{i > 0 && " "}<span className="gate-ink-word">{word}</span></Fragment>)}
  </span></div>;
}
