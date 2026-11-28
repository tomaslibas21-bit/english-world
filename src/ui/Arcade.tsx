import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { CABINETS, TOWN_GAMES, type Cabinet, type TownGame } from "../game/arcade/cabinets";
import { RETURN_TO_ARCADE, useArcade } from "../game/arcade/mode";
import { arcadeRecord, formatArcadeMetric, isArcadeBest, prerequisite, TOWN_DETAILS, type ArcadeRecordChange } from "../game/arcade/records";
import { paintCabinetArt } from "../game/arcade/art";
import { game } from "../game/gameRef";
import { isPhoneDevice, richFx } from "../game/quality";
import { useStore } from "../state/store";
import { HL, L, TL } from "./i18n";
import { Icon } from "./icons";
import { GameExit } from "./kit/GameExit";
import "./arcade.css";

const action = (name: string, value?: string) => game?.modeAction("arcade", name, value);
const exitLabel = HL === "lt" ? "Baigti" : HL === "es" ? "Salir" : L("Išeiti");

function keepTabInMenu(event: KeyboardEvent<HTMLElement>) {
  if (event.repeat && (event.key === "Enter" || event.key === " ")) event.preventDefault();
  if (event.key !== "Tab") return;
  const buttons = Array.from(event.currentTarget.querySelectorAll("button")).filter((b) => b.getClientRects().length);
  if (document.activeElement === (event.shiftKey ? buttons[0] : buttons.at(-1))) {
    event.preventDefault();
    (event.shiftKey ? buttons.at(-1) : buttons[0])?.focus();
  }
}

function CabinetPrint({ cabinet, sweep }: { cabinet: Cabinet; sweep: string | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    ctx.save(); ctx.scale(2, 2); paintCabinetArt(ctx, cabinet); ctx.restore();
  }, [cabinet]);
  return <span className="arcade-print" aria-hidden="true">
    <canvas ref={canvas} width={512} height={272} />
    {sweep && <i key={sweep} />}
  </span>;
}

