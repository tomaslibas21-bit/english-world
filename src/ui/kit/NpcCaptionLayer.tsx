import { PHOTO_WALK_SITUATION } from "../../content/photo-walk-lines";
import { useLayoutEffect, useRef } from "react";
import { retireNpcCaption, useNpcCaption, type CaptionLine } from "../../game/kit/npcCaption";
import { useTaxi } from "../../game/taxi/store";
import { useStore } from "../../state/store";
import { NpcCaption } from "./NpcCaption";
import { createBubblePlacement } from "../street/bubblePlacement";

const STREET_CAPTION_SUCCESSORS = ".street-bubble[data-chatter], .coach, .toast.tip";

const BLOCKERS = [
  ".cave-card", ".stone-phrase-card",
  ".joy", ".jump-btn", ".act-btn", ".drive-horn", ".brake-btn", ".prompt", ".game-exit", ".toolbar",
  ".toolbar-drawer", ".objective-card", ".minimap", ".photo-controls", ".street-card",
  ".directions-card", ".phone-ring", ".taxi-action", ".taxi-route", ".taxi-choices", ".mode-score-card",
  ".surf-top", ".surf-say", ".surf-choices", ".road-header", ".road-gate-card", ".road-karaoke",
  ".gym-header-bar", ".gym-bottom", ".bl-header", ".bl-panel",
  ".cenote-tour-card", ".pool-call", ".pool-top", ".pool-help-stack", ".loteria-caption-scroll", ".loteria-board",
  ".barista-cue", ".barista-bottom", ".photo-sheet button", ".photo-clue", ".cinema-steer", ".toast",
  ".gate-ink", ".road-gap", ".road-icon", ".photo-finder-hint", ".photo-talk-shortcut",
  ".road-choices", ".road-lift", ".word-ride-touch", ".ride-brake", ".taxi-cue-tool",
  ".arcade-bar", ".arcade-panel", ".pool-stick", ".karaoke-controls", ".karaoke-stage-head", ".karaoke-dock",
  ".photo-reading-tools", ".photo-where", ".mode-hud button", ".surf-top button",
].join(", ");

export function NpcCaptionLayer() {
  const active = useNpcCaption((s) => s.caption);
  const blocked = useStore((s) => s.screen !== "play" || s.hud.panel || s.conv.active || s.hud.flight);
  const mode = useStore((s) => s.hud.modeScreen?.id);
  const taxiResult = useTaxi((s) => !!s.result);
  if (!active || blocked || (mode === "taxi" && !taxiResult) || (mode && active.mode !== mode)) return null;
  return <PositionedCaption key={active.id} id={active.id} line={active.line} />;
}

function PositionedCaption({ id, line }: { id: number; line: CaptionLine }) {
  const layer = useRef<HTMLDivElement>(null);
  const streetMoment = line.streetMoment;
  useLayoutEffect(() => {
    const element = layer.current!;
    const position = () => {
      const inline = document.querySelector(`[data-inline-caption="${id}"]`);
      element.hidden = !!inline?.getClientRects().length;
      if (element.hidden) return;
      if (streetMoment && document.querySelector(STREET_CAPTION_SUCCESSORS)) {
        retireNpcCaption(id);
        return;
      }
      const { clientWidth: width, clientHeight: height } = document.documentElement;
      const bounds = Array.from(document.querySelectorAll(BLOCKERS)).flatMap((el) => {
        if (element.contains(el) || !(el.checkVisibility?.({ visibilityProperty: true }) ?? getComputedStyle(el).visibility !== "hidden")) return [];
        const rect = el.getBoundingClientRect();
        return rect.width && rect.height && rect.bottom > 0 && rect.top < height ? [rect] : [];
      });
      const { place, blockers } = createBubblePlacement(bounds.length);
      bounds.forEach(({ left, top, right, bottom }, index) => Object.assign(blockers[index], { left, top, right, bottom }));
      const placement = place(width / 2, 4, element.offsetWidth, element.offsetHeight, width, height, bounds.length);
      // Keep measuring a crowded caption so it can return as soon as the controls move.
      element.style.visibility = placement ? "" : "hidden";
      if (!placement) return;
      const transform = `translate(${placement.x}px, ${placement.y}px)`;
      if (element.style.transform !== transform) element.style.transform = transform;
    };
    position();
    const resize = new ResizeObserver(position);
    resize.observe(element);
    window.addEventListener("resize", position);
    // Controls mount and move as modes advance independently of the spoken line.
    const layout = setInterval(position, 180);
    return () => { resize.disconnect(); window.removeEventListener("resize", position); clearInterval(layout); };
  }, [id, streetMoment]);
  return <div className="npc-caption-layer" data-street-moment-caption={streetMoment || undefined} ref={layer}><NpcCaption line={line} photoClue={line.situationId === PHOTO_WALK_SITUATION && line.key.startsWith("pw_w_")} /></div>;
}
