import { useLayoutEffect, useMemo, useRef } from "react";
import { game } from "../game/gameRef";
import type { ReactionLine } from "../game/life/reacts";
import { STREET_WORDS } from "../game/street/words";
import { NpcCaption } from "./kit/NpcCaption";
import { plainCaptionSentence } from "../game/kit/npcCaption";
import "./reactBubble.css";
import { PassingLine } from "../game/life/passingLine";

import { placeMeasuredBubble } from "./bubbleSize";

const INSET = 12;
const TAIL_HEIGHT = 7;
const TOP_HUD = ".objective-card, .minimap, .toolbar .ride-menu, .toolbar.menu-open .toolbar-drawer, .text-arrival";
const TOUCH_CONTROLS = ".joy, .jump-btn, .act-btn, .drive-horn, .prompt.touch";

function visibleRects(hud: Element | null, selector: string) {
  return hud ? Array.from(hud.querySelectorAll(selector), (el) => el.getBoundingClientRect()).filter((rect) => rect.width && rect.height) : [];
}

function bubblePlacement(anchor: { x: number; y: number }, w: number, h: number, width: number, bottom: number, hud: DOMRect[], prompt?: DOMRect) {
  const clampX = (left: number) => Math.max(INSET, Math.min(width - w - INSET, left));
  const preferred = clampX(anchor.x - w / 2);
  // Try the speaker's column first. If it is full, try beside the cards and controls.
  const lanes = [preferred, ...hud.flatMap((rect) => [clampX(rect.left - w - INSET), clampX(rect.right + INSET)])];
  lanes.sort((a, b) => Math.abs(a - preferred) - Math.abs(b - preferred));
  const over = anchor.y - h - TAIL_HEIGHT - 1;
  const under = anchor.y + TAIL_HEIGHT + 1;
  let fallback: { x: number; y: number; below: boolean } | undefined;
  for (const x of lanes) {
    // The computer's prompt stands low in the middle. The bubble ends above it.
    const lowerEdge = prompt && x < prompt.right && x + w > prompt.left ? Math.min(bottom, prompt.top) : bottom;
    const maxY = lowerEdge - h - INSET - TAIL_HEIGHT;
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
  const sentence = useMemo(() => plainCaptionSentence(line.text, line.lt), [line]);
  const bubble = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = bubble.current!;
    const hud = el.closest(".hud");
    const position = () => {
      const p = game?.reactPosition?.(line.id);
      const { clientWidth: width, clientHeight: height } = document.documentElement;
      let bottom = height;
      const touch = hud?.classList.contains("has-touch");
      if (touch) {
        for (const rect of visibleRects(hud, TOUCH_CONTROLS)) bottom = Math.min(bottom, rect.top);
      }
      const prompt = touch ? undefined : hud?.querySelector(".prompt")?.getBoundingClientRect();
      const blockers = visibleRects(hud, TOP_HUD);
      placeMeasuredBubble(el, ({ width: w, height: h }) => {
        const anchored = !!p && p.opacity > 0;
        const placement = bubblePlacement(anchored ? p : { x: width / 2, y: INSET }, w, h, width, bottom, blockers, prompt);
        el.toggleAttribute("data-caption-unanchored", !anchored);
        if (placement) {
          const { x, y, below } = placement;
          el.style.transform = `translate(${x}px, ${y}px)`;
          el.style.setProperty("--tail", `${Math.max(INSET, Math.min(w - INSET, (p?.x ?? width / 2) - x))}px`);
          el.toggleAttribute("data-below", below);
          el.style.opacity = anchored ? String(p.opacity) : "1";
          el.style.visibility = "visible";
        } else el.style.visibility = "hidden";
      });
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
  }, [line.id]);
  const dismiss = () => game?.dismissReaction?.(line.id);
  return <NpcCaption className="reaction-bubble" bodyClass="reaction-copy reaction-translation" bubbleRef={bubble}
    reaction={line.kind} line={{ key: line.text, sentence, situationId: "street", sourceLabel: STREET_WORDS.overheard }}
    passing={{ line: passing, onTap: (action) => { if (action === "dismiss") dismiss(); }, onDismiss: dismiss }} />;
}
