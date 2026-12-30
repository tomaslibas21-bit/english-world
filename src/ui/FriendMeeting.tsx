import { speechSupported } from "../convo/speech";
import { NPCS } from "../content/npcs";
import { game } from "../game/gameRef";
import { useMeeting } from "../game/phone/meeting";
import { useStore } from "../state/store";
import { Icon } from "./icons";
import { L, TL } from "./i18n";
import { GlossChoice, GlossLine } from "./kit/GlossLine";
import { PhraseSave } from "./kit/PhraseSave";

const source = { situationId: "s83-invite-call" };

export default function FriendMeeting() {
  const { line, choices, mic, micOn } = useMeeting();
  // (after a silence or an error the microphone is off by itself: its button listens again, it doesn't switch off)
  const listening = micOn && (mic.status === "listening" || mic.status === "starting");
  const gloss = useStore((s) => s.settings.lt);
  const answerGloss = useStore((s) => s.settings.sayLt);
  return (
    // (a grid for the controller: up and down go from answer to answer, right to the answer's save beside it)
    <section className="friend-meeting" data-pad-scope="meeting" data-pad-grid="" data-pad-phase={choices[0]?.key} aria-label={NPCS.lizzie.name}>
      <header>
        <b>{NPCS.lizzie.name}</b>
        {choices.length > 0 && speechSupported() && (
          <button className={"icon-btn" + (mic.status === "listening" ? " listening" : "")}
            aria-label={listening ? L("Išjungti mikrofoną") : L("Įjungti mikrofoną")} aria-pressed={listening}
            onClick={() => game?.modeAction("friend-meeting", "mic", !listening)}>
            <Icon name="mic" size={20} />
          </button>
        )}
      </header>
      {line && <div className="phrase-save-row" data-meeting-line={line.key}>
        <GlossLine sentence={line.sentence} gloss={gloss} source={source} />
        <PhraseSave sentence={line.sentence} {...source} />
      </div>}
      {choices.map(({ key, sentence }) => <div className="phrase-save-row" key={key}>
        <GlossChoice className="btn soft" data-meeting-answer={key} data-pad-answer={key} sentence={sentence}
          gloss={answerGloss} onClick={() => game?.modeAction("friend-meeting", "answer", key)} />
        <PhraseSave sentence={sentence} {...source} />
      </div>)}
      {mic.heard && <small lang={TL} aria-live="polite">{mic.heard}</small>}
    </section>
  );
}
