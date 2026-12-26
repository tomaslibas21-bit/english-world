import { useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { CABINETS, TOWN_GAMES, type Cabinet, type TownGame } from "../game/arcade/cabinets";
import { useArcade } from "../game/arcade/mode";
import { arcadeRecord, formatArcadeMetric, isArcadeBest, prerequisite, TOWN_DETAILS, type ArcadeRecordChange } from "../game/arcade/records";
import { paintBilliardsPreview, paintCabinetArt, paintDestination } from "../game/arcade/art";
import { game } from "../game/gameRef";
import { richFx } from "../game/quality";
import { useStore } from "../state/store";
import { EDITION } from "../edition";
import { HL, L, TL } from "./i18n";
import { Icon } from "./icons";
import { GameExit } from "./kit/GameExit";
import "./arcade.css";

const action = (name: string, value?: string) => game?.modeAction("arcade", name, value);
const exitLabel = HL === "lt" ? "Baigti" : HL === "es" ? "Salir" : L("Išeiti");
const compactQuery = "(max-width: 614px), (max-height: 540px) and (pointer: coarse)";
const readCompact = () => window.matchMedia(compactQuery).matches;
function watchCompact(notify: () => void) {
  const media = window.matchMedia(compactQuery);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

function keepTabInMenu(event: KeyboardEvent<HTMLElement>) {
  if (event.repeat && (event.key === "Enter" || event.key === " ")) event.preventDefault();
  if (event.key !== "Tab") return;
  const buttons = Array.from(event.currentTarget.querySelectorAll("button")).filter((b) => b.getClientRects().length);
  if (document.activeElement === (event.shiftKey ? buttons[0] : buttons.at(-1))) {
    event.preventDefault();
    (event.shiftKey ? buttons.at(-1) : buttons[0])?.focus();
  }
}

function CabinetPrint({ cabinet, scale }: { cabinet: Cabinet; scale: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    ctx.save(); ctx.scale(scale, scale);
    if (cabinet === "billiards") paintBilliardsPreview(ctx);
    else paintCabinetArt(ctx, cabinet);
    ctx.restore();
  }, [cabinet, scale]);
  return <span className="arcade-print" aria-hidden="true">
    <canvas ref={canvas} width={256 * scale} height={136 * scale} />
  </span>;
}

function DestinationPrint({ id, scale }: { id: TownGame; scale: number }) {
  const scene = useRef<HTMLCanvasElement>(null);
  const prop = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const paint = (canvas: HTMLCanvasElement | null, layer: "scene" | "prop") => {
      const ctx = canvas?.getContext("2d");
      if (!ctx) return;
      ctx.clearRect(0, 0, 128 * scale, 84 * scale);
      ctx.save(); ctx.scale(scale, scale); paintDestination(ctx, id, layer); ctx.restore();
    };
    paint(scene.current, "scene");
    paint(prop.current, "prop");
  }, [id, scale]);
  return <span className="arcade-preview" data-preview={id} aria-hidden="true">
    <canvas ref={scene} width={128 * scale} height={84 * scale} />
    <canvas ref={prop} className="arcade-prop" width={128 * scale} height={84 * scale} />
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

