import { speechSupported } from "../convo/speech";
import { NPCS } from "../content/npcs";
import { game } from "../game/gameRef";
import { useMeeting } from "../game/phone/meeting";
import { useStore } from "../state/store";
import { Icon } from "./icons";
import { GlossLine } from "./kit/GlossLine";

export default function LizzieMeeting() {
  const { line, choices, mic, micOn } = useMeeting();
  // (after a silence or an error the microphone is off by itself: its button listens again, it doesn't switch off)
  const listening = micOn && (mic.status === "listening" || mic.status === "starting");
  const gloss = useStore((s) => s.settings.lt);
  const answerGloss = useStore((s) => s.settings.sayLt);
  return (
    <section className="lizzie-meeting" data-pad-scope="meeting" data-pad-phase={choices.map(({ key }) => key).join(" ")} aria-label={NPCS.lizzie.name}>
      <header>
        <b>{NPCS.lizzie.name}</b>
        {choices.length > 0 && speechSupported() && (
          <button className={"icon-btn" + (mic.status === "listening" ? " listening" : "")}
            aria-label={listening ? "Išjungti mikrofoną" : "Įjungti mikrofoną"} aria-pressed={listening}
            onClick={() => game?.modeAction("lizzie-meeting", "mic", !listening)}>
            <Icon name="mic" size={20} />
          </button>
        )}
      </header>
      {line && <div data-meeting-line={line.key}><GlossLine sentence={line.sentence} gloss={gloss} /></div>}
      {choices.map(({ key, sentence }) => (
        <button className="btn soft" key={key} data-meeting-answer={key} onClick={() => game?.modeAction("lizzie-meeting", "answer", key)}>
          <GlossLine sentence={sentence} gloss={answerGloss} />
        </button>
      ))}
      {mic.heard && <small lang="en" aria-live="polite">{mic.heard}</small>}
    </section>
  );
}
