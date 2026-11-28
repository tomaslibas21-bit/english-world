import { GameExit } from "./kit/GameExit";
import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { ASK_WAY_LINES, ASK_WAY_NPC, ASK_WAY_SITUATION, ASK_WAY_UI as directions } from "../content/ask-way-lines";
import { LOCATIONS } from "../content/locations";
import { PHOTO_THINGS, PHOTO_WALK_LINES, PHOTO_WALK_NPC, PHOTO_WALK_SITUATION, PHOTO_WALK_UI as words } from "../content/photo-walk-lines";
import { TAXI_UI } from "../content/taxi";
import type { PhotoThingId } from "../content/townQuests";
import { speechSupported } from "../convo/speech";
import { game } from "../game/gameRef";
import { conversationLine } from "../game/kit/lines";
import { isPhoneDevice, richFx } from "../game/quality";
import { readPhoto } from "../game/photowalk/photos";
import { EMPTY_WALK } from "../game/photowalk/state";
import { PHOTO_FLASH_MS } from "../game/photowalk/finder";
import { useTownQuests, type Destination } from "../game/photowalk/store";
import { useStore } from "../state/store";
import { Icon } from "./icons";
import { FeedbackBadge } from "./kit/FeedbackBadge";
import { PhotoPrint, revealPhotoClue } from "./PhotoPrint";
import { GlossLine } from "./kit/GlossLine";
import { PhraseSave } from "./kit/PhraseSave";
import { InlineNpcCaption } from "./kit/InlineNpcCaption";
import "./townQuests.css";

const act = (name: string, value?: string | boolean) => game?.modeAction("photowalk", name, value);
const openBook = () => game?.modeStart("photowalk", "book");
const photoSource = { situationId: PHOTO_WALK_SITUATION };
const photoLine = (key: string) => conversationLine(PHOTO_WALK_SITUATION, PHOTO_WALK_NPC, key, PHOTO_WALK_LINES, false)!;
const useWalk = () => useStore((s) => s.progress.photoWalk ?? EMPTY_WALK);

function FinderFlash() {
  const feedback = useTownQuests((s) => s.feedback);
  if (feedback?.kind !== "exposure") return null;
  const { x, y, width, height } = feedback.crop;
  return <div key={feedback.at} className="photo-flash" aria-hidden style={{
    left: `${x * 100}%`, top: `${y * 100}%`, width: `${width * 100}%`, height: `${height * 100}%`,
    animationDuration: `${PHOTO_FLASH_MS}ms`,
  }} />;
}

