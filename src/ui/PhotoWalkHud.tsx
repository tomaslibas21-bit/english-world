import { PHOTO_CLUES, PHOTO_TEXT } from "../content/photo-reading";
import { PhotoClue, PhotoReadingTools, PhotoText, usePhotoLabel } from "./PhotoReading";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { PHOTO_GUIDANCE as copy, PHOTO_TARGET_NAMES, PHOTO_THINGS, PHOTO_WALK_LINES, PHOTO_WALK_NPC, PHOTO_WALK_SITUATION, PHOTO_WALK_UI as words } from "../content/photo-walk-lines";
import { game } from "../game/gameRef";
import { EMPTY_WALK } from "../game/photowalk/state";
import { PHOTO_FLASH_MS, photoPhoneFrameTop } from "../game/photowalk/finder";
import { reservePhotoLayout, useTownQuests } from "../game/photowalk/store";
import { ASK_WAY_UI as directions } from "../content/ask-way-lines";
import { useStore, type HudState, type Toast } from "../state/store";
import { TownToast } from "./Toasts";
import { Icon } from "./icons";
import { HL, L, TL } from "./i18n";
import { GameExit } from "./kit/GameExit";
import { ObjectiveArrow } from "./ObjectiveArrow";
import { conversationLine } from "../game/kit/lines";
import { isPhoneDevice } from "../game/quality";
import { PhotoPrint } from "./PhotoPrint";
import "./townQuests.css";

export const photoLine = (key: string) => conversationLine(PHOTO_WALK_SITUATION, PHOTO_WALK_NPC, key, PHOTO_WALK_LINES, false)!;
export const useWalk = () => useStore((s) => s.progress.photoWalk ?? EMPTY_WALK);

export const photoCopy = (line: { en: string; lt: string }) => HL === "en" ? line.en : line.lt;
const talkPrefix = L("Kalbėtis: {name}", { name: "" });
const openBook = () => game?.modeStart?.("photowalk", "book");
const act = (name: string) => game?.modeAction("photowalk", name);

export function photoWalkTalkLabel(active: boolean, prompt: HudState["prompt"]) {
  if (!active || prompt?.kind !== "talk" || !prompt.label.startsWith(talkPrefix)) return null;
  return photoCopy(copy.talkTo(prompt.label.slice(talkPrefix.length)));
}

/** A secondary computer shortcut that follows the existing, collision-placed nameplate. */
export function PhotoTalkShortcut({ prompt, input, onClick }: {
  prompt: NonNullable<HudState["prompt"]>; input: HudState["input"]; onClick(): void;
}) {
  const button = useRef<HTMLButtonElement>(null);
  const name = prompt.label.slice(talkPrefix.length);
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
  const bookLabel = usePhotoLabel(PHOTO_TEXT.book);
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
    data-phone={phone} data-help={help} data-pad-aux aria-label={bookLabel}>
    <header>
      {thing ? <Sticker key={thing.id} id={thing.id} icon={thing.icon} /> : <Icon name="bookOpen" size={28} />}
      <div className="photo-target-name">
        <h3 lang={target ? (reading === "helper" ? HL : TL) : undefined}>{target ? reading === "helper" ? photoCopy(target.name) : target.target : <PhotoText sentence={PHOTO_TEXT.book} control />}</h3>
        {target && reading === "both" && <span className="en-title" lang={HL}>{photoCopy(target.name)}</span>}
        <div className="photo-target-meta">
          {bearing && <span className="dist photo-bearing">
            <span className="photo-direction"><ObjectiveArrow angle={bearing.angle} /></span>
            <span>{bearing.dist} m</span>
          </span>}
          <span className="photo-progress">{found.length} / {PHOTO_THINGS.length}</span>
        </div>
      </div>
      <GameExit className="photo-finder-exit" iconOnly data-pad-tool="photo-exit" label={exitLabel} aria-keyshortcuts="Escape"
        onClick={() => game?.modeStart?.("photowalk", "pause-finder")} />
    </header>
    {thing && <PhotoClue id={thing.id} sentence={PHOTO_CLUES[thing.id]} />}
    <div className="photo-tools-row">
      <PhotoReadingTools />
      <button className="photo-help" type="button" aria-label={help ? photoCopy(copy.dismiss) : photoCopy(copy.help)}
        title={help ? photoCopy(copy.dismiss) : photoCopy(copy.help)} aria-expanded={help}
        aria-controls={help ? "photo-walk-help" : undefined} onClick={() => setHelp(!help)}>{help ? <Icon name="close" size={17} /> : "?"}</button>
    </div>
    <div className="row photo-action-row">
      {canGuide && <button type="button" className="btn small photo-guide" onClick={() => game?.modeStart?.("photowalk", "guide")}
        title="G" aria-keyshortcuts="G"><Icon name="walk" size={17} /><PhotoText sentence={PHOTO_TEXT.guide} control /></button>}
      {canGuide && thing && <button type="button" className="photo-replay" aria-label={L(directions.replay)} title={L(directions.replay)}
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

export function FinderFlash() {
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
      {frame && <button type="button" className="photo-chip" data-photo-launch="shutter" data-pad-tool="photo-chip" data-near={near ?? undefined}
        aria-label={shutterLabel} title={shutterLabel} aria-keyshortcuts="C"
        onPointerDown={(event) => {
          if (event.button === 0) {
            event.currentTarget.focus({ preventScroll: true });
            game?.modeStart?.("photowalk", "camera");
          }
        }}
        onClick={(event) => { if (event.detail === 0) game?.modeStart?.("photowalk", "camera"); }}>
        <Icon name="camera" size={22} />{near && <PhotoText sentence={PHOTO_TEXT.shutter} control />}
        {keyboard && <kbd aria-hidden="true">C</kbd>}
      </button>}
      <button type="button" className="photo-album" data-photo-launch="album" data-pad-tool="photo-album" aria-label={openLabel}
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
  return <button type="button" className="contact photo-contact" data-photo-launch="contact" data-pad-tool="photo-book" onClick={() => { close(); openBook(); }}>
    <span className="avatar"><Icon name="camera" size={21} /></span>
    <span className="txt"><b>{L(words.phone)}</b><span>{found.length}/{PHOTO_THINGS.length}</span></span>
  </button>;
}

export function Sticker({ id, icon }: { id: string; icon: string }) {
  const [state, setState] = useState<"loading" | "ok" | "missing">("loading");
  return <span className="photo-placeholder" aria-hidden data-sticker={state}>
    {state !== "ok" && icon}
    {state !== "missing" && <img src={`${import.meta.env.BASE_URL}photowalk/${id}.webp`} alt="" hidden={state !== "ok"}
      onLoad={() => setState("ok")} onError={() => setState("missing")} />}
  </span>;
}

export function QuestArrival({ toast }: { toast: Toast | null }) {
  if (toast?.kind !== "success" || toast.title !== L(directions.arrived)) return <TownToast toast={toast} />;
  const arrival = { ...toast, icon: "sparkles" as const };
  return <div className="quest-arrival"><TownToast toast={arrival} /></div>;
}
