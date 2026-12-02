import { useEffect, useRef, useState, type ReactNode } from "react";
import { WORD_RIDE_TOUCH as words } from "../../content/word-ride";
import { useHurryHelp } from "../../game/kit/wordRideControls";
import { L } from "../i18n";
import { Icon } from "../icons";
import { WordRideSwipe, type WordRideAction } from "./wordRideSwipe";

const arrows = [
  { direction: "-1", icon: "arrowLeft", label: "Į kairę", keys: "ArrowLeft A" },
  { direction: "1", icon: "arrowRight", label: "Į dešinę", keys: "ArrowRight D" },
] as const;

export function WordRideTouch({ mode, act, touch, hurryAvailable = false, children }: {
  mode: "road" | "sea"; act: WordRideAction; touch: boolean; hurryAvailable?: boolean; children?: ReactNode;
}) {
  const button = useRef<number | null>(null);
  const accelerator = useRef<number | "keyboard" | null>(null);
  const [accelerating, setAccelerating] = useState(false);
  const releaseAccelerator = () => {
    if (accelerator.current === null) return;
    accelerator.current = null;
    setAccelerating(false);
    act("hold-hurry", "false");
  };

  const usedHurry = useHurryHelp((state) => state.used);
  const [showLabel, setShowLabel] = useState(true);
  useEffect(() => {
    if (!touch || !hurryAvailable || usedHurry || !showLabel) return;
    const timer = window.setTimeout(() => setShowLabel(false), 2600);
    return () => window.clearTimeout(timer);
  }, [touch, hurryAvailable, usedHurry, showLabel]);
  useEffect(() => {
    const release = () => {
      if (accelerator.current !== null) releaseAccelerator();
      if (button.current === null) return;
      button.current = null;
      act("hold-lane", "0");
    };
    const hidden = () => { if (document.hidden) release(); };
    window.addEventListener("blur", release);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("blur", release);
      document.removeEventListener("visibilitychange", hidden);
      release();
    };
  }, [act, touch]);

  useEffect(() => {
    // Leave the overlay's real buttons and cards alone. Swipes start on the playfield canvas.
    const canvas = document.querySelector<HTMLCanvasElement>(".stage > canvas");
    if (!canvas) return;
    const swipe = new WordRideSwipe(act);
    let pointer: number | undefined;
    const down = (event: PointerEvent) => {
      if (event.pointerType !== "touch" || event.button !== 0 || pointer !== undefined) return;
      pointer = event.pointerId;
      swipe.start(event.clientX, event.clientY);
      canvas.setPointerCapture(pointer);
      event.stopImmediatePropagation();
    };
    const move = (event: PointerEvent) => {
      if (event.pointerId !== pointer) return;
      swipe.move(event.clientX, event.clientY);
      event.stopImmediatePropagation();
    };
    const cancel = (event?: PointerEvent) => {
      if (event && event.pointerId !== pointer) return;
      pointer = undefined;
      swipe.cancel();
    };
    const up = (event: PointerEvent) => { move(event); cancel(event); };
    canvas.addEventListener("pointerdown", down, true);
    canvas.addEventListener("pointermove", move, true);
    canvas.addEventListener("pointerup", up, true);
    canvas.addEventListener("pointercancel", cancel, true);
    canvas.addEventListener("lostpointercapture", cancel, true);
    const blur = () => cancel();
    window.addEventListener("blur", blur);
    return () => {
      canvas.removeEventListener("pointerdown", down, true);
      canvas.removeEventListener("pointermove", move, true);
      canvas.removeEventListener("pointerup", up, true);
      canvas.removeEventListener("pointercancel", cancel, true);
      canvas.removeEventListener("lostpointercapture", cancel, true);
      window.removeEventListener("blur", blur);
    };
  }, [act]);

  if (!touch) return null;
  return <div className={`ride-lanes ${mode}-lanes`}>
    {(hurryAvailable || accelerating) && <button type="button" className="road-icon ride-forward" data-hurry={mode}
      aria-label={words.faster} title={words.faster} aria-keyshortcuts="ArrowUp W" aria-pressed={accelerating}
      onPointerDown={(event) => {
        if (event.button !== 0 || accelerator.current !== null) return;
        event.preventDefault();
        accelerator.current = event.pointerId;
        setAccelerating(true);
        event.currentTarget.setPointerCapture(event.pointerId);
        act("hold-hurry", "true");
      }}
      onPointerUp={(event) => { if (event.pointerId === accelerator.current) releaseAccelerator(); }}
      onPointerCancel={(event) => { if (event.pointerId === accelerator.current) releaseAccelerator(); }}
      onLostPointerCapture={(event) => { if (event.pointerId === accelerator.current) releaseAccelerator(); }}
      onKeyDown={(event) => {
        if (event.key !== " " && event.key !== "Enter") return;
        event.preventDefault();
        if (!event.repeat && accelerator.current === null) {
          accelerator.current = "keyboard";
          setAccelerating(true);
          act("hold-hurry", "true");
        }
      }}
      onKeyUp={(event) => {
        if (accelerator.current === "keyboard" && (event.key === " " || event.key === "Enter")) releaseAccelerator();
      }}
      onBlur={releaseAccelerator}><span aria-hidden>⇡</span>
      {showLabel && !usedHurry && <span className="ride-forward-label" aria-hidden>{words.faster}</span>}
    </button>}
    {children}
    {arrows.map(({ direction, icon, label, keys }) => <button key={direction} type="button" className="road-icon"
      data-road-lane={mode === "road" ? direction : undefined} data-sea-lane={mode === "sea" ? direction : undefined}
      aria-label={L(label)} aria-keyshortcuts={keys}
      onPointerDown={(event) => {
        if (event.button !== 0 || button.current === event.pointerId) return;
        button.current = event.pointerId;
        event.currentTarget.setPointerCapture(event.pointerId);
        act("hold-lane", direction);
      }}
      onLostPointerCapture={(event) => {
        if (button.current !== event.pointerId) return;
        button.current = null;
        act("hold-lane", "0");
      }}
      onClick={(event) => { if (event.detail === 0) act("step-lane", direction); }}>
      <Icon name={icon} size={25} />
    </button>)}
  </div>;
}
