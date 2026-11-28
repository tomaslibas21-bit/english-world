import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { PHOTO_THINGS, PHOTO_WALK_LINES, PHOTO_WALK_NPC, PHOTO_WALK_SITUATION, PHOTO_WALK_UI as words } from "../content/photo-walk-lines";
import { game } from "../game/gameRef";
import { EMPTY_WALK } from "../game/photowalk/state";
import { PHOTO_FLASH_MS } from "../game/photowalk/finder";
import { useTownQuests } from "../game/photowalk/store";
import { ASK_WAY_UI as directions } from "../content/ask-way-lines";
import { useStore, type Toast } from "../state/store";
import { TownToast } from "./Toasts";
import { Icon } from "./icons";
import { HL, L } from "./i18n";
import { GameExit } from "./kit/GameExit";
import { InlineNpcCaption } from "./kit/InlineNpcCaption";
import { GlossLine } from "./kit/GlossLine";
import type { PhotoThingId } from "../content/townQuests";
import { conversationLine } from "../game/kit/lines";
import { isPhoneDevice, richFx } from "../game/quality";
import { PhotoPrint } from "./PhotoPrint";
import "./townQuests.css";

export const photoLine = (key: string) => conversationLine(PHOTO_WALK_SITUATION, PHOTO_WALK_NPC, key, PHOTO_WALK_LINES, false)!;
export const useWalk = () => useStore((s) => s.progress.photoWalk ?? EMPTY_WALK);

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
    left: `${frame.x * 100}%`, top: `${frame.y * 100}%`, width: `${frame.width * 100}%`, height: `${frame.height * 100}%`,
  };
  return <>
    {style && <div className="photo-finder" style={style} data-ready={!!near} data-pinned={!!pinned && near === pinned} data-empty={empty || undefined} aria-hidden="true">
      <i /><i /><i /><i /><span className="photo-reticle" />
    </div>}
    <FinderFlash />
    <div className="photo-controls" ref={row} data-phone={phone}>
      {frame && <button type="button" className="photo-chip" data-photo-launch="shutter" data-pad-tool="photo-chip" data-near={near ?? undefined}
        aria-label={L(words.shoot)} title={L(words.shoot)} aria-keyshortcuts="C"
        onPointerDown={(event) => {
          if (event.button === 0) {
            event.currentTarget.focus({ preventScroll: true });
            game?.modeStart?.("photowalk", "camera");
          }
        }}
        onClick={(event) => { if (event.detail === 0) game?.modeStart?.("photowalk", "camera"); }}>
        <Icon name="camera" size={22} />{!phone && <kbd aria-hidden="true">C</kbd>}
      </button>}
      <button type="button" className="photo-album" data-photo-launch="album" data-pad-tool="photo-album" aria-label={L(words.open)}
        title={L(words.open)} onClick={() => game?.modeStart?.("photowalk", "book")}>
        <span className="photo-album-cover">{filed?.jpeg ? <PhotoPrint photo={filed} /> : <Icon name="bookOpen" size={19} />}</span>
        {found.length}/{PHOTO_THINGS.length}
      </button>
      {!rich && frame && <div className="photo-clue-actions">
        {pinned && <>
          <button type="button" className="photo-clue-toggle" data-pad-tool="photo-clue" aria-expanded={openClue === pinned}
            aria-label={L(words.where)} title={L(words.where)} onClick={() => setOpenClue(openClue === pinned ? null : pinned)}>
            <Icon name="pin" size={19} />
          </button>
          <button type="button" className="photo-replay" data-pad-tool="photo-clue-replay" aria-label={L(directions.replay)} title={L(directions.replay)}
            onClick={() => game?.modeAction("photowalk", "replay-clue")}><Icon name="speaker" size={18} /></button>
        </>}
      </div>}
    </div>
    {frame && style && pinned && (rich || openClue === pinned) && <aside className="photo-clue" style={{
      "--photo-frame-top": style.top, "--photo-frame-right": `${(frame.x + frame.width) * 100}%`,
    } as CSSProperties} data-rich={rich}>
      {rich && <span className="photo-placeholder" aria-hidden>{PHOTO_THINGS.find(({ id }) => id === pinned)!.icon}</span>}
      <div>
        <GlossLine sentence={photoLine(`pw_n_${pinned}`)} gloss={lt} compact />
        <InlineNpcCaption key={pinned} line={{ key: `pw_w_${pinned}`, sentence: photoLine(`pw_w_${pinned}`), situationId: PHOTO_WALK_SITUATION, speakerId: PHOTO_WALK_NPC }} />
      </div>
      {rich && <button type="button" className="photo-replay" data-pad-tool="photo-clue-replay" aria-label={L(directions.replay)} title={L(directions.replay)}
        onClick={() => game?.modeAction("photowalk", "replay-clue")}><Icon name="speaker" size={18} /></button>}
    </aside>}
    {frame && <GameExit className="photo-finder-exit" corner iconOnly data-pad-tool="photo-exit" label={HL === "en" ? "Exit" : words.quit}
      aria-keyshortcuts="Escape" onClick={() => game?.modeStart?.("photowalk", "pause-finder")} />}
  </>;
}

export function PhotoBookContact({ close }: { close(): void }) {
  const { status, found } = useWalk();
  const light = useStore((s) => s.settings.play === "light");
  if (light || (status !== "paused" && status !== "found" && status !== "done")) return null;
  return <button type="button" className="contact photo-contact" data-photo-launch="contact" data-pad-tool="photo-book" onClick={() => { close(); game?.modeStart?.("photowalk", "book"); }}>
    <span className="avatar"><Icon name="camera" size={21} /></span>
    <span className="txt"><b>{L(words.phone)}</b><span>{found.length}/{PHOTO_THINGS.length}</span></span>
  </button>;
}

export function QuestArrival({ toast }: { toast: Toast | null }) {
  if (toast?.kind !== "success" || toast.title !== L(directions.arrived)) return <TownToast toast={toast} />;
  const arrival = { ...toast, icon: "sparkles" as const };
  return <div className="quest-arrival"><TownToast toast={arrival} /></div>;
}
