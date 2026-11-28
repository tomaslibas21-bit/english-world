import { useLayoutEffect, useMemo, useRef } from "react";
import { game } from "../game/gameRef";
import type { ActiveReactionLine } from "../game/life/townReactions";
import { STREET_WORDS } from "../game/street/words";
import { HL, TL } from "./i18n";
import { resolvePhrase } from "./kit/phraseLine";
import { PhraseSave } from "./kit/PhraseSave";
import "./reactBubble.css";
import { PassingLineClose, PassingLinePin, PassingLineTap, usePassingLine } from "./PassingLineTap";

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
    let hudBottom = 0;
    for (const rect of hud) if (x < rect.right && x + w > rect.left) hudBottom = Math.max(hudBottom, rect.bottom);
    const lowerEdge = prompt && x < prompt.right && x + w > prompt.left ? Math.min(bottom, prompt.top) : bottom;
    const maxY = lowerEdge - h - INSET - TAIL_HEIGHT;
    // The pinned action rail is taller. Use a smaller HUD gap when the box still fits in this column,
    // before moving it sideways; the viewport/control inset and HUD exclusion remain intact.
    if (Math.max(INSET, hudBottom) > maxY) continue;
    const top = Math.min(Math.max(INSET, hudBottom + INSET), maxY);
    if (over >= top) return { x, y: Math.min(over, maxY), below: false };
    const y = Math.max(top + TAIL_HEIGHT, under);
    if (y <= maxY + TAIL_HEIGHT) return { x, y, below: true };
    fallback ??= { x, y: top + TAIL_HEIGHT, below: true };
  }
  return fallback;
}

export function watchReactionBubble(el: HTMLDivElement, getPosition: () => { x: number; y: number; opacity: number } | null | undefined) {
  const hud = el.closest(".hud");
  let frame: number;
  const position = () => {
    const p = getPosition();
    if (p && p.opacity > 0) {
      const { clientWidth: width, clientHeight: height } = document.documentElement;
      let bottom = height;
      const touch = hud?.classList.contains("has-touch");
      if (touch) {
        for (const rect of visibleRects(hud, TOUCH_CONTROLS)) bottom = Math.min(bottom, rect.top);
      }
      const prompt = touch ? undefined : hud?.querySelector(".prompt")?.getBoundingClientRect();
      const { width: w, height: h } = el.getBoundingClientRect();
      const placement = bubblePlacement(p, w, h, width, bottom, visibleRects(hud, TOP_HUD), prompt);
      if (placement) {
        const { x, y, below } = placement;
        el.style.transform = `translate(${x}px, ${y}px)`;
        el.style.setProperty("--tail", `${Math.max(INSET, Math.min(w - INSET, p.x - x))}px`);
        el.toggleAttribute("data-below", below);
        // Reactions stay readable after a speaker leaves the view. A clamped tail would point at
        // an unrelated spot on-screen, so restore it only when the speaker's anchor returns.
        el.toggleAttribute("data-tail-hidden", p.x < 0 || p.x >= width || p.y < 0 || p.y >= height);
        el.style.opacity = String(p.opacity);
        el.style.visibility = "visible";
      } else el.style.visibility = "hidden";
    } else el.style.visibility = "hidden";
  };
  const update = () => {
    position();
    frame = requestAnimationFrame(update);
  };
  // Font/content changes may finish after RAF. Resize delivery re-measures the final border box before
  // paint, without creating a second frame loop (also works with the browser test's virtual RAF).
  const resized = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(position);
  resized?.observe(el, { box: "border-box" });
  update();
  return () => {
    cancelAnimationFrame(frame);
    resized?.disconnect();
  };
}

export function ReactBubble({ line }: { line: ActiveReactionLine }) {
  const translation = usePassingLine(line.passing).translated;
  const sentence = useMemo(() => resolvePhrase({ targetText: line.text, helperText: line.lt }), [line]);
  const bubble = useRef<HTMLDivElement>(null);
  // Place after the translation, pin and close rail have committed, even before the next game frame.
  useLayoutEffect(() => watchReactionBubble(bubble.current!, () => game?.reactPosition?.(line.id)), [line.id, translation]);
  return <div className="reaction-bubble" ref={bubble} role="status" aria-live="polite" data-reaction={line.kind} data-passing-line>
    <div className="reaction-copy" data-passing-copy>
      <span lang={TL} className="passing-line-first-row"><PassingLinePin line={line.passing} />{line.text}</span>
      {(translation || line.id === 1) && <small lang={HL}>{translation ? line.lt : STREET_WORDS.translation}</small>}
    </div>
    <PassingLineTap line={line.passing} className="reaction-translation"
      onTap={(action) => { if (action === "dismiss") game?.dismissReaction?.(line.id); }} />
    {sentence && <PhraseSave sentence={sentence} situationId="street" sourceLabel={STREET_WORDS.overheard} />}
    <PassingLineClose line={line.passing} onDismiss={() => game?.dismissReaction?.(line.id)} />
  </div>;
}
