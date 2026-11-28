import { useStreet } from "../../game/street/StreetLife";
import { STREET_WORDS as words } from "../../game/street/words";
import { PhraseSave } from "../kit/PhraseSave";
import { StreetCard, StreetIconButton } from "./StreetCard";
import type { KitLine } from "../../game/kit/dialogue";
import type { PassingLine } from "../../game/life/passingLine";
import { PassingLineClose, PassingLinePin, PassingLineTap, usePassingLine } from "../PassingLineTap";
import { HL } from "../i18n";
import { GlossLine } from "../kit/GlossLine";

function ChatterLine({ line, passing, dismiss }: { line: KitLine; passing: PassingLine; dismiss(): void }) {
  usePassingLine(passing);
  return <div className="phrase-save-row" data-passing-line>
    <PassingLineTap line={passing} className="street-line" onTap={(action) => { if (action === "dismiss") dismiss(); }}>
      <span className="passing-line-first-row">
        <PassingLinePin line={passing} />
        <GlossLine sentence={line.sentence} gloss={false} compact />
      </span>
      {passing.translated && <small className="street-tr" lang={HL}>{line.sentence.nat}</small>}
    </PassingLineTap>
    <PhraseSave sentence={line.sentence} situationId="street" sourceLabel={words.overheard} />
    <PassingLineClose line={passing} onDismiss={dismiss} />
  </div>;
}

export function StreetLight() {
  const chatter = useStreet((s) => s.lightChatter);
  return <>
    <StreetCard light />
    {chatter && <section className="street-light street-light-chatter" key={chatter.key} aria-label={words.overheard}>
      <header className="street-head">
        <h2>{words.overheard}</h2>
        <StreetIconButton icon="play" label={words.replay} onClick={chatter.play} />
        <StreetIconButton icon="close" label={words.dismiss} onClick={chatter.dismiss} />
      </header>
      {chatter.lines.map((line, index) => <ChatterLine key={line.key} line={line} passing={chatter.passing[index]} dismiss={chatter.dismiss} />)}
    </section>}
  </>;
}
