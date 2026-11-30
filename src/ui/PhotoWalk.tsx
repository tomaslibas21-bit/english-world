import { PHOTO_CLUES, PHOTO_TEXT } from "../content/photo-reading";
import { PhotoClue, PhotoReadingTools, PhotoText, usePhotoLabel } from "./PhotoReading";
import { GameExit } from "./kit/GameExit";
import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { ASK_WAY_LINES, ASK_WAY_NPC, ASK_WAY_SITUATION, ASK_WAY_UI as directions } from "../content/ask-way-lines";
import { LOCATIONS } from "../content/locations";
import { PHOTO_GUIDANCE as copy, PHOTO_TARGET_NAMES, PHOTO_THINGS, PHOTO_WALK_LINES, PHOTO_WALK_META, PHOTO_WALK_NPC, PHOTO_WALK_SITUATION, PHOTO_WALK_UI as words } from "../content/photo-walk-lines";
import { TAXI_UI } from "../content/taxi";
import type { PhotoThingId } from "../content/townQuests";
import { speechSupported } from "../convo/speech";
import { game } from "../game/gameRef";
import { conversationLine } from "../game/kit/lines";
import { isPhoneDevice, richFx } from "../game/quality";
import { readPhoto } from "../game/photowalk/photos";
import { EMPTY_WALK } from "../game/photowalk/state";
import { PHOTO_FLASH_MS, photoPhoneFrameTop } from "../game/photowalk/finder";
import { reservePhotoLayout, useTownQuests, type Destination } from "../game/photowalk/store";
import { useStore, type HudState } from "../state/store";
import { Icon } from "./icons";
import { ObjectiveArrow } from "./ObjectiveArrow";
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

export function photoWalkTalkLabel(active: boolean, prompt: HudState["prompt"]) {
  if (!active || prompt?.kind !== "talk" || !prompt.label.startsWith("Kalbėtis: ")) return null;
  return copy.talkTo(prompt.label.slice("Kalbėtis: ".length)).lt;
}

/** A secondary computer shortcut that follows the existing, collision-placed nameplate. */
export function PhotoTalkShortcut({ prompt, input, onClick }: {
  prompt: NonNullable<HudState["prompt"]>; input: HudState["input"]; onClick(): void;
}) {
  const button = useRef<HTMLButtonElement>(null);
  const name = prompt.label.slice("Kalbėtis: ".length);
  useLayoutEffect(() => {
    const node = button.current, hud = node?.closest<HTMLElement>(".hud");
    if (!node || !hud) return;
    let tag: HTMLElement | undefined, frame = 0;
    const position = () => {
      if (!tag?.isConnected) tag = [...document.querySelectorAll<HTMLElement>(".nametag")]
        .find((candidate) => candidate.querySelector(":scope > b")?.textContent === name);
      const box = tag?.getBoundingClientRect();
      if (box?.width && box.height && getComputedStyle(tag!).visibility !== "hidden") {
        const bounds = hud.getBoundingClientRect();
        const sx = hud.clientWidth / bounds.width, sy = hud.clientHeight / bounds.height;
        const x = Math.max(node.offsetWidth / 2 + 8, Math.min(hud.clientWidth - node.offsetWidth / 2 - 8,
          ((box.left + box.right) / 2 - bounds.left) * sx));
        const below = (box.bottom - bounds.top) * sy + 4;
        const y = below + node.offsetHeight <= hud.clientHeight - 8 ? below
          : Math.max(8, (box.top - bounds.top) * sy - node.offsetHeight - 4);
        node.style.setProperty("--photo-talk-x", `${x}px`);
        node.style.setProperty("--photo-talk-y", `${y}px`);
      } else {
        node.style.removeProperty("--photo-talk-x");
        node.style.removeProperty("--photo-talk-y");
      }
      frame = requestAnimationFrame(position);
    };
    position();
    return () => cancelAnimationFrame(frame);
  }, [name]);
  const key = input === "gamepad" ? "X" : "E";
  return <button ref={button} className="prompt photo-talk-shortcut" aria-keyshortcuts={input === "gamepad" ? undefined : key}
    onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") event.stopPropagation(); }} onClick={onClick}>
    <kbd aria-hidden>{key}</kbd><span className="prompt-text">{prompt.label}</span>
  </button>;
}

