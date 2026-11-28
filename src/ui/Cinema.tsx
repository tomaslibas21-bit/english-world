import { GameExit } from "./kit/GameExit";
import { useEffect, useRef } from "react";
import { game } from "../game/gameRef";
import { CINEMA_TITLE } from "../game/cinema/program";
import { useCinema } from "../game/cinema/state";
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
  const targetId = target?.id;
  const ready = !!rect;
  useEffect(() => { if (ready) pause.current?.focus({ preventScroll: true }); }, [ready]);
  useEffect(() => {
    if (targetId && !paused && !isPhoneDevice()) sandwich.current?.focus({ preventScroll: true });
  }, [targetId, paused]);

  const release = () => {
    if (!targetId) return;
    play.current?.focus({ preventScroll: true });
    game?.modeAction("cinema", "sandwich", targetId);
  };

  return <section className="cinema-view" role="dialog" aria-modal="true" aria-label={CINEMA_TITLE.es} lang={TL}
    data-pad-scope="info" onKeyDown={e => {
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
      <div className="cinema-picture" style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }}>
        {title && <header className="cinema-card">
          <h1>{CINEMA_TITLE.es}</h1><small lang={HL}>{L(CINEMA_TITLE.lt)}</small>
        </header>}
        <div className="cinema-fade" style={{ opacity: fade }} aria-hidden="true" />
      </div>
      <div className="cinema-controls" lang={HL} style={{ top: rect.top + rect.height + 10 }}>
        <button type="button" ref={pause} data-pad-default onClick={() => game?.modeAction("cinema", "pause")}>
          <Icon name={paused ? "play" : "pause"} size={16} />{paused ? L("karaoke:Tęsti") : L("Pristabdyti")}
        </button>
        <button type="button" ref={play} aria-pressed={playAlong} onClick={() => game?.modeAction("cinema", "play-along")}>
          <span className="cinema-indicator" aria-hidden="true" />{L("Žaisti kartu")}
        </button>
      </div>
      {target && <button type="button" className="cinema-sandwich" ref={sandwich} lang={HL} disabled={paused}
        aria-label={L(targetNames[target.id])} data-handoff={target.id}
        style={{ left: rect.left + target.x, top: rect.top + target.y }} onClick={release}
        onKeyDown={e => {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          if (!e.repeat) release();
        }} />}
    </>}
    <GameExit corner label={L("cinema:Baigti")} lang={HL} onClick={() => game?.modeExit()} />
  </section>;
}