function Metric({ id, change, rich, frozen }: { id: Cabinet | TownGame; change?: ArcadeRecordChange | null; rich?: boolean; frozen?: string | number | null }) {
  const progress = useStore((s) => s.progress);
  const record = arcadeRecord(id, progress);
  const { label } = record;
  const value = frozen ?? record.value;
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
  const { cabinet, selected, page, selection, handoff, launchValue, change } = useArcade();
  const compact = useSyncExternalStore(watchCompact, readCompact, () => false);
  const panel = useRef<HTMLElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const directory = useRef<HTMLDivElement>(null);
  const touchRow = useRef<{ row: TownGame; top: number } | null>(null);
  useLayoutEffect(() => {
    const scroller = body.current;
    const list = directory.current;
    if (handoff || !cabinet || !scroller || !list) return;
    const button = panel.current?.querySelector<HTMLButtonElement>("[data-pad-default]");
    const anchor = touchRow.current;
    touchRow.current = null;
    list.style.paddingBlock = "";
    if (page === "featured") scroller.scrollTop = 0;
    button?.focus({ preventScroll: true });
    if (button && page === "detail" && anchor?.row === selected) {
      const delta = () => button.getBoundingClientRect().top - anchor.top;
      scroller.scrollTop += delta();
      // At the scroll limits, give the directory enough room to keep the tapped header in place.
      const remaining = delta();
      if (remaining < -0.5) list.style.paddingBlockStart = `${-remaining}px`;
      if (remaining > 0.5) {
        list.style.paddingBlockEnd = `${remaining}px`;
        scroller.scrollTop += remaining;
      }
    } else if (page === "detail") {
      button?.scrollIntoView({ block: "nearest" });
    }
  }, [cabinet, selected, page, handoff, compact]);
  const rich = richFx();
  const id = cabinet ?? (handoff ? "billiards" : null);
  if (!id) return null;
  const featured = CABINETS[id];
  const activeRow = page === "detail" ? selected : null;
  const focusRow = page === "featured" ? null : selected;
  return <div className="arcade" data-pad-scope={handoff ? undefined : "arcade"} data-pad-phase={page} data-rich={rich || undefined} data-handoff={handoff ?? undefined}
    lang={HL} onAnimationEnd={(event) => {
      if (event.target === event.currentTarget && event.animationName === "arcade-dissolve" && useArcade.getState().handoff === "fitted")
        useArcade.setState({ handoff: null });
    }}>
    <section ref={panel} className="arcade-panel" data-cabinet={id} data-page={page} role="dialog" aria-modal="true"
      aria-labelledby="arcade-title" inert={!!handoff} onKeyDown={keepTabInMenu}>
      <header className="arcade-bar game-exit-header">
        <div className="arcade-marquee">
          {compact && <CabinetPrint cabinet={id} scale={1} />}
          <div>
            <span className="arcade-overline"><b lang={TL}>{EDITION.id === "en" ? "Arcade" : "Maquinitas"}</b> · {L("Žaidimų automatai")}</span>
            <h2 id="arcade-title"><span lang={TL}>{featured.title}</span><small>{featured.helper}</small></h2>
          </div>
        </div>
        {!handoff && <GameExit label={exitLabel} onClick={() => action("exit")} />}
      </header>
      <div className="arcade-body" ref={body}>
        <div className="arcade-native">
          <button type="button" className="arcade-play" data-pad-default={!focusRow || undefined}
            onClick={() => action("play")}><span aria-hidden="true">▶</span>{featured.action}</button>
          <Metric id={id} change={change?.id === id ? change : null} rich={rich} frozen={launchValue} />
          <p className="arcade-native-place">{id === "road" ? L("Prie šio vairo.") : L("Prie biliardo stalo su Don Memu.")}</p>
        </div>
        <div className="arcade-columns">
          <div className="arcade-directory" ref={directory}>
            <h3 id="arcade-town-games">{L("Miesto žaidimai")}</h3>
            <div className="arcade-list" role="group" aria-labelledby="arcade-town-games">
              {TOWN_GAMES[id].map((row) => {
                const expanded = row === activeRow;
                const details = TOWN_DETAILS[row];
                return <div className="arcade-row" key={row} data-selected={expanded || undefined}>
                  <button type="button" data-game={row} aria-expanded={expanded} data-pad-default={row === focusRow || undefined}
                    onClick={(event) => {
                      if (event.detail === 0) return action("confirm", row);
                      if (compact && !expanded)
                        touchRow.current = { row, top: event.currentTarget.getBoundingClientRect().top };
                      action(expanded && compact ? "collapse" : "select", row);
                    }}>
                    <span className="arcade-row-title"><b lang={TL}>{details.title}</b><small>{details.helper}</small></span>
                    {compact && expanded && <DestinationPrint id={row} scale={1} />}
                    <span className="arcade-select-indicator" aria-hidden="true">
                      <i className="arcade-lamp" key={expanded ? selection : 0} data-pulse={expanded && selection > 0 || undefined} />
                      <span className="arcade-chevron">›</span>
                    </span>
                  </button>
                  {compact && expanded && <div className="arcade-inline"><TownDetail id={row} /></div>}
                </div>;
              })}
            </div>
          </div>
          {!compact && (activeRow
            ? <section className="arcade-destination" aria-labelledby="arcade-destination-title">
              <div className="arcade-destination-heading">
                <div>
                  <h3 id="arcade-destination-title" lang={TL}>{TOWN_DETAILS[activeRow].title}</h3>
                  <p className="arcade-subtitle">{TOWN_DETAILS[activeRow].helper}</p>
                </div>
                <DestinationPrint key={activeRow} id={activeRow} scale={rich ? 2 : 1} />
              </div>
              <TownDetail id={activeRow} />
            </section>
            : <div className="arcade-featured-print"><CabinetPrint cabinet={id} scale={rich ? 2 : 1} /></div>)}
        </div>
      </div>
    </section>
  </div>;
}
