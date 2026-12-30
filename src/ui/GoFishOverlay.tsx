import { normalizeLearnerName } from "../state/learnerName";
import { standaloneGloss } from "../content/phrase-context";
import { GameExit } from "./kit/GameExit";
import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { BARISTA_UI } from "../content/barista";
import { GOFISH_CONVERSATION, GOFISH_DECKS, GOFISH_NAMES, GOFISH_UI as words, GOFISH_WORDS, goFishWordSentence, type GoFishWord } from "../content/gofish";
import { GOFISH_SPEAKER_NAMES } from "../content/gofish-lines";
import { NPCS } from "../content/npcs";
import { ROAD_UI } from "../content/road";
import { speechSupported } from "../convo/speech";
import { game } from "../game/gameRef";
import { nextDeck, type Npc, type Word } from "../game/gofish/logic";
import { goFishPicture as pictureFor } from "../game/gofish/props";
import { useGoFish } from "../game/gofish/store";
import { useStore } from "../state/store";
import { Icon } from "./icons";
import { InlineNpcCaption } from "./kit/InlineNpcCaption";
import { GlossLine } from "./kit/GlossLine";
import { FeedbackBadge } from "./kit/FeedbackBadge";
import { PhraseChooser } from "./kit/PhraseChooser";
import { PhraseSave } from "./kit/PhraseSave";
import { SayIt } from "./kit/SayIt";
import { ScoreCard, ScoreNumber } from "./kit/ScoreCard";

const act = (name: string, value?: string | boolean) => game?.modeAction("gofish", name, value);
const exit = () => game?.modeExit();
const labelUnits = (text: string) => Math.max(...text.split(/\s+/u).map((part) => part.length)) * 0.64;
const { situation: situationId } = GOFISH_CONVERSATION;
const source = { situationId };

export function PictureCard({ word, picture }: { word: GoFishWord; picture?: string }) {
  const [loaded, setLoaded] = useState<string>();
  const [failed, setFailed] = useState<string>();
  const gloss = standaloneGloss(word.en, word.lt);
  const showPicture = !!picture && loaded === picture && failed !== picture;
  if (gloss === null) return null;
  return <span className="gofish-word" style={{
    "--en-label-units": labelUnits(word.en), "--lt-label-units": labelUnits(gloss),
  } as CSSProperties}>
    <span className="gofish-art" aria-hidden="true">
      {!showPicture && word.icon}
      {picture && failed !== picture && <img alt="" src={picture} hidden={!showPicture}
        onLoad={() => setLoaded(picture)} onError={() => setFailed(picture)} />}
    </span>
    <strong lang="en">{word.en}</strong>
    <small lang="lt">{gloss}</small>
  </span>;
}

/** The deck's own back (public/gofish/back.webp) over the drawn pattern, which shows if the picture is missing. */
const BACK_ART = { "--card-back-art": `url("${import.meta.env.BASE_URL}gofish/back.webp")` } as CSSProperties;
function CardBack() { return <span className="gofish-back" aria-hidden="true" style={BACK_ART} />; }

function CardPicture({ word }: { word: string }) {
  return <img className="gofish-face" alt="" draggable={false} src={pictureFor(word)} />;
}

function PairPictures({ slot, word, compact = false }: { slot: string; word: string; compact?: boolean }) {
  const position = compact ? `${slot}-corner` : slot;
  return <div className="gofish-pair-pictures" data-slot={slot} data-word={word} data-compact={compact || undefined} style={{
    left: `var(--gf-${position}-x, 50%)`, top: `var(--gf-${position}-y, 50%)`,
  }}>
    <CardPicture word={word} /><CardPicture word={word} />
  </div>;
}

function hostAt(event: PointerEvent<HTMLButtonElement>): Npc | null {
  const button = document.elementFromPoint(event.clientX, event.clientY)?.closest(".gofish-person:enabled");
  const id = button?.getAttribute("data-target");
  return id === "dan" || id === "nora" ? id : null;
}