export function PhotoChip() {
  const camera = useTownQuests((s) => s.camera);
  const frame = useTownQuests((s) => s.frame);
  const near = useTownQuests((s) => s.near);
  const filed = useTownQuests((s) => s.filed);
  const empty = useTownQuests((s) => s.feedback?.kind === "empty");
  const pinned = useTownQuests((s) => s.pinned);
  const { found } = useWalk();
  const row = useRef<HTMLDivElement>(null);
  const [openClue, setOpenClue] = useState<PhotoThingId | null>(null);
  const lt = useStore((state) => state.settings.lt);
  const phone = isPhoneDevice();
  const rich = richFx();
  useLayoutEffect(() => {
    const el = row.current, hud = el?.closest<HTMLElement>(".hud");
    if (!el || !hud) return;
    const reserve = () => hud.style.setProperty("--photo-controls-height", `${el.getBoundingClientRect().height}px`);
    reserve();
    const observer = new ResizeObserver(reserve);
    observer.observe(el);
    return () => { observer.disconnect(); hud.style.removeProperty("--photo-controls-height"); };
  }, [camera]);
  if (!camera) return null;
  const style = frame && {
    left: `${frame.x * 100}%`, top: `${frame.y * 100}%`, width: `${frame.width * 100}%`,
    height: `${frame.height * 100}%`,
  };
  return <>
    {style && <div className="photo-finder" style={style} data-ready={!!near} data-pinned={!!pinned && near === pinned} data-empty={empty || undefined} aria-hidden="true">
      <i /><i /><i /><i /><span className="photo-reticle" />
    </div>}
    <FinderFlash />
    <div className="photo-controls" ref={row} data-phone={phone} data-pad-aux>
      {frame && <button type="button" className="photo-chip" data-photo-launch="shutter" data-pad-aux data-near={near ?? undefined}
        aria-label={words.shoot} title={words.shoot} aria-keyshortcuts="C"
        onPointerDown={(event) => {
          if (event.button === 0) {
            event.currentTarget.focus({ preventScroll: true });
            game?.modeStart("photowalk", "camera");
          }
        }}
        onClick={(event) => { if (event.detail === 0) game?.modeStart("photowalk", "camera"); }}>
        <Icon name="camera" size={22} />{!phone && <kbd aria-hidden="true">C</kbd>}
      </button>}
      <button type="button" className="photo-album" data-photo-launch="album" data-pad-aux aria-label={words.open}
        title={words.open} onClick={openBook}>
        <span className="photo-album-cover">{filed?.jpeg ? <PhotoPrint photo={filed} /> : <Icon name="bookOpen" size={19} />}</span>
        {found.length}/{PHOTO_THINGS.length}
      </button>
      {!rich && frame && <div className="photo-clue-actions">
        {pinned && <>
          <button type="button" className="photo-clue-toggle" data-pad-aux aria-expanded={openClue === pinned}
            aria-label={words.where} title={words.where} onClick={() => setOpenClue(openClue === pinned ? null : pinned)}>
            <Icon name="pin" size={19} />
          </button>
          <button type="button" className="photo-replay" data-pad-aux aria-label={directions.replay} title={directions.replay}
            onClick={() => act("replay-clue")}><Icon name="speaker" size={18} /></button>
        </>}
      </div>}
    </div>
    {style && pinned && (rich || openClue === pinned) && <aside className="photo-clue" style={{
      "--photo-frame-top": style.top, "--photo-frame-right": `${(frame.x + frame.width) * 100}%`,
    } as CSSProperties} data-rich={rich}>
      {rich && <Sticker key={pinned} id={pinned} icon={PHOTO_THINGS.find(({ id }) => id === pinned)!.icon} />}
      <div>
        <GlossLine sentence={photoLine(`pw_n_${pinned}`)} gloss={lt} compact />
        <InlineNpcCaption key={pinned} line={{ ...photoSource, key: `pw_w_${pinned}`, sentence: photoLine(`pw_w_${pinned}`), speakerId: PHOTO_WALK_NPC }} />
      </div>
      {rich && <button type="button" className="photo-replay" data-pad-aux aria-label={directions.replay} title={directions.replay}
        onClick={() => act("replay-clue")}><Icon name="speaker" size={18} /></button>}
    </aside>}
    {frame && <GameExit className="photo-finder-exit" corner iconOnly data-pad-aux label={words.quit} aria-keyshortcuts="Escape"
      onClick={() => game?.modeStart("photowalk", "pause-finder")} />}
  </>;
}

export function PhotoBookContact({ close }: { close(): void }) {
  const { status, found } = useWalk();
  const light = useStore((s) => s.settings.play === "light");
  if (light || (status !== "paused" && status !== "found" && status !== "done")) return null;
  return <button type="button" className="contact photo-contact" data-photo-launch="contact" onClick={() => { close(); openBook(); }}>
    <span className="avatar"><Icon name="camera" size={21} /></span>
    <span className="txt"><b>{words.phone}</b><span>{found.length}/{PHOTO_THINGS.length}</span></span>
  </button>;
}

/** An empty page's sticker (public/photowalk/<id>.webp, batch 5 media); the icon until it loads, or if it is missing. */
function Sticker({ id, icon }: { id: string; icon: string }) {
  const [state, setState] = useState<"loading" | "ok" | "missing">("loading");
  return <span className="photo-placeholder" aria-hidden data-sticker={state}>
    {state !== "ok" && icon}
    {state !== "missing" && <img src={`${import.meta.env.BASE_URL}photowalk/${id}.webp`} alt="" hidden={state !== "ok"}
      onLoad={() => setState("ok")} onError={() => setState("missing")} />}
  </span>;
}

