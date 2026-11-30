import { useLayoutEffect, useRef, useState } from "react";
import { coverScale, coverSettled, glideProgress, nearestCover, shelfIndex, wheelStep } from "./carouselMath";

const SETTLE_DELAY = 140;
const DRAG_DISTANCE = 5;

type ShelfScroll = { goTo: (index: number) => void; stepBy: (delta: number) => void };

export function useShelfScroll(count: number, initialIndex: number, reduced: boolean) {
  const track = useRef<HTMLDivElement>(null);
  const slots = useRef<HTMLDivElement>(null);
  const commands = useRef<ShelfScroll>(null);
  const lastIndex = useRef(initialIndex);
  const [index, setIndex] = useState(initialIndex);
  const [windowIndex, setWindowIndex] = useState(initialIndex);
  const [settled, setSettled] = useState(false);

  useLayoutEffect(() => {
    const strip = track.current!, items = slots.current!.children;
    let stride = 1, seat = lastIndex.current, near = seat, ready = false;
    let frame = 0, timer: ReturnType<typeof setTimeout> | undefined;
    let glide: { index: number; from: number; start: number } | undefined;
    let drag: { id: number; down: number; from: number; moving: boolean } | undefined;
    let swallowClick = false;
    const closest = () => nearestCover(strip.scrollLeft, stride, count);

    const leaveSeat = () => {
      if (!ready) return;
      ready = false;
      setSettled(false);
    };
    const settle = () => {
      if (glide || drag?.moving) return;
      const next = closest();
      if (!coverSettled(strip.scrollLeft, stride, next)) return;
      clearTimeout(timer);
      if (ready && seat === next) return;
      seat = lastIndex.current = next;
      ready = true;
      setIndex(next);
      setSettled(true);
    };
    const afterScroll = () => {
      clearTimeout(timer);
      timer = setTimeout(settle, SETTLE_DELAY);
    };
    const paint = () => {
      const position = strip.scrollLeft / stride;
      const next = nearestCover(strip.scrollLeft, stride, count);
      if (next !== near) {
        near = next;
        setWindowIndex(next);
      }
      if (reduced) return;
      for (let i = Math.max(0, near - 3); i < Math.min(count, near + 4); i++) {
        (items[i] as HTMLElement).style.setProperty("--cover-scale", String(coverScale(position - i)));
      }
    };
    const cancelGlide = () => {
      glide = undefined;
      strip.style.scrollSnapType = "";
    };
    const runFrame = (now: number) => {
      frame = 0;
      if (glide) {
        const { from, index: target, start } = glide;
        const fraction = glideProgress(now - start);
        strip.scrollLeft = from + (stride * target - from) * fraction;
        if (fraction === 1) {
          cancelGlide();
          settle();
          afterScroll();
        } else requestFrame();
      }
      paint();
    };
    function requestFrame() {
      if (!frame) frame = requestAnimationFrame(runFrame);
    }
    const onScroll = () => {
      if (glide) return;
      if (!coverSettled(strip.scrollLeft, stride, seat)) leaveSeat();
      requestFrame();
      if (!drag?.moving) afterScroll();
    };
    const goTo = (requested: number) => {
      const target = shelfIndex(requested, count);
      if (glide?.index === target) return;
      const from = strip.scrollLeft;
      if (reduced || Math.abs(from - stride * target) <= 0.5) {
        cancelGlide();
        strip.scrollLeft = stride * target;
        paint();
        settle();
        return;
      }
      leaveSeat();
      glide = { index: target, from, start: performance.now() };
      strip.style.scrollSnapType = "none";
      requestFrame();
    };
    const stepBy = (delta: number) => goTo((glide?.index ?? closest()) + delta);
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || drag?.moving) return;
      const mode = event.deltaMode;
      const delta = wheelStep(event.deltaX, event.deltaY, mode, (event as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY);
      if (!delta) {
        if (glide) cancelGlide();
        return;
      }
      const current = glide?.index ?? closest();
      const target = shelfIndex(current + delta, count);
      if (!event.cancelable || target === current) return;
      event.preventDefault();
      goTo(target);
    };
    const onPointerDown = (event: PointerEvent) => {
      swallowClick = false;
      if (glide) cancelGlide();
      if (event.pointerType !== "mouse" || event.button !== 0 || count < 2) return;
      // Keep the native scrollbar draggable.
      if (event.clientY >= strip.getBoundingClientRect().top + strip.clientHeight) return;
      drag = { id: event.pointerId, down: event.clientX, from: strip.scrollLeft, moving: false };
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!drag || drag.id !== event.pointerId) return;
      const dx = event.clientX - drag.down;
      if (!drag.moving) {
        if (Math.abs(dx) < DRAG_DISTANCE) return;
        drag.moving = swallowClick = true;
        strip.setPointerCapture(event.pointerId);
        strip.style.scrollSnapType = "none";
        strip.dataset.dragging = "";
        leaveSeat();
      }
      strip.scrollLeft = drag.from - dx;
    };
    const endDrag = (event: PointerEvent) => {
      if (!drag || drag.id !== event.pointerId) return;
      const { moving } = drag;
      drag = undefined;
      if (moving) {
        delete strip.dataset.dragging;
        goTo(closest());
      }
    };
    const onClick = (event: MouseEvent) => {
      if (!swallowClick || !event.detail) return;
      swallowClick = false;
      event.preventDefault();
      event.stopPropagation();
    };
    const resize = () => {
      if (!strip.clientWidth) return;
      cancelGlide();
      if (count > 1) stride = items[1].getBoundingClientRect().left - items[0].getBoundingClientRect().left;
      strip.scrollLeft = seat * stride;
      paint();
      settle();
    };

    commands.current = { goTo, stepBy };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(strip);
    strip.addEventListener("scroll", onScroll, { passive: true });
    strip.addEventListener("scrollend", settle);
    strip.addEventListener("wheel", onWheel, { passive: false });
    strip.addEventListener("pointerdown", onPointerDown);
    strip.addEventListener("click", onClick, true);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      cancelGlide();
      delete strip.dataset.dragging;
      commands.current = null;
      strip.removeEventListener("scroll", onScroll);
      strip.removeEventListener("scrollend", settle);
      strip.removeEventListener("wheel", onWheel);
      strip.removeEventListener("pointerdown", onPointerDown);
      strip.removeEventListener("click", onClick, true);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", endDrag);
      window.removeEventListener("pointercancel", endDrag);
    };
  }, [count, reduced]);

  return { track, slots, commands, index, windowIndex, settled };
}