export default function GoFishOverlay({ touch }: { touch: boolean }) {
  const { round, step, line, choices, gloss, busy, target, picked, hintCard, hintReply, tip, phone,
    mic, micOn, drawn, drawSayIt, result, review, retry, incoming, mate, landing, handSlot, tallyPulse, turnPulse } = useGoFish();
  const learner = useStore((s) => normalizeLearnerName(s.progress.profile?.name));
  const pointer = useRef<{
    id: number; word: Word; x: number; y: number; offsetX: number; offsetY: number; dragging: boolean; ticked: boolean;
  } | null>(null);
  const suppressClick = useRef(false);
  const [drag, setDrag] = useState<{ word: Word; host: Npc | null } | null>(null);
  if (result && round) {
    const { winner, right, replies, cards } = result;
    return <div className="gofish-result"><ScoreCard title={words.title} celebrate={winner === "learner"} said={result.said}
      score={winner === "learner" ? words.youWin : winner ? words.winner(GOFISH_NAMES[winner].nom) : words.tie}
      rows={[
        { label: words.yourPairs, value: <ScoreNumber value={round.pairs.learner.length} /> },
        ...GOFISH_SPEAKER_NAMES.map((id) => ({ label: words.pairsOf(GOFISH_NAMES[id].gen), value: <ScoreNumber value={round.pairs[id].length} /> })),
        { label: words.rightReplies, value: `${right} ${words.of} ${replies}` },
      ]}
      phrases={{ label: words.cards, count: cards }}
      review={review}
      again={{ label: words.again, subtitle: words.nextDeck(GOFISH_DECKS[nextDeck(round.deck)].lt), run: () => act("again") }}
      done={{ label: words.done, run: exit }}
    /></div>;
  }

  const deck = GOFISH_DECKS[round?.deck ?? 0];
  const hand = round?.hands.learner ?? [];
  const slots = hand.filter((word) => word !== handSlot?.word);
  if (handSlot) slots.splice(handSlot.index, 0, handSlot.word);
  const asking = step === "ask" && !!choices.length && !busy;
  const speaker = busy ? line?.speaker : undefined;
  const visibleChoices = step === "ask" ? choices.filter(({ key }) => key === `gf_ask_${picked}`) : choices;
  const chooser = [
    ...(visibleChoices.length > 1 ? visibleChoices.map(({ sentence }) => ({ sentence, situationId })) : []),
    ...(drawn ? [drawn, ...slots.filter((word) => word !== drawn)] : slots)
      .map((id) => ({ sentence: goFishWordSentence(GOFISH_WORDS[id]), situationId })),
  ];
  const listening = mic.status === "starting" || mic.status === "listening";
  const coach = step === "ask" && busy ? null : mic.status === "unclear" ? BARISTA_UI.retry : tip;
  const cueName = line?.speaker === "learner" ? learner : line && NPCS[line.speaker].name;
  const startDrag = (event: PointerEvent<HTMLButtonElement>, word: Word) => {
    if (!asking || !event.isPrimary || event.button !== 0) return;
    suppressClick.current = false;
    const art = event.currentTarget.querySelector(".gofish-art")!.getBoundingClientRect();
    pointer.current = {
      id: event.pointerId, word, x: event.clientX, y: event.clientY,
      offsetX: art.left + art.width / 2 - event.clientX, offsetY: art.top + art.height / 2 - event.clientY,
      dragging: false, ticked: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const moveDrag = (event: PointerEvent<HTMLButtonElement>) => {
    const active = pointer.current;
    if (!asking || !active || active.id !== event.pointerId) return;
    if (!active.dragging) {
      if (Math.hypot(event.clientX - active.x, event.clientY - active.y) < 8) return;
      active.dragging = suppressClick.current = true;
      act("drag-card", active.word);
    }
    const host = hostAt(event);
    if (host && !active.ticked) {
      active.ticked = true;
      act("drag-hover", host);
    }
    const overlay = event.currentTarget.closest<HTMLElement>(".gofish-overlay");
    const dock = host ? overlay?.querySelector(`.gofish-person[data-target="${host}"]`)?.getBoundingClientRect() : undefined;
    overlay?.style.setProperty("--gf-drag-x", `${dock ? dock.left + dock.width / 2 : event.clientX + active.offsetX}px`);
    overlay?.style.setProperty("--gf-drag-y", `${dock ? dock.top : event.clientY + active.offsetY}px`);
    if (drag?.word !== active.word || drag.host !== host) setDrag({ word: active.word, host });
  };
  const finishDrag = (event: PointerEvent<HTMLButtonElement>, released: boolean) => {
    const active = pointer.current;
    if (!active || active.id !== event.pointerId) return;
    pointer.current = null;
    if (!active.dragging) return;
    setDrag(null);
    const host = released && asking ? hostAt(event) : null;
    if (host && useGoFish.getState().picked === active.word) act("host", host);
  };
  return <div className="gofish-overlay" data-pad-scope="gofish" data-pad-phase={step} lang="lt" data-deck={deck.id}>
    <header className="gofish-header">
      <span className="gofish-deck gofish-paper"><CardBack />{deck.lt}</span>
      <div className="gofish-header-actions">
        <PhraseChooser key={`${step}:${drawn ?? ""}`} entries={chooser} />
        <GameExit label={words.done} aria-keyshortcuts="Escape" showEscape={!touch} onClick={exit} />
      </div>
    </header>
    {line && <div className="gofish-top gofish-cue gofish-paper" data-line={line.key} data-speaker={line.speaker}>
      <div className="gofish-sentence" aria-live="polite">
        {(cueName || retry) && <b className="gofish-speaker" lang={line.speaker === "learner" ? undefined : "en"}>{cueName}
          {step === "reply" && speaker === "learner" && <span className="gofish-turn-icon" data-turn-cue="speaker" aria-hidden="true">
            <Icon name="speaker" size={16} />
          </span>}
          {retry && <FeedbackBadge correct={false} />}
        </b>}
        {line.speaker === "learner" ? <GlossLine sentence={line.sentence} gloss={gloss} source={source} />
          : <InlineNpcCaption key={line.key} line={{ ...line, ...source }} />}
      </div>
      <div className="gofish-replay">
        <button type="button" title={ROAD_UI.replay} aria-label={ROAD_UI.replay} disabled={busy} onClick={() => act("hear")}>
          <Icon name="speaker" size={18} />
        </button>
        {line.speaker === "learner" && <>
          {!gloss && <button type="button" onClick={() => act("show")}>{BARISTA_UI.show}</button>}
          <PhraseSave sentence={line.sentence} {...source} iconOnly />
        </>}
      </div>
    </div>}
    {round && phone && <div className="gofish-table-pictures" aria-hidden="true">
      {(["learner", ...GOFISH_SPEAKER_NAMES] as const).map((owner) => {
        const word = round.pairs[owner].at(-1);
        return word && <PairPictures key={owner} slot={owner} word={word} compact={!!(incoming || mate || landing)} />;
      })}
      {incoming && <div className="gofish-incoming" data-word={incoming}><CardPicture word={incoming} /></div>}
      {mate && <div className="gofish-mate" data-word={mate}><CardPicture word={mate} /></div>}
      {landing && <PairPictures slot="landing" word={landing.word} />}
    </div>}
    {asking && drag && <div className="gofish-drag" data-docked={!!drag.host || undefined} aria-hidden="true">
      <CardPicture word={drag.word} />
    </div>}
    {drawn && <div className="gofish-drawn" data-word={drawn} data-say-it={!!drawSayIt} aria-hidden={drawSayIt ? undefined : true}>
      <PictureCard word={GOFISH_WORDS[drawn]} picture={pictureFor(drawn)} />
      <SayIt game="gofish" cue={drawSayIt} />
    </div>}
    {round && <div className="gofish-opponents" role="group" aria-label={words.askWhom}>
      {GOFISH_SPEAKER_NAMES.map((id) => {
        const count = round.hands[id].length, pairs = round.pairs[id].length;
        const selected = step === "ask" && target === id;
        const speaking = speaker === id;
        return <button type="button" key={id} data-target={id} className="gofish-person gofish-paper"
          disabled={!asking || count === 0} aria-pressed={step === "ask" ? selected : undefined}
          data-drag-over={asking && drag?.host === id || undefined}
          onClick={(event) => { if (event.detail) event.currentTarget.blur(); act("host", id); }}>
          <strong lang="en" data-next={turnPulse?.host === id || undefined}>{NPCS[id].name}</strong>
          <span className="gofish-turn-icon" data-turn-cue={speaking ? "speaker" : selected ? "target" : undefined} aria-hidden="true">
            {speaking ? <Icon name="speaker" size={16} /> : selected && <Icon name="check" size={16} strokeWidth={2.4} />}
          </span>
          <span className="gofish-count"><CardBack />{count}</span>
          <span className="gofish-count" data-tally-pulse={tallyPulse === id || undefined} aria-label={`${words.pairsOf(GOFISH_NAMES[id].gen)} ${pairs}`}>
            <i className="gofish-pair-icon" aria-hidden="true" />{pairs}
          </span>
          {!touch && <kbd data-show={asking && count > 0} aria-hidden={!asking || count === 0}>{id === "dan" ? "← / D" : "→ / N"}</kbd>}
        </button>;
      })}
    </div>}
    {round && <div className="gofish-bottom">
      {coach && <div className="gofish-tip gofish-paper" role="status">{coach}</div>}
      <div className="gofish-console gofish-paper">
        <div className="gofish-hand-caption">
          <span>{words.hand}</span>
          <span className="gofish-count" data-tally-pulse={tallyPulse === "learner" || undefined} aria-live="polite"><i className="gofish-pair-icon" aria-hidden="true" />
            {words.yourPairs} <strong className="gofish-tally">{round.pairs.learner.length}</strong></span>
        </div>
        {slots.length > 0 && <div className="gofish-hand" data-count={slots.length} role="group" aria-label={words.hand}>
          {slots.map((id) => {
            const reserved = handSlot?.word === id;
            return <button type="button" key={id} data-word={reserved ? undefined : id} disabled={!asking || reserved}
              data-reserved={reserved || undefined} aria-hidden={reserved || undefined}
              data-drag-source={asking && drag?.word === id || undefined}
              aria-pressed={asking && !reserved ? picked === id : undefined} className={`gofish-card${hintCard === id ? " gofish-glow" : ""}`}
              onPointerDown={(event) => startDrag(event, id)} onPointerMove={moveDrag}
              onPointerUp={(event) => finishDrag(event, true)} onPointerCancel={(event) => finishDrag(event, false)}
              onLostPointerCapture={(event) => finishDrag(event, false)}
              onClick={(event) => {
                if (event.detail) event.currentTarget.blur(); // Enter asks now, it does not press the card again
                if (!suppressClick.current || event.detail === 0) act("card", id);
                suppressClick.current = false;
              }}>
              {!touch && asking && !reserved && <kbd>{(hand.indexOf(id) + 1) % 10}</kbd>}
              <PictureCard word={GOFISH_WORDS[id]} picture={pictureFor(id)} />
            </button>;
          })}
        </div>}
        <div className="gofish-actions">
          {step === "fish" ? <button type="button" className="gofish-fish" disabled={busy} onClick={() => act("fish")}>
            <CardBack /><span>{words.fish}<small>{words.pondLeft(round.pond.length)}</small></span>{!touch && <kbd>F</kbd>}
          </button> : <>
            {!!choices.length && speechSupported() && <button type="button" className={`mic${listening ? " listening" : ""}`}
              aria-label={micOn && listening ? BARISTA_UI.micOff : BARISTA_UI.micOn} aria-pressed={micOn && listening} disabled={busy}
              onClick={() => act("mic", !(micOn && listening))}><Icon name="mic" size={22} /></button>}
            {!!visibleChoices.length ? visibleChoices.map(({ key, sentence }) => {
              const choice = <button type="button" key={key} data-line={key} disabled={busy}
                className={`gofish-choice${hintReply === key || tip && (step === "ask" || step === "pair") ? " gofish-glow" : ""}`}
                onClick={() => act("choose", key)}>
                {!touch && <kbd>{key === "gf_yes" ? "Y" : key === "gf_nope" ? "N" : "Enter"}</kbd>}
                {step === "ask" && picked && <CardPicture word={picked} />}
                <span lang="en">{sentence.en}</span>{gloss && <small lang="lt">{sentence.nat}</small>}
              </button>;
              return visibleChoices.length === 1 ? <div className="phrase-save-row" key={key}>
                {choice}<PhraseSave sentence={sentence} situationId={situationId} iconOnly />
              </div> : choice;
            }) : <span className="gofish-status">
              {asking && !tip ? words.pickCard
                : round.turn !== "learner" && !tip ? words.turnOf(GOFISH_NAMES[round.turn].gen) : null}
            </span>}
            <span className="gofish-pond"><CardBack />{words.pondLeft(round.pond.length)}</span>
          </>}
        </div>
      </div>
    </div>}
  </div>;
}