export function PhotoTargetCard() {
  const card = useRef<HTMLElement>(null);
  const { found, status } = useWalk();
  const reading = useStore((s) => s.settings.photoReading);
  const exitLabel = usePhotoLabel(PHOTO_TEXT.exit);
  const pinned = useTownQuests((s) => s.pinned);
  const bearing = useTownQuests((s) => s.bearing);
  const hint = useTownQuests((s) => s.hint);
  const canGuide = useTownQuests((s) => s.canGuide);
  const help = useTownQuests((s) => s.help);
  const phone = isPhoneDevice();
  const setHelp = (open: boolean) => useTownQuests.setState({ help: open });
  const finished = status === "found";
  const thing = PHOTO_THINGS.find(({ id }) => id === pinned && !found.includes(id));
  const measure = useCallback(() => {
    const node = card.current, hud = node?.closest<HTMLElement>(".hud");
    if (!node || !hud) return;
    const { left, top, right, bottom, width } = node.getBoundingClientRect();
    reservePhotoLayout(hud.clientWidth, hud.clientHeight, { cardBounds: { left, top, right, bottom } });
    hud.style.setProperty("--photo-card-bottom", `${bottom}px`);
    hud.style.setProperty("--photo-card-width", `${width}px`);
    hud.style.setProperty("--photo-phone-frame-top", `${photoPhoneFrameTop(hud.clientHeight)}px`);
  }, []);
  // The distance and guide row can appear in the first commit, before ResizeObserver delivers.
  useLayoutEffect(measure);
  useLayoutEffect(() => {
    const node = card.current, hud = node?.closest<HTMLElement>(".hud");
    if (!node || !hud) return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      reservePhotoLayout(hud.clientWidth, hud.clientHeight, { cardBounds: null });
      hud?.style.removeProperty("--photo-card-bottom");
      hud?.style.removeProperty("--photo-card-width");
      hud?.style.removeProperty("--photo-phone-frame-top");
    };
  }, [measure, thing?.id, finished]);
  if (!thing && !finished) return null;
  const target = thing && PHOTO_TARGET_NAMES[thing.id];
  const reason = finished ? PHOTO_TEXT.allFound
    : hint === "outside" || hint === "unavailable" || hint === "swimming" || hint === "waiting" ? PHOTO_TEXT[hint] : null;
  return <section ref={card} className="objective-card photo-target-card" data-thing={thing?.id}
    data-phone={phone} data-help={help} data-pad-aux aria-label={PHOTO_WALK_META.title.lt}>
    <header>
      {thing ? <Sticker key={thing.id} id={thing.id} icon={thing.icon} /> : <Icon name="bookOpen" size={28} />}
      <div className="photo-target-name">
        <h3 lang={target ? (reading === "helper" ? "lt" : "en") : undefined}>{target ? reading === "helper" ? target.name.lt : target.name.en : <PhotoText sentence={PHOTO_TEXT.book} control />}</h3>
        {target && reading === "both" && <span className="en-title" lang="lt">{target.name.lt}</span>}
        <div className="photo-target-meta">
          {bearing && <span className="dist photo-bearing">
            <span className="photo-direction"><ObjectiveArrow angle={bearing.angle} /></span>
            <span>{bearing.dist} m</span>
          </span>}
          <span className="photo-progress">{found.length} / {PHOTO_THINGS.length}</span>
        </div>
      </div>
      <GameExit className="photo-finder-exit" iconOnly data-pad-aux label={exitLabel} aria-keyshortcuts="Escape"
        onClick={() => game?.modeStart("photowalk", "pause-finder")} />
    </header>
    {thing && <PhotoClue id={thing.id} sentence={PHOTO_CLUES[thing.id]} />}
    <div className="photo-tools-row">
      <PhotoReadingTools />
      <button className="photo-help" type="button" aria-label={help ? copy.dismiss.lt : copy.help.lt}
        title={help ? copy.dismiss.lt : copy.help.lt} aria-expanded={help}
        aria-controls={help ? "photo-walk-help" : undefined} onClick={() => setHelp(!help)}>{help ? <Icon name="close" size={17} /> : "?"}</button>
    </div>
    <div className="row photo-action-row">
      {canGuide && <button type="button" className="btn small photo-guide" onClick={() => game?.modeStart("photowalk", "guide")}
        title="G" aria-keyshortcuts="G"><Icon name="walk" size={17} /><PhotoText sentence={PHOTO_TEXT.guide} control /></button>}
      {canGuide && thing && <button type="button" className="photo-replay" aria-label={directions.replay} title={directions.replay}
        onClick={() => act("replay-clue")}><Icon name="speaker" size={16} /></button>}
    </div>
    {reason && <p className="photo-status" role="status"><PhotoText sentence={reason} /></p>}
    {help && <div className="photo-intro" id="photo-walk-help">
      <p><PhotoText sentence={PHOTO_TEXT.intro} /></p>
      <button className="btn small" type="button" onClick={(event) => {
        if (event.detail === 0) event.currentTarget.closest("section")?.querySelector<HTMLButtonElement>(".photo-help")?.focus();
        setHelp(false);
      }}><PhotoText sentence={PHOTO_TEXT.dismiss} control /></button>
    </div>}
  </section>;
}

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
  const hint = useTownQuests((s) => s.hint);
  const composition = useTownQuests((s) => s.composition);
  const input = useStore((s) => s.hud.input);
  const { found } = useWalk();
  const row = useRef<HTMLDivElement>(null);
  const phone = isPhoneDevice();
  const keyboard = !phone && input !== "gamepad";
  const shutterLabel = usePhotoLabel(PHOTO_TEXT.shutter);
  const openLabel = usePhotoLabel(PHOTO_TEXT.open);
  useLayoutEffect(() => {
    const el = row.current, hud = el?.closest<HTMLElement>(".hud");
    if (!el || !hud) return;
    const reserve = () => {
      const { top, height } = el.getBoundingClientRect();
      hud.style.setProperty("--photo-controls-height", `${height}px`);
      reservePhotoLayout(hud.clientWidth, hud.clientHeight, { controlsTop: top });
    };
    reserve();
    const observer = new ResizeObserver(reserve);
    observer.observe(el);
    window.addEventListener("resize", reserve);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", reserve);
      hud.style.removeProperty("--photo-controls-height");
      useTownQuests.setState({ controlsTop: null });
    };
  }, [camera]);
  if (!camera) return null;
  const style = frame && {
    left: `${frame.x * 100}%`, top: `${frame.y * 100}%`, width: `${frame.width * 100}%`,
    height: `${frame.height * 100}%`,
  };
  const partial = !!composition?.partial;
  const highlighted = !!composition?.paths.length;
  const instruction = !hint ? null
    : hint === "ready" ? (partial ? PHOTO_TEXT.partial : null)
    : hint === "finish" ? PHOTO_TEXT.allFound
    : PHOTO_TEXT[hint === "seated" && keyboard ? "standKey" : hint];
  return <>
    {style && <div className="photo-finder" style={style} data-ready={!!near} data-pinned={!!pinned && near === pinned}
      data-partial={partial || undefined} data-highlighted={highlighted || undefined} data-empty={empty || undefined}>
      <i aria-hidden /><i aria-hidden /><i aria-hidden /><i aria-hidden /><span className="photo-reticle" aria-hidden />
      {highlighted && composition && <svg className="photo-subject-highlight" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        <defs>
          <filter id="photo-subject-outline" filterUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
            <feMorphology in="SourceAlpha" operator="dilate" radius={composition.outlineOnly ? ".35" : ".65"} result="expanded" />
            <feComposite in="expanded" in2="SourceAlpha" operator="out" result="edge" />
            <feFlood className="photo-outline-ink" result="gold" />
            <feComposite in="gold" in2="edge" operator="in" result="outline" />
            <feComponentTransfer in="SourceGraphic" result="tint"><feFuncA type="linear" slope={composition.outlineOnly ? "0" : ".12"} /></feComponentTransfer>
            <feMerge><feMergeNode in="tint" /><feMergeNode in="outline" /></feMerge>
          </filter>
        </defs>
        <g filter="url(#photo-subject-outline)">
          {composition.paths.map((path, index) => <path key={index} d={path} />)}
        </g>
      </svg>}
      {instruction && <p className="photo-finder-hint" role="status"><PhotoText sentence={instruction} /></p>}
    </div>}
    <FinderFlash />
    <div className="photo-controls" ref={row} data-phone={phone} data-pad-aux>
      {frame && <button type="button" className="photo-chip" data-photo-launch="shutter" data-pad-aux data-near={near ?? undefined}
        aria-label={shutterLabel} title={shutterLabel} aria-keyshortcuts="C"
        onPointerDown={(event) => {
          if (event.button === 0) {
            event.currentTarget.focus({ preventScroll: true });
            game?.modeStart("photowalk", "camera");
          }
        }}
        onClick={(event) => { if (event.detail === 0) game?.modeStart("photowalk", "camera"); }}>
        <Icon name="camera" size={22} />{near && <PhotoText sentence={PHOTO_TEXT.shutter} control />}
        {keyboard && <kbd aria-hidden="true">C</kbd>}
      </button>}
      <button type="button" className="photo-album" data-photo-launch="album" data-pad-aux aria-label={openLabel}
        title={openLabel} onClick={openBook}>
        <span className="photo-album-cover">{filed?.jpeg ? <PhotoPrint photo={filed} /> : <Icon name="bookOpen" size={19} />}</span>
        {found.length}/{PHOTO_THINGS.length}
      </button>
    </div>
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
        <span lang="lt">{name.nat}</span>
        <div className="photo-page-actions">
          <button type="button" className="btn ghost small" aria-expanded={expanded} aria-label={whereLabel} onClick={() => {
            act("pin", thing.id);
            setClue(expanded ? null : thing.id);
          }}><PhotoText sentence={PHOTO_TEXT.where} control /></button>
          {expanded && <button type="button" className="photo-replay" aria-label={directions.replay} title={directions.replay}
            onClick={() => act("replay-clue")}><Icon name="speaker" size={16} /></button>}
        </div>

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
  return <section className="photo-sheet photo-book" data-pad-scope="photo" role="dialog" aria-modal="true" aria-label={title}>
    <img className="photo-book-cover" src={`${import.meta.env.BASE_URL}photowalk/cover.webp`} alt="" aria-hidden
      onError={(e) => { e.currentTarget.hidden = true; }} />
    <header>
      <Icon name="camera" size={23} />
      <div><h2><PhotoText sentence={heading} /></h2><p>{words.found(found.length, PHOTO_THINGS.length)}</p></div>
      <GameExit iconOnly label={closeLabel} aria-keyshortcuts="Escape" onClick={() => act("close")} />
    </header>
    {visit && line && <div className="photo-visit"><PhotoPhrase sentence={line.sentence} lineKey={line.key} /></div>}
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
        <button className="btn small" type="button" onClick={() => act("quit")}><PhotoText sentence={PHOTO_TEXT.quit} control /></button>
        <button className="btn soft small" data-pad-default data-pad-back type="button" onClick={() => setConfirm(false)}><PhotoText sentence={PHOTO_TEXT.quitNo} control /></button>
      </> : <>
        {status === "on" && <button className="btn soft small" type="button" onClick={() => act("pause")}><PhotoText sentence={PHOTO_TEXT.pause} control /></button>}
        {status === "paused" && <button className="btn small" type="button" onClick={() => act("resume")}><PhotoText sentence={PHOTO_TEXT.resume} control /></button>}
        {status !== "done" && <button className="btn ghost small" type="button" onClick={() => setConfirm(true)}><PhotoText sentence={PHOTO_TEXT.quit} control /></button>}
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
  const heading = quiz?.got ? PHOTO_TEXT.got : PHOTO_TEXT.what;
  const title = usePhotoLabel(heading);
  const closeLabel = usePhotoLabel(PHOTO_TEXT.close);
  if (!quiz) return null;
  const pick = (id: PhotoThingId) => act("pick", id);
  return <>
    <FinderFlash />
    <section className="photo-sheet photo-quiz" data-rich={richFx()} data-pad-scope="photo" data-pad-phase={quiz.got ? "found" : "quiz"} role="dialog" aria-modal="true" aria-label={title} data-thing={quiz.id}>
      <header>
        {quiz.jpeg && <img className="photo-quiz-preview" src={quiz.jpeg} alt="" width={160} height={120} />}
        <div className="photo-result" aria-live="polite">
          <h2><PhotoText sentence={heading} /></h2>
          {!quiz.got && <p><PhotoText sentence={PHOTO_TEXT.sayOrPick} /></p>}
          <p>{found.length} / {PHOTO_THINGS.length}</p>
          {quiz.got && <PhotoPhrase sentence={line?.sentence ?? photoLine(`pw_n_${quiz.id}`)} lineKey={line?.key} />}
        </div>
        <GameExit iconOnly label={closeLabel} aria-keyshortcuts="Escape" onClick={() => act("close")} />
      </header>
      {quiz.got ? <>
        <footer>
          <button type="button" className="btn soft small" onClick={() => act("book")}><PhotoText sentence={PHOTO_TEXT.open} control /></button>
          {quiz.practice
            ? <button type="button" className="btn small" onClick={() => act("practice")}><PhotoText sentence={PHOTO_TEXT.sayOrPick} control /></button>
            : <button type="button" className="btn small" data-pad-default onClick={() => act("close")}><PhotoText sentence={PHOTO_TEXT.next} control /></button>}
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
        {quiz.wrong && <p role="status"><PhotoText sentence={PHOTO_TEXT.wrong} /></p>}
      </>}
    </section>
  </>;
}

function PhotoFinale() {
  const { line, choices, mic } = useTownQuests();
  const title = usePhotoLabel(PHOTO_TEXT.book);
  const closeLabel = usePhotoLabel(PHOTO_TEXT.close);
  return <section className="photo-sheet photo-finale" data-pad-scope="photo" role="dialog" aria-modal="true" aria-label={title}>
    <header>
      <h2><PhotoText sentence={PHOTO_TEXT.book} /></h2>
      <GameExit iconOnly label={closeLabel} aria-keyshortcuts="Escape" onClick={() => act("close")} />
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