function PhotoPage({ thing, found }: { thing: typeof PHOTO_THINGS[number]; found: boolean }) {
  const pinned = useTownQuests((s) => s.pinned === thing.id);
  const [showNote, setShowNote] = useState(false);
  const note = useRef<HTMLDivElement>(null);
  const expanded = pinned && showNote && !found;
  const name = photoLine(`pw_n_${thing.id}`);
  const photo = found ? readPhoto(thing.id) : null;
  useLayoutEffect(() => {
    if (expanded && note.current) revealPhotoClue(note.current);
  }, [expanded]);
  return <li className="photo-page" data-thing={thing.id} data-found={found} data-pinned={pinned}>
    {photo ? <img src={photo} alt="" width={160} height={120} /> : <Sticker id={thing.id} icon={thing.icon} />}
    {found
      ? <>
        <PhotoPhrase sentence={name} compact />
        <button type="button" className="btn ghost small photo-practice" onClick={() => act("practice", thing.id)}>{words.sayOrPick}</button>
      </>
      : <>
        <span lang="lt">{name.nat}</span>
        <div className="photo-page-actions">
          <button type="button" className="btn ghost small" aria-expanded={expanded} onClick={() => {
            act("pin", thing.id);
            setShowNote(!expanded);
          }}>{words.where}</button>
          {expanded && <button type="button" className="photo-replay" aria-label={directions.replay} title={directions.replay}
            onClick={() => act("replay-clue")}><Icon name="speaker" size={16} /></button>}
        </div>
        {expanded && <div ref={note} className="photo-clue-phrase">
          <InlineNpcCaption line={{ ...photoSource, key: `pw_w_${thing.id}`, sentence: photoLine(`pw_w_${thing.id}`), speakerId: PHOTO_WALK_NPC }} />
        </div>}
      </>}
  </li>;
}

function PhotoPhrase({ sentence, lineKey, compact }: { sentence: ReturnType<typeof photoLine>; lineKey?: string; compact?: boolean }) {
  return <div className="phrase-save-row" data-line={lineKey}>
    <GlossLine sentence={sentence} gloss compact={compact} source={photoSource} />
    <PhraseSave sentence={sentence} {...photoSource} iconOnly />
  </div>;
}

function PhotoBook() {
  const { status, found } = useWalk();
  const { visit, line } = useTownQuests();
  const [confirm, setConfirm] = useState(false);
  const title = status === "done" ? words.done : words.book;
  return <section className="photo-sheet photo-book" data-pad-scope="photo" role="dialog" aria-modal="true" aria-label={title}>
    <img className="photo-book-cover" src={`${import.meta.env.BASE_URL}photowalk/cover.webp`} alt="" aria-hidden
      onError={(e) => { e.currentTarget.hidden = true; }} />
    <header>
      <Icon name="camera" size={23} />
      <div><h2>{title}</h2><p>{words.found(found.length, PHOTO_THINGS.length)}</p></div>
      <GameExit iconOnly label={words.close} onClick={() => act("close")} />
    </header>
    {visit && line && <div className="photo-visit"><PhotoPhrase sentence={line.sentence} lineKey={line.key} /></div>}
    <ol className="photo-pages">
      {PHOTO_THINGS.map((thing) => <PhotoPage key={thing.id} thing={thing} found={found.includes(thing.id)} />)}
    </ol>
    <footer data-pad-scope={confirm ? "photo-confirm" : undefined}>
      {confirm ? <>
        <div className="photo-confirm">{words.quitAsk}</div>
        <button className="btn small" type="button" onClick={() => act("quit")}>{words.quitYes}</button>
        <button className="btn soft small" data-pad-default data-pad-back type="button" onClick={() => setConfirm(false)}>{words.quitNo}</button>
      </> : <>
        {status === "on" && <button className="btn soft small" type="button" onClick={() => act("pause")}>{words.pause}</button>}
        {status === "paused" && <button className="btn small" type="button" onClick={() => act("resume")}>{words.resume}</button>}
        {status !== "done" && <button className="btn ghost small" type="button" onClick={() => setConfirm(true)}>{words.quit}</button>}
      </>}
    </footer>
  </section>;
}

function PhotoMic({ finale = false }: { finale?: boolean }) {
  const mic = useTownQuests((s) => s.mic);
  if (!speechSupported()) return null;
  const listening = mic.status === "starting" || mic.status === "listening";
  return <button type="button" className={`mic${listening ? " listening" : ""}`} aria-label={listening ? TAXI_UI.micOff : TAXI_UI.micOn}
    aria-pressed={listening} onClick={() => act("mic", finale ? !listening : undefined)}><Icon name="mic" size={23} /></button>;
}

