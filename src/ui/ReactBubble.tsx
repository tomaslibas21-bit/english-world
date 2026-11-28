import { useLayoutEffect, useMemo, useRef } from "react";
import { game } from "../game/gameRef";
import type { ReactionLine } from "../game/life/reacts";
import { STREET_WORDS } from "../game/street/words";
import { PhraseSave } from "./kit/PhraseSave";
import "./reactBubble.css";
import { PassingLine } from "../game/life/passingLine";
import { PassingLineClose, PassingLinePin, PassingLineTap, usePassingLine } from "./PassingLineTap";
import { placeMeasuredBubble } from "./bubbleSize";

const INSET = 12;
const TAIL_HEIGHT = 7;
const TOP_HUD = ".objective-card, .minimap, .toolbar .ride-menu, .toolbar.menu-open .toolbar-drawer, .text-arrival";
const TOUCH_CONTROLS = ".joy, .jump-btn, .act-btn, .drive-horn, .prompt.touch";

function visibleRects(hud: Element | null, selector: string) {
  return hud ? Array.from(hud.querySelectorAll(selector), (el) => el.getBoundingClientRect()).filter((rect) => rect.width && rect.height) : [];
}

function bubblePlacement(anchor: { x: number; y: number }, w: number, h: number, width: number, bottom: number, hud: DOMRect[]) {
  const clampX = (left: number) => Math.max(INSET, Math.min(width - w - INSET, left));
  const preferred = clampX(anchor.x - w / 2);
  // Try the speaker's column first. If it is full, try beside the cards and controls.
  const lanes = [preferred, ...hud.flatMap((rect) => [clampX(rect.left - w - INSET), clampX(rect.right + INSET)])];
  lanes.sort((a, b) => Math.abs(a - preferred) - Math.abs(b - preferred));
  const over = anchor.y - h - TAIL_HEIGHT - 1;
  const under = anchor.y + TAIL_HEIGHT + 1;
  const maxY = bottom - h - INSET - TAIL_HEIGHT;
  let fallback: { x: number; y: number; below: boolean } | undefined;
  for (const x of lanes) {
    let hudBottom = 0;
    for (const rect of hud) if (x < rect.right && x + w > rect.left) hudBottom = Math.max(hudBottom, rect.bottom);
    // The pinned rail is taller. Use the available HUD gap before moving sideways,
    // while keeping the bubble outside the HUD and the viewport/control inset intact.
    if (Math.max(INSET, hudBottom) > maxY) continue;
    const top = Math.min(Math.max(INSET, hudBottom + INSET), maxY);
    if (over >= top) return { x, y: Math.min(over, maxY), below: false };
    const y = Math.max(top + TAIL_HEIGHT, under);
    if (y <= maxY + TAIL_HEIGHT) return { x, y, below: true };
    fallback ??= { x, y: top + TAIL_HEIGHT, below: true };
  }
  return fallback;
}

export function ReactBubble({ line }: { line: ReactionLine }) {
  const passing = useMemo(() => line.passing ?? new PassingLine(line.text, line.lt, performance.now() / 1000), [line]);
  const translation = usePassingLine(passing).translated;
  const sentence = useMemo(() => ({ en: line.text, nat: line.lt, say: line.text, units: [] }), [line]);
  const detail = translation ? line.lt : line.id === 1 ? STREET_WORDS.translation : null;
  const bubble = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = bubble.current!;
    const hud = el.closest(".hud");
    const position = () => {
      const p = game?.reactPosition?.(line.id);
      if (p && p.opacity > 0) {
        const { clientWidth: width, clientHeight: height } = document.documentElement;
        let bottom = height;
        if (hud?.classList.contains("has-touch")) {
          for (const rect of visibleRects(hud, TOUCH_CONTROLS)) bottom = Math.min(bottom, rect.top);
        }
        const blockers = visibleRects(hud, TOP_HUD);
        placeMeasuredBubble(el, ({ width: w, height: h }) => {
          const placement = bubblePlacement(p, w, h, width, bottom, blockers);
          if (placement) {
            const { x, y, below } = placement;
            el.style.transform = `translate(${x}px, ${y}px)`;
            el.style.setProperty("--tail", `${Math.max(INSET, Math.min(w - INSET, p.x - x))}px`);
            el.toggleAttribute("data-below", below);
            el.style.opacity = String(p.opacity);
            el.style.visibility = "visible";
          } else el.style.visibility = "hidden";
        });
      } else el.style.visibility = "hidden";
    };
    const observer = new ResizeObserver(position);
    observer.observe(el, { box: "border-box" });
    let frame: number;
    const update = () => {
      position();
      frame = requestAnimationFrame(update);
    };
    update();
    return () => { cancelAnimationFrame(frame); observer.disconnect(); };
  }, [line.id, translation]);
  return <div className="reaction-bubble" ref={bubble} role="status" aria-live="polite" data-reaction={line.kind} data-passing-line>
    <div className="reaction-copy" data-passing-copy>
      <span lang="en"><PassingLinePin line={passing} />{line.text}</span>
      {detail && <small lang="lt">{detail}</small>}
    </div>
    <PassingLineTap line={passing} className="reaction-translation"
      onTap={(action) => { if (action === "dismiss") game?.dismissReaction?.(line.id); }} />
    <PhraseSave sentence={sentence} situationId="street" sourceLabel={STREET_WORDS.overheard} iconOnly />
    <PassingLineClose line={passing} onDismiss={() => game?.dismissReaction?.(line.id)} />
  </div>;
}
