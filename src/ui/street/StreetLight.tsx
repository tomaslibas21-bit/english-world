import { useStreet } from "../../game/street/StreetLife";
import { STREET_WORDS as words } from "../../game/street/words";
import { NpcCaption } from "../kit/NpcCaption";
import { StreetCard, StreetIconButton } from "./StreetCard";
import type { KitLine } from "../../game/kit/dialogue";
import type { PassingLine } from "../../game/life/passingLine";

function ChatterLine({ line, passing, dismiss }: { line: KitLine; passing: PassingLine; dismiss(): void }) {
  return <NpcCaption line={{ ...line, situationId: "street", sourceLabel: words.overheard }}
    passing={{ line: passing, onTap: (action) => { if (action === "dismiss") dismiss(); }, onDismiss: dismiss }} />;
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