function PhotoQuiz() {
  const { quiz, line, mic } = useTownQuests();
  const { found } = useWalk();
  if (!quiz) return null;
  const title = quiz.got ? words.got : words.whatIsIt;
  const pick = (id: PhotoThingId) => act("pick", id);
  return <>
    <FinderFlash />
    <section className="photo-sheet photo-quiz" data-rich={richFx()} data-pad-scope="photo" data-pad-phase={quiz.got ? "found" : "quiz"} role="dialog" aria-modal="true" aria-label={title} data-thing={quiz.id}>
      <header>
        {quiz.jpeg && <img className="photo-quiz-preview" src={quiz.jpeg} alt="" width={160} height={120} />}
        <div className="photo-result" aria-live="polite">
          <h2>{title}</h2>
          {quiz.got
            ? <p>{found.length}/{PHOTO_THINGS.length}</p>
            : <p>{words.sayOrPick}</p>}
          {quiz.got && <PhotoPhrase sentence={line?.sentence ?? photoLine(`pw_n_${quiz.id}`)} lineKey={line?.key} />}
        </div>
        <GameExit iconOnly label={words.close} onClick={() => act("close")} />
      </header>
      {quiz.got ? <>
        <footer>
          <button type="button" className="btn soft small" onClick={() => act("practice")}>{words.sayOrPick}</button>
          <button type="button" className="btn small" onClick={() => act("book")}>{words.open}</button>
        </footer>
      </> : <>
        <div className="photo-choices">
          {quiz.choices.map((id) => {
            const sentence = photoLine(`pw_n_${id}`);
            return <div className="phrase-save-row" key={id}>
              <button type="button" className="btn soft" data-choice={id} lang="en"
                disabled={quiz.misses.includes(id)} onClick={() => pick(id)}>
                {sentence.en}{quiz.misses.includes(id) && <FeedbackBadge correct={false} />}
              </button>
              <PhraseSave sentence={sentence} situationId={PHOTO_WALK_SITUATION} iconOnly />
            </div>;
          })}
        </div>
        <div className="photo-quiz-mic"><PhotoMic />{mic.heard && <span lang="en">{mic.heard}</span>}</div>
        {quiz.wrong && <p role="status">{words.wrong}</p>}
      </>}
    </section>
  </>;
}

function PhotoFinale() {
  const { line, choices, mic } = useTownQuests();
  return <section className="photo-sheet photo-finale" data-pad-scope="photo" role="dialog" aria-modal="true" aria-label={words.book}>
    <header>
      <h2>{words.book}</h2>
      <GameExit iconOnly label={words.close} onClick={() => act("close")} />
    </header>
    {line && <div aria-live="polite"><PhotoPhrase sentence={line.sentence} lineKey={line.key} /></div>}
    {choices.length > 0 && <div className="photo-choices">
      {choices.map(({ key, sentence }) => <div className="phrase-save-row" key={key}>
        <button data-line={key} type="button" className="btn soft" onClick={() => act("choose", key)}>
          <GlossLine sentence={sentence} gloss compact />
        </button>
        <PhraseSave sentence={sentence} situationId={PHOTO_WALK_SITUATION} iconOnly />
      </div>)}
      <div className="photo-quiz-mic"><PhotoMic finale />{mic.heard && <span lang="en">{mic.heard}</span>}</div>
      {mic.status === "unclear" && <p role="status">{words.wrong}</p>}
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
        <button type="button" data-line={key} aria-expanded={lt || gloss}
          onClick={() => setRevealed((ids) => gloss ? ids.filter((id) => id !== key) : [...ids, key])}>
          <GlossLine sentence={sentence} gloss={lt || gloss} compact />
        </button>
        <PhraseSave sentence={sentence} situationId={ASK_WAY_SITUATION} iconOnly />
      </div>;
    })}
  </div>;
}

export function DirectionsCard() {
  const place = useTownQuests((s) => s.directions);
  const replaying = useTownQuests((s) => s.replaying);
  if (!place) return null;
  const action = (name: string) => game?.modeAction("directions", name);
  return <section className="directions-card" data-pad-aux aria-label={directions.card} data-destination={place.id}>
    <header>
      <Icon name="pin" size={19} />
      <div><h2>{directions.card}</h2><p>{directions.to(LOCATIONS[place.location].lt)}</p></div>
      <button type="button" className="quest-close" aria-label={directions.close} onClick={() => action("close")}><Icon name="close" size={19} /></button>
    </header>
    <DirectionLines key={place.id} place={place} />
    <footer>
      <button type="button" className="btn ghost small" disabled={replaying} onClick={() => action("replay")}><Icon name="speaker" size={15} />{directions.replay}</button>
      <button type="button" className="btn small" onClick={() => action("guide")}><Icon name="walk" size={15} />{directions.guide}</button>
    </footer>
  </section>;
}

export function QuestArrival() {
  const arrival = useTownQuests((s) => s.arrival);
  return arrival > 0 ? <Icon key={arrival} name="sparkles" className="quest-arrival quest-sparkle" size={32} /> : null;
}
