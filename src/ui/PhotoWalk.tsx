import { PHOTO_TEXT } from "../content/photo-reading";
import { PhotoText, usePhotoLabel } from "./PhotoReading";
import { GameExit } from "./kit/GameExit";
import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ASK_WAY_LINES, ASK_WAY_NPC, ASK_WAY_SITUATION, ASK_WAY_UI as directions } from "../content/ask-way-lines";
import { LOCATIONS } from "../content/locations";
import { PHOTO_TARGET_NAMES, PHOTO_THINGS, PHOTO_WALK_NPC, PHOTO_WALK_SITUATION, PHOTO_WALK_UI as words } from "../content/photo-walk-lines";
import { HL, L, TL } from "./i18n";
import type { PhotoThingId } from "../content/townQuests";
import type { Sentence } from "../convo/compose";
import { speechSupported } from "../convo/speech";
import { game } from "../game/gameRef";
import { useStore } from "../state/store";
import { conversationLine } from "../game/kit/lines";
import { phraseEntries } from "../game/kit/phrases";
import { richFx } from "../game/quality";
import { readPhoto } from "../game/photowalk/photos";
import { useTownQuests, type Destination } from "../game/photowalk/store";
import { Icon } from "./icons";
import { InlineNpcCaption } from "./kit/InlineNpcCaption";
import { GlossLine } from "./kit/GlossLine";
import { PhraseChooser } from "./kit/PhraseChooser";
import { PhraseSave } from "./kit/PhraseSave";
import { FeedbackBadge } from "./kit/FeedbackBadge";
import { revealPhotoClue } from "./PhotoPrint";
import { FinderFlash, Sticker, photoCopy, photoLine, useWalk } from "./PhotoWalkHud";

const act = (name: string, value?: string | boolean) => game?.modeAction("photowalk", name, value);
const photoSource = { situationId: PHOTO_WALK_SITUATION };
const directionSource = { situationId: ASK_WAY_SITUATION };

/** An empty page's sticker (public/photowalk/<id>.webp, batch 5 media); the icon until it loads, or if it is missing. */
function PhotoPage({ thing, found, clue, setClue }: { thing: typeof PHOTO_THINGS[number]; found: boolean; clue: PhotoThingId | null; setClue(id: PhotoThingId | null): void }) {
  const pinned = useTownQuests((s) => s.pinned === thing.id);
  const expanded = pinned && clue === thing.id && !found;
  const whereLabel = usePhotoLabel(PHOTO_TEXT.where);
  const name = photoLine(`pw_n_${thing.id}`);
  const photo = found ? readPhoto(thing.id) : null;

  return <li className="photo-page" data-thing={thing.id} data-found={found} data-pinned={pinned}>
    {photo ? <img src={photo} alt="" width={160} height={120} /> : <Sticker id={thing.id} icon={thing.icon} />}
    {found
      ? <>
        <PhotoPhrase sentence={name} compact />
        <button type="button" className="btn ghost small photo-practice" onClick={() => act("practice", thing.id)}><PhotoText sentence={PHOTO_TEXT.sayOrPick} control /></button>
      </>
      : <>
        <div><strong lang={TL}>{PHOTO_TARGET_NAMES[thing.id].target}</strong><br /><span lang={HL}>{photoCopy(PHOTO_TARGET_NAMES[thing.id].name)}</span></div>
        <div className="photo-page-actions">
          <button type="button" className="btn ghost small" aria-expanded={expanded} aria-label={whereLabel} onClick={() => {
            act("pin", thing.id);
            setClue(expanded ? null : thing.id);
          }}><PhotoText sentence={PHOTO_TEXT.where} control /></button>
          {expanded && <button type="button" className="photo-replay" aria-label={L(directions.replay)} title={L(directions.replay)}
            onClick={() => act("replay-clue")}><Icon name="speaker" size={16} /></button>}
        </div>

      </>}
  </li>;
}

function PhotoPhrase({ sentence, compact }: { sentence: Sentence; compact?: boolean }) {
  return <div className="phrase-save-row">
    <GlossLine sentence={sentence} gloss compact={compact} source={photoSource} />
    <PhraseSave sentence={sentence} {...photoSource} />
  </div>;
}

