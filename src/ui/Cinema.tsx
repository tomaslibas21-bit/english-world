import { useEffect, useRef } from "react";
import { game } from "../game/gameRef";
import { CINEMA_TITLE } from "../game/cinema/program";
import { useCinema } from "../game/cinema/state";
import { useStore } from "../state/store";
import { activityExitLabel, GameExit } from "./kit/GameExit";
import { CaptionText } from "./kit/NpcCaption";
import { HL, L, TL } from "./i18n";
import { Icon } from "./icons";
import "./cinema.css";

function Cards({ time }: { time: number }) {
  const phase = (start: number, end: number) => Math.min(1, Math.max(0, (time-start)/(end-start)));
  if (time < 1 || time >= 80) {
    const lights = time < 1 ? 1-phase(.25,1) : phase(80,80.8);
    return <div className="cinema-house" aria-hidden="true" style={{ opacity:.28+.72*lights, transform:"scale("+(1+.52*(1-lights))+")" }}>
      <div /><i/><i/><i/>
    </div>;
  }
  if (time >= 79.5) return <div className="cinema-iris" style={{ width: (1-phase(79.5,80)) * 160+"%" }} />;
  const fin = time >= 73;
  const fall = phase(74.85,75.5);
  const exit = phase(4.81,5.47);
  return <header className="cinema-card" data-fin={fin}>
    <div className="cinema-stub" style={{transform:"translateX("+(phase(1,1.21)-1)*160+"%) rotate(-5deg)"}} />
    <div className="cinema-ticket" style={{transform:"translateX("+(1-phase(1.13,1.46))*145+"%) rotate(-2deg)"}}>
      <svg viewBox="0 0 160 160" aria-hidden="true">
        <circle cx="80" cy="80" r="77" fill="#ffbe30" />
        <path d="M5 95Q37 70 86 100T155 95A77 77 0 0 1 5 95" fill="#029f9d"/>
        <path d="M14 109Q40 93 76 112T146 108M24 128Q45 115 79 131T132 130" fill="none" stroke="#fff3cd" strokeWidth="5"/>
        {!fin && <g transform={`translate(${exit*610} ${-exit*192}) rotate(${-exit*26} 80 80)`}>
          <path d="M43 112L66 74Q90 42 110 59Q101 88 71 87L37 125L51 103Z" fill="#085465"/>
          <path d="M75 77Q35 65 29 22Q74 37 75 77" fill="#008776"/>
          <path d="M74 75Q45 51 60 8Q88 37 74 75" fill="#50dcc0"/>
          <circle cx="95" cy="54" r="19" fill="#007c74"/><path d="M111 51L152 42L111 58" fill="#152839"/>
          <path d="M107 67Q91 86 77 81L90 67Z" fill="#ff6040"/>
          <circle cx="100" cy="49" r="5" fill="#fff"/><circle cx="101" cy="49" r="3" fill="#162f43"/>
        </g>}
      </svg>
      {fin && <svg className="cinema-glints" viewBox="0 0 160 160" aria-hidden="true">
        <path fill="#f3a322" d="M56 37L67 84L105 95L67 106L56 153L45 106L7 95L45 84Z"/>
        <path fill="#029f9d" d="M112 8L119 36L143 43L119 50L112 78L105 50L81 43L105 36Z"/>
      </svg>}
      {fin ? <span className="cinema-fin" aria-label="Fin"><span aria-hidden="true">F<i>ı<b style={{
        transform:"translateY("+fall*fall*4+"em) scale("+(1+phase(74.32,74.9)*.95)+")",
      }} /></i>n</span></span> : <div><p>Puerto Colibrí presenta</p><h1>{CINEMA_TITLE.es}</h1>
        <small lang={HL}>{L(CINEMA_TITLE.lt)}</small></div>}
    </div>
  </header>;
}

export function Cinema() {
  const { paused, rect, caption, cardTime } = useCinema();
  const { lt, ipa, ltNatural } = useStore(s => s.settings);
  const pause = useRef<HTMLButtonElement>(null);
  const ready = !!rect;
  useEffect(() => { if (ready) pause.current?.focus({ preventScroll: true }); }, [ready]);
  return <section className="cinema-view" role="dialog" aria-modal="true" aria-label={CINEMA_TITLE.es} lang={TL}
    data-pad-scope="info" onKeyDown={e => {
      if (e.repeat && (e.key === "Enter" || e.key === " ")) e.preventDefault();
      if (e.key !== "Tab") return;
      const buttons = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("button")];
      e.preventDefault();
      buttons.find(button => button !== document.activeElement)?.focus();
    }}>
    {rect && <>
      {rect.aspect < 1.5 && <div className="cinema-room" aria-hidden="true">
        <div className="cinema-valance" style={{ height: rect.top }}/>
        <div className="cinema-lip" style={{ top: rect.top + rect.height }}/>
        <div className="cinema-seats" style={{ maxHeight: Math.max(0, rect.bottom - 200) }}><i/><i/><i/></div>
      </div>}
      <div className="cinema-picture" style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }}>
        {cardTime !== null && <Cards time={cardTime}/>}
      </div>
      <div className="cinema-rail" style={{ top: rect.top + rect.height }} data-portrait={rect.aspect < 1.5}>
        <div className="cinema-words" role="status" aria-atomic="true">
          {caption && <CaptionText sentence={caption} translation={lt} ipa={ipa} natural={paused || ltNatural} separateTip />}
        </div>
        <button type="button" ref={pause} className="cinema-pause" lang={HL} data-pad-default onClick={() => game?.modeAction("cinema", "pause")}>
          <Icon name={paused ? "play" : "pause"} size={16} />{paused ? L("karaoke:Tęsti") : L("Pristabdyti")}
        </button>
        <GameExit label={activityExitLabel} lang={HL} onClick={() => game?.modeExit()} />
      </div>
    </>}
  </section>;
}
