import { GameExit } from "./kit/GameExit";
import { useEffect, useRef, type PointerEvent } from "react";
import { game } from "../game/gameRef";
import { CINEMA_TITLE } from "../game/cinema/program";
import { useCinema } from "../game/cinema/state";
import { InlineNpcCaption } from "./kit/InlineNpcCaption";
import { poolCallCaption } from "../game/pool/caption";
import { poolCalls } from "../game/pool/calls";
import { HL, L, TL } from "./i18n";
import { isPhoneDevice } from "../game/quality";
import { Icon } from "./icons";
import "./cinema.css";

const targetNames = {
  take: "Paimti sumuštinį",
  catch: "Pagauti sumuštinį",
  share: "Pasidalyti sumuštiniu",
};

export function Cinema() {
  const { title, paused, playAlong, target, rect, fade } = useCinema();
  const pause = useRef<HTMLButtonElement>(null);
  const play = useRef<HTMLButtonElement>(null);
  const sandwich = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ id: number; x: number; aim: number; moved: boolean } | null>(null);
  const targetId = target?.id;
  const receiving = target?.catch;
  const call = receiving && poolCalls[receiving.side < 0 ? "left" : "right"];
  const ready = !!rect;
  useEffect(() => { if (ready) pause.current?.focus({ preventScroll: true }); }, [ready]);
  useEffect(() => {
    if (targetId && !paused && !isPhoneDevice()) sandwich.current?.focus({ preventScroll: true });
  }, [targetId, paused]);

  const release = (shortcut = false) => {
    if (!targetId) return;
    game?.modeAction("cinema", shortcut ? "tap-sandwich" : "sandwich", targetId);
    if (useCinema.getState().target) return;
    play.current?.focus({ preventScroll: true });
  };
  const steer = (e: PointerEvent<HTMLDivElement>) => {
    const gesture = drag.current;
    if (paused || !receiving || gesture?.id !== e.pointerId) return;
    const dx = e.clientX - gesture.x;
    if (!gesture.moved) {
      if (Math.abs(dx) < 5) return;
      gesture.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    game?.modeAction("cinema", "aim", String(gesture.aim + dx / receiving.travel));
  };

  return <section className="cinema-view" role="dialog" aria-modal="true" aria-label={CINEMA_TITLE.es} lang={TL}
    data-pad-scope="info" onKeyDown={e => {
      if (receiving && !paused && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
        e.preventDefault();
        game?.modeAction("cinema", "aim", e.key === "ArrowLeft" ? "left" : "right");
        sandwich.current?.focus({ preventScroll: true });
        return;
      }
      if (e.repeat && (e.key === "Enter" || e.key === " ")) e.preventDefault();
      if (e.key !== "Tab") return;
      const buttons = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")];
      if (!buttons.length) return;
      const index = buttons.findIndex(button => button === document.activeElement);
      const next = index < 0 ? (e.shiftKey ? buttons.length - 1 : 0)
        : (index + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length;
      e.preventDefault();
      buttons[next].focus();
    }}>
    {rect && <>
      <div className="cinema-picture" data-steering={receiving && !paused ? "true" : undefined}
        style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }}
        onPointerDown={e => {
          if (!paused && receiving && e.isPrimary && e.button === 0) {
            drag.current = { id: e.pointerId, x: e.clientX, aim: receiving.aim, moved: false };
          }
        }} onPointerMove={steer} onPointerUp={e => {
          const gesture = drag.current;
          if (gesture?.id !== e.pointerId) return;
          // Capture sends the ensuing click to the picture. An ordinary sandwich tap still clicks the button.
          if (gesture.moved && !paused && receiving) {
            steer(e);
            release();
          }
          drag.current = null;
        }} onLostPointerCapture={e => {
          if (drag.current?.id === e.pointerId) drag.current = null;
        }} onPointerCancel={e => {
          if (drag.current?.id === e.pointerId) drag.current = null;
        }}>
        {title && <header className="cinema-card">
          <h1>{CINEMA_TITLE.es}</h1><small lang={HL}>{L(CINEMA_TITLE.lt)}</small>
        </header>}
        <div className="cinema-fade" style={{ opacity: fade }} aria-hidden="true" />
        {call && receiving && <>
          <div className="cinema-call" id="cinema-audience-call" role="status">
            <InlineNpcCaption line={poolCallCaption(receiving.side < 0 ? "left" : "right")} />
          </div>
          <div className="cinema-steer" aria-hidden="true">
            <span>←</span>
            <div className="cinema-track"><i style={{ left: `${50 + receiving.aim * 46}%` }} /></div>
            <span>→</span>{!isPhoneDevice() && <kbd>␣</kbd>}
          </div>
        </>}
        {target && <button type="button" className="cinema-sandwich" ref={sandwich} lang={HL} disabled={paused}
          aria-label={L(targetNames[target.id])} aria-describedby={receiving ? "cinema-audience-call" : undefined}
          data-handoff={target.id} data-aligned={receiving?.ready}
          style={{ left: target.x, top: target.y }} onClick={e => {
            if (e.detail === 0 || !drag.current?.moved) release(true);
            drag.current = null;
          }} onKeyDown={e => {
            if (e.key !== "Enter" && e.key !== " ") return;
            e.preventDefault();
            if (!e.repeat) release();
          }} />}
      </div>
      <div className="cinema-controls" lang={HL} style={{ top: rect.top + rect.height + 10 }}>
        <button type="button" ref={pause} data-pad-default onClick={() => game?.modeAction("cinema", "pause")}>
          <Icon name={paused ? "play" : "pause"} size={16} />{paused ? L("karaoke:Tęsti") : L("Pristabdyti")}
        </button>
        <button type="button" ref={play} aria-pressed={playAlong} onClick={() => game?.modeAction("cinema", "play-along")}>
          <span className="cinema-indicator" aria-hidden="true" />{L("Žaisti kartu")}
        </button>
      </div>
    </>}
    <GameExit corner label={L("cinema:Baigti")} lang={HL} onClick={() => game?.modeExit()} />
  </section>;
}