function PhotoBook() {
  const [clue, setClue] = useState<PhotoThingId | null>(null);
  const note = useRef<HTMLLIElement>(null);
  const pinned = useTownQuests((s) => s.pinned);
  useLayoutEffect(() => {
    if (clue && note.current) revealPhotoClue(note.current);
  }, [clue]);
  const { status, found } = useWalk();
  const { visit, line } = useTownQuests();
  const [confirm, setConfirm] = useState(false);
  const heading = status === "done" ? PHOTO_TEXT.done : PHOTO_TEXT.book;
  const title = usePhotoLabel(heading);
  const closeLabel = usePhotoLabel(PHOTO_TEXT.close);
  return <section className="photo-sheet photo-book" data-pad-scope="modal" role="dialog" aria-modal="true" aria-label={title}>
    <img className="photo-book-cover" src={`${import.meta.env.BASE_URL}photowalk/cover.webp`} alt="" aria-hidden
      onError={(e) => { e.currentTarget.hidden = true; }} />
    <header>
      <Icon name="camera" size={23} />
      <div><h2><PhotoText sentence={heading} /></h2><p>{L(words.found, { n: found.length, of: PHOTO_THINGS.length })}</p></div>
      <GameExit iconOnly label={closeLabel} aria-keyshortcuts="Escape" onClick={() => act("close")} />
    </header>
    {visit && line && <div className="photo-visit" data-line={line.key}><PhotoPhrase sentence={line.sentence} /></div>}
    <ol className="photo-pages">
      {PHOTO_THINGS.map((thing) => <PhotoPage key={thing.id} thing={thing} found={found.includes(thing.id)} clue={clue} setClue={setClue} />)}
      {clue && clue === pinned && !found.includes(clue) && <li ref={note} className="photo-clue-phrase" style={{
        "--clue-row-2": Math.floor(PHOTO_THINGS.findIndex((thing) => thing.id === clue) / 2) + 2,
        "--clue-row-3": Math.floor(PHOTO_THINGS.findIndex((thing) => thing.id === clue) / 3) + 2,
        "--clue-row-4": Math.floor(PHOTO_THINGS.findIndex((thing) => thing.id === clue) / 4) + 2,
      } as CSSProperties}>
        <InlineNpcCaption line={{ ...photoSource, key: `pw_w_${clue}`, sentence: photoLine(`pw_w_${clue}`), speakerId: PHOTO_WALK_NPC }} />
      </li>}
    </ol>
    <footer data-pad-scope={confirm ? "photo-confirm" : undefined}>
      {confirm ? <>
        <div className="photo-confirm"><PhotoText sentence={PHOTO_TEXT.quitAsk} /></div>
        <button className="btn small" type="button" data-pad-no-default onClick={() => act("quit")}><PhotoText sentence={PHOTO_TEXT.quit} control /></button>
        <button className="btn soft small" type="button" data-pad-back data-pad-default onClick={() => setConfirm(false)}><PhotoText sentence={PHOTO_TEXT.quitNo} control /></button>
      </> : <>
        {status === "on" && <button className="btn soft small" type="button" onClick={() => act("pause")}><PhotoText sentence={PHOTO_TEXT.pause} control /></button>}
        {status === "paused" && <button className="btn small" type="button" onClick={() => act("resume")}><PhotoText sentence={PHOTO_TEXT.resume} control /></button>}
        {status !== "done" && <button className="btn ghost small" type="button" data-pad-tool="photo-stop" onClick={() => setConfirm(true)}><PhotoText sentence={PHOTO_TEXT.quit} control /></button>}
      </>}
    </footer>
  </section>;
}
function PhotoMic({ finale = false }: { finale?: boolean }) {
  const mic = useTownQuests((s) => s.mic);
  if (!speechSupported()) return null;
  const listening = mic.status === "starting" || mic.status === "listening";
  return <button type="button" className={`mic${listening ? " listening" : ""}`} aria-label={listening ? L("Išjungti mikrofoną") : L("Įjungti mikrofoną")}
    aria-pressed={listening} onClick={() => act("mic", finale ? !listening : undefined)}><Icon name="mic" size={23} /></button>;
}

function PhotoQuiz() {
  const { quiz, line, mic } = useTownQuests();
  const { found } = useWalk();
  const options = useMemo(() => quiz?.choices.map((id) => ({ id, sentence: photoLine(`pw_n_${id}`) })) ?? [], [quiz?.choices]);
  const entries = useMemo(() => phraseEntries(photoSource.situationId, options), [options]);
  const heading = quiz?.got ? PHOTO_TEXT.got : PHOTO_TEXT.what;
  const title = usePhotoLabel(heading);
  const closeLabel = usePhotoLabel(PHOTO_TEXT.close);
  if (!quiz) return null;
  const pick = (id: PhotoThingId) => act("pick", id);
  return <>
    <FinderFlash />
    <section className="photo-sheet photo-quiz" data-rich={richFx()} data-pad-scope="modal" data-pad-phase={quiz.got ? "found" : "quiz"} role="dialog" aria-modal="true" aria-label={title} data-thing={quiz.id}>
      <header>
        {quiz.jpeg && <img className="photo-quiz-preview" src={quiz.jpeg} alt="" width={160} height={120} />}
        <div className="photo-result" aria-live="polite">
          <h2><PhotoText sentence={heading} /></h2>
          {quiz.got
            ? <p>{found.length}/{PHOTO_THINGS.length}</p>
            : <p><PhotoText sentence={PHOTO_TEXT.sayOrPick} /></p>}
          {quiz.got && <div data-line={line?.key}><PhotoPhrase sentence={line?.sentence ?? photoLine(`pw_n_${quiz.id}`)} /></div>}
        </div>
        <GameExit iconOnly label={closeLabel} aria-keyshortcuts="Escape" onClick={() => act("close")} />
      </header>
      {quiz.got ? <>
        <footer>
          <button type="button" className="btn soft small" onClick={() => act("book")}><PhotoText sentence={PHOTO_TEXT.open} control /></button>
          {quiz.practice ? <button type="button" className="btn small" onClick={() => act("practice")}><PhotoText sentence={PHOTO_TEXT.sayOrPick} control /></button>
            : <button type="button" className="btn small" data-pad-default onClick={() => act("close")}><PhotoText sentence={PHOTO_TEXT.next} control /></button>}
        </footer>
      </> : <>
        <div className="photo-choices">
          {options.map(({ id, sentence }) => <div className="photo-choice" key={id}>
            <button type="button" className="btn soft" data-choice={id} lang={TL}
              disabled={quiz.misses.includes(id)} onClick={() => pick(id)}>{sentence.en}</button>
            {quiz.misses.includes(id) && <FeedbackBadge correct={false} />}
          </div>)}
        </div>
        <div className="photo-quiz-mic"><PhotoMic />{mic.heard && <span lang={TL}>{mic.heard}</span>}<PhraseChooser entries={entries} /></div>
        {quiz.wrong && <p role="status"><PhotoText sentence={PHOTO_TEXT.wrong} /></p>}
      </>}
    </section>
  </>;
}

