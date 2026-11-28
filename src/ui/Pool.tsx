import { useLayoutEffect, useRef } from "react";
import { Vector3 } from "three";
import type { Game } from "../game/Game";
import { game } from "../game/gameRef";
import { poolCalls, POOL_EXIT, type PoolCall } from "../game/pool/calls";
import { usePool } from "../game/pool/store";
import { POOL_SITUATION } from "../game/world/pool";
import { Icon } from "./icons";
import { HL, L, TL } from "./i18n";
import { FeedbackBadge } from "./kit/FeedbackBadge";
import { GameExit } from "./kit/GameExit";
import { GlossLine } from "./kit/GlossLine";
import { PhraseSave } from "./kit/PhraseSave";
import { ScoreCard, ScoreNumber } from "./kit/ScoreCard";
import "./pool.css";

const helpText = {
  timing: L("Atmušk, kai kamuolys leidžiasi pas tave."),
  wrong: L("Šitas buvo kitam vaikui."),
} as const;
const source = { situationId: POOL_SITUATION };

function CallBubble({ name }: { name: PoolCall }) {
  const { speaker, text, en, lt } = poolCalls[name];
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    const point = new Vector3();
    let frame: number;
    const place = () => {
      const anchor = (game as Game | null)?.pool?.cueAnchor(speaker, point);
      if (anchor) {
        const width = document.documentElement.clientWidth, edge = el.offsetWidth / 2 + 10;
        const center = Math.max(edge, Math.min(width - edge, width * (1 + anchor.x) / 2));
        el.style.left = `${center}px`;
        el.style.top = `max(calc(102px + env(safe-area-inset-top)), ${(1 - anchor.y) * 50}%)`;
        el.style.setProperty("--pool-tail", `${Math.max(14, Math.min(el.offsetWidth - 14, width * (1 + anchor.x) / 2 - center + el.offsetWidth / 2))}px`);
      }
      frame = requestAnimationFrame(place);
    };
    place();
    return () => cancelAnimationFrame(frame);
  }, [speaker]);
  return <div className="pool-call" ref={ref} data-call={name} data-speaker={speaker} role="status">
    <strong lang={TL}>{text}</strong><small lang={HL}>{HL === "lt" ? lt : en}</small>
  </div>;
}

export function PoolOverlay({ touch }: { touch: boolean }) {
  const { cue, aside, call, help, notice, canHit, pulse, personal, streak, result } = usePool();
  if (result) return (
    <ScoreCard title={L("Kamuolys ore")} review={result.review}
      ratio={(result.learnerHits + result.directions) / Math.max(1, result.directionCalls * 2)}
      rows={[
        { label: L("Geriausia serija"), value: <><ScoreNumber value={result.best} /> {L("Iš eilės").toLocaleLowerCase(HL)}</> },
        { label: L("Tavo smūgiai"), value: result.learnerHits },
        { label: L("Nurodymai"), value: `${result.directions}/${result.directionCalls}` },
      ]}
      phrases={{ label: L("Frazių kortelės"), count: result.cards }}
      again={{ label: L("Žaisti dar kartą"), run: () => game?.modeAction("pool", "again") }}
      done={{ label: POOL_EXIT, run: () => game?.modeExit() }}
    />
  );

  return (
    <div className="pool-overlay" onKeyDown={(e) => {
      if (e.key === " " && (e.target as HTMLElement).closest(".game-exit")) e.stopPropagation();
    }}>
      <GameExit corner label={POOL_EXIT} onClick={() => game?.modeExit()} lang={HL} />
      <div className="pool-top">
        <div className="pool-counter" data-pulse={pulse} lang={HL}>
          {L("Kamuolys ore")} <b>{streak}</b>
          {personal && <FeedbackBadge correct />}
        </div>
        <div className="pool-cues">
          {cue && <div className="pool-cue phrase-save-row" data-line={cue.key} lang={TL}><GlossLine sentence={cue.sentence} gloss source={source} /><PhraseSave sentence={cue.sentence} {...source} /></div>}
          {aside && <div className="pool-aside phrase-save-row" data-line={aside.key} lang={TL}><GlossLine sentence={aside.sentence} gloss source={source} /><PhraseSave sentence={aside.sentence} {...source} /></div>}
        </div>
      </div>
      {call && <CallBubble name={call} />}
      <div className="pool-help-stack" lang={HL}>
        {help && <div className="pool-help pool-instruction" data-help={help}>
          {!touch && <span className="pool-keys"><kbd>← ↑ ↓ →</kbd><kbd>W A S D</kbd></span>}
          <span className="pool-help-target">
            {touch ? <Icon name="chevronUp" size={19} /> : <kbd>{L("Tarpas")}</kbd>}
            {helpText.timing}
          </span>
        </div>}
        <div className="pool-help-slot" aria-live="polite">
          {notice && <div className="pool-help" data-help={notice}>{helpText[notice]}</div>}
          {!touch && !notice && canHit && <kbd className="pool-ready">{L("Tarpas")}</kbd>}
        </div>
      </div>
      {touch && (
        <button type="button" className="jump-btn pool-hit" data-pad-skip data-can-hit={canHit} aria-label={helpText.timing}
          onPointerDown={(e) => { if (e.button === 0) { e.preventDefault(); game?.jump(); } }}
          onClick={(e) => { if (e.detail === 0) game?.jump(); }}>
          <Icon name="chevronUp" size={34} strokeWidth={2.5} />
        </button>
      )}
    </div>
  );
}
