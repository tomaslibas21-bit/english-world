import { GameExit } from "./kit/GameExit";
import { useEffect, useRef } from "react";
import { game } from "../game/gameRef";
import { CINEMA_TITLE } from "../game/cinema/program";
import { useCinema } from "../game/cinema/state";
import { HL, L, TL } from "./i18n";
import "./cinema.css";

export function Cinema() {
  const { title, paused } = useCinema();
  const pause = useRef<HTMLButtonElement>(null);
  const skip = useRef<HTMLButtonElement>(null);
  useEffect(() => { pause.current?.focus({ preventScroll: true }); }, []);
  return <section className="cinema-view" role="dialog" aria-modal="true" aria-label={CINEMA_TITLE.es} lang={TL}
    data-pad-scope="info" onKeyDown={e => {
      if (e.key === "Tab") {
        e.preventDefault();
        (document.activeElement === pause.current ? skip : pause).current?.focus();
      }
    }}>
    {title && <header className="cinema-card">
      <h1>{CINEMA_TITLE.es}</h1><small lang={HL}>{L(CINEMA_TITLE.lt)}</small>
    </header>}
    <GameExit corner ref={skip} lang={HL} label={L("Praleisti filmuką")} onClick={() => game?.modeExit()} />
    <div className="cinema-controls" lang={HL}>
      <button ref={pause} data-pad-default onClick={() => game?.modeAction("cinema", "pause")}>
        {paused ? L("karaoke:Tęsti") : L("Pristabdyti")}
      </button>
    </div>
  </section>;
}