function PhotoFinale() {
  const { line, choices, mic } = useTownQuests();
  const entries = useMemo(() => phraseEntries(photoSource.situationId, choices), [choices]);
  const title = usePhotoLabel(PHOTO_TEXT.book);
  const closeLabel = usePhotoLabel(PHOTO_TEXT.close);
  return <section className="photo-sheet photo-finale" data-pad-scope="modal" role="dialog" aria-modal="true" aria-label={title}>
    <header>
      <h2><PhotoText sentence={PHOTO_TEXT.book} /></h2>
      <GameExit iconOnly label={closeLabel} aria-keyshortcuts="Escape" onClick={() => act("close")} />
    </header>
    {line && <div aria-live="polite" data-line={line.key}><PhotoPhrase sentence={line.sentence} /></div>}
    {choices.length > 0 && <div className="photo-choices">
      {choices.map(({ key, sentence }) => <button key={key} data-line={key} type="button" className="btn soft" onClick={() => act("choose", key)}>
        <GlossLine sentence={sentence} gloss compact />
      </button>)}
      <div className="photo-quiz-mic"><PhotoMic finale />{mic.heard && <span lang={TL}>{mic.heard}</span>}<PhraseChooser entries={entries} targetOnly={false} /></div>
      {mic.status === "unclear" && <p role="status"><PhotoText sentence={PHOTO_TEXT.wrong} /></p>}
    </div>}
  </section>;
}

export function PhotoWalkOverlay() {
  const screen = useTownQuests((s) => s.screen);
  if (!screen) return null;
  return <div className="photo-backdrop">
    {screen === "book" ? <PhotoBook /> : screen === "quiz" ? <PhotoQuiz /> : <PhotoFinale />}
  </div>;
}

function DirectionLines({ place }: { place: Destination }) {
  const [revealed, setRevealed] = useState<string[]>([]);
  const lt = useStore((state) => state.settings.lt);
  return <div className="direction-lines">
    {place.lines.map((key) => {
      const sentence = conversationLine(ASK_WAY_SITUATION, ASK_WAY_NPC, key, ASK_WAY_LINES, false);
      const gloss = revealed.includes(key);
      return sentence && <div className="phrase-save-row" key={key}>
        <button type="button" data-line={key} aria-expanded={gloss}
          onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") event.stopPropagation(); }}
          onClick={() => setRevealed((ids) => gloss ? ids.filter((id) => id !== key) : [...ids, key])}>
          <GlossLine sentence={sentence} gloss={lt || gloss} compact />
        </button>
        <PhraseSave sentence={sentence} {...directionSource} />
      </div>;
    })}
  </div>;
}

export function DirectionsCard() {
  const place = useTownQuests((s) => s.directions);
  const replaying = useTownQuests((s) => s.replaying);
  if (!place) return null;
  const action = (name: string) => game?.modeAction("directions", name);
  return <section className="directions-card" aria-label={L(directions.card)} data-destination={place.id}>
    <header>
      <Icon name="pin" size={19} />
      <div><h2>{L(directions.card)}</h2><p>{L(directions.to, { place: LOCATIONS[place.location].lt })}</p></div>
      <button type="button" className="quest-close" aria-label={L(directions.close)} onClick={() => action("close")}><Icon name="close" size={19} /></button>
    </header>
    <DirectionLines key={place.id} place={place} />
    <footer>
      <button type="button" className="btn ghost small" disabled={replaying} onClick={() => action("replay")}><Icon name="speaker" size={15} />{L(directions.replay)}</button>
      <button type="button" className="btn small" onClick={() => action("guide")}><Icon name="walk" size={15} />{L(directions.guide)}</button>
    </footer>
  </section>;
}
