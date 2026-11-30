import { useCallback, useRef, useState } from "react";
import { speechSupported } from "../convo/speech";
import { useCenoteTour } from "../game/cenoteTour/store";
import { useStore } from "../state/store";
import { game } from "../game/gameRef";
import { HL, L, TL } from "./i18n";
import { Icon } from "./icons";
import { InlineNpcCaption } from "./kit/InlineNpcCaption";
import { GlossChoice, GlossLine } from "./kit/GlossLine";
import "./cenoteTour.css";

const act = (name: string, value: string | boolean) => game?.modeAction("cenote-tour", name, value);

export default function CenoteTour({ touch }: { touch: boolean }) {
  const { line, choices, mic, micOn, answer, looking } = useCenoteTour();
  const answerGloss = useStore((s) => s.settings.sayLt);
  const drag = useRef<{ pointer: number; x: number } | null>(null);
  const resetDrag = useCallback((node: HTMLDivElement | null) => { if (!node) drag.current = null; }, []);
  const [natural, setNatural] = useState(false);
  const listening = mic.status === "starting" || mic.status === "listening";
  return <>
    <div className="cenote-tour-wash" aria-hidden="true" />
    <div className="cenote-tour-curtain" />
    {looking && <div className="cenote-tour-look" aria-hidden="true"
      onPointerDown={(event) => {
        if (event.button !== 0 || drag.current) return;
        drag.current = { pointer: event.pointerId, x: event.clientX };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const pull = drag.current;
        if (!pull || pull.pointer !== event.pointerId) return;
        act("look", String((event.clientX - pull.x) * 0.12));
        pull.x = event.clientX;
      }}
      ref={resetDrag}
      onLostPointerCapture={() => { drag.current = null; }}>
      <span className="cenote-tour-look-hint">
        <Icon name="chevronRight" size={14} /><Icon name="chevronRight" size={14} />
      </span>
    </div>}
    {line && <section className="cenote-tour-card" onKeyDown={(event) => {
      if (event.key === "Enter" || event.key === " ") event.stopPropagation();
    }}>
      <div className="cenote-tour-heading">
        <b data-speaker="ines" lang={TL}>Inés</b>
        <div>
          <button type="button" title={L("Natūralus vertimas")} aria-label={L("Natūralus vertimas")} aria-pressed={natural}
            data-action="natural" onClick={() => setNatural(!natural)}><Icon name="bookOpen" size={20} /></button>
          {!!choices.length && speechSupported() && <button type="button" data-action="mic" data-listening={listening}
            aria-label={listening ? L("Išjungti mikrofoną") : L("Įjungti mikrofoną")} aria-pressed={listening}
            onClick={() => act("mic", !listening || !micOn)}><Icon name="mic" size={20} /></button>}
        </div>
      </div>
      {mic.status === "unclear" && !!choices.length && <small role="status" lang={HL}>
        {L("Pabandykite dar kartą.")} {mic.heard && <span lang={TL}>{mic.heard}</span>}
      </small>}
      <div data-line={line.key} data-speaker="ines" className="cenote-tour-line" aria-live="polite">
        <InlineNpcCaption key={line.key} line={{ ...line, situationId: line.source?.situationId ?? "x14-cenote" }} />
      </div>
      {answer && <div data-line={answer.key} data-speaker="learner" className="cenote-tour-answer">
        <GlossLine sentence={answer.sentence} compact={natural} gloss={answerGloss || natural} />
      </div>}
      {!!choices.length && <div className="cenote-tour-choices">
        {choices.map(({ key, sentence }, i) => <GlossChoice key={key} data-action="choose" data-line={key} sentence={sentence} compact={natural}
          gloss={answerGloss || natural} onClick={() => act("choose", key)}>
          {!touch && <kbd>{i + 1}</kbd>}
        </GlossChoice>)}
      </div>}
    </section>}
  </>;
}