function RecordValue({ change }: { change: ArcadeRecordChange }) {
  const [value, show] = useState(change.previous);
  useLayoutEffect(() => {
    const start = performance.now();
    let frame: number;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 250);
      show(Math.round(change.previous + (change.value - change.previous) * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [change]);
  return <span aria-hidden="true">{formatArcadeMetric(change.id, value)}</span>;
}

function Metric({ id, change, rich }: { id: Cabinet | TownGame; change?: ArcadeRecordChange | null; rich?: boolean }) {
  const progress = useStore((s) => s.progress);
  const { label, value } = arcadeRecord(id, progress);
  const best = isArcadeBest(id);
  const interpolating = change?.best && rich;
  const text = formatArcadeMetric(id, value);
  return <dl className="arcade-metric" data-best={best && typeof value === "number" && value > 0 || undefined}
    data-empty={value === 0 || undefined}>
    <dt><Icon name={best ? "medal" : "ticket"} size={18} />{label}</dt>
    <dd data-change={change ? change.best ? "best" : "count" : undefined}
      onAnimationEnd={(event) => {
        if (event.animationName === "arcade-record" && useArcade.getState().change === change) useArcade.setState({ change: null });
      }}>{interpolating ? <><span className="arcade-record-text">{text}</span><RecordValue change={change} /></> : text}</dd>
  </dl>;
}

function TownDetail({ id }: { id: TownGame }) {
  const progress = useStore((s) => s.progress);
  const firstStep = prerequisite(id, progress);
  return <div className="arcade-detail">
    <p className="arcade-place"><Icon name="pin" size={18} />{TOWN_DETAILS[id].place}</p>
    {firstStep && <p className="arcade-step">{firstStep}</p>}
    <Metric id={id} />
    <button type="button" className="arcade-visit" onClick={() => action("visit", id)}>
      {L("Nuvykti į žaidimo vietą")}<Icon name="arrowRight" size={17} />
    </button>
  </div>;
}

export default function Arcade() {
  const { cabinet, selected, page, selection, handoff, change } = useArcade();
  const panel = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    panel.current?.querySelector<HTMLButtonElement>("[data-pad-default]")?.focus({ preventScroll: true });
  }, [cabinet, selected, page]);
  const rich = richFx();
  const id = cabinet ?? (handoff ? "billiards" : null);
  if (!id || (handoff === "fitted" && !rich)) return null;
  const featured = CABINETS[id];
  const activeRow = page === "detail" ? selected : null;
  const focusRow = page === "featured" ? null : selected;
  return <div className="arcade" data-pad-scope="arcade" data-pad-phase={page} data-handoff={handoff ?? undefined}
    lang={HL} onAnimationEnd={(event) => {
      if (event.target === event.currentTarget && event.animationName === "arcade-dissolve" && useArcade.getState().handoff === "fitted")
        useArcade.setState({ handoff: null });
    }}>
    {handoff && <GameExit corner label={RETURN_TO_ARCADE} data-pad-default onClick={() => game?.modeExit()} />}
    <section ref={panel} className="arcade-panel" data-cabinet={id} data-page={page} role="dialog" aria-modal="true"
      aria-labelledby="arcade-title" inert={!!handoff} onKeyDown={keepTabInMenu}>
      <header className="arcade-bar game-exit-header">
        <div className="arcade-marquee">
          <CabinetPrint cabinet={id} sweep={rich ? handoff ? "launch" : selection ? String(selection) : null : null} />
          <div>
            <span className="arcade-overline"><b lang={TL}>Maquinitas</b> · {L("Žaidimų automatai")}</span>
            <h2 id="arcade-title"><span lang={TL}>{featured.title}</span><small>{featured.helper}</small></h2>
          </div>
        </div>
        <GameExit label={exitLabel} onClick={() => action("exit")} />
      </header>
      <div className="arcade-body">
        <div className="arcade-launch"><button type="button" className="arcade-play" data-pad-default={!focusRow || undefined}
          onClick={() => action("play")}><span aria-hidden="true">▶</span>{featured.action}</button></div>
        <div className="arcade-native" data-detail-open={!!activeRow || undefined}>
          <Metric id={id} change={change?.id === id ? change : null} rich={rich} />
          <p className="arcade-native-place">{id === "road" ? L("Prie šio vairo.") : L("Prie biliardo stalo su Don Memu.")}</p>
        </div>
        <div className="arcade-columns">
          <div className="arcade-directory">
            <h3 id="arcade-town-games">{L("Miesto žaidimai")}</h3>
            <div className="arcade-list" role="group" aria-labelledby="arcade-town-games">
              {TOWN_GAMES[id].map((row) => {
                const expanded = row === activeRow;
                const details = TOWN_DETAILS[row];
                return <div className="arcade-row" key={row} data-selected={expanded || undefined}>
                  <button type="button" data-game={row} aria-expanded={expanded} data-pad-default={row === focusRow || undefined}
                    onClick={() => {
                      const compact = panel.current?.getBoundingClientRect().width;
                      action(expanded && (isPhoneDevice() || (compact != null && compact <= 590)) ? "collapse" : "select", row);
                    }}>
                    <span><b lang={TL}>{row === "pool" && <Icon name="poolBall" size={18} />}{details.title}</b><small>{details.helper}</small></span>
                    <span className="arcade-chevron" aria-hidden="true">›</span>
                  </button>
                  {expanded && <div className="arcade-inline"><TownDetail id={row} /></div>}
                </div>;
              })}
            </div>
          </div>
          {activeRow && <section className="arcade-destination" aria-labelledby="arcade-destination-title">
            <h3 id="arcade-destination-title" lang={TL}>{activeRow === "pool" && <Icon name="poolBall" size={22} />}{TOWN_DETAILS[activeRow].title}</h3>
            <p className="arcade-subtitle">{TOWN_DETAILS[activeRow].helper}</p>
            <TownDetail id={activeRow} />
          </section>}
        </div>
      </div>
    </section>
  </div>;
}
