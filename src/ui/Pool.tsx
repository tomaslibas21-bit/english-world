import { useLayoutEffect, useRef } from "react";
import { Vector3 } from "three";
import type { Game } from "../game/Game";
import { game } from "../game/gameRef";
import { placePoolBubble, poolBubbleTail, type BubbleRect } from "../game/pool/bubble";
import { poolCalls, poolCallGloss, POOL_EXIT, type PoolCall } from "../game/pool/calls";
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
  const { speaker, text } = poolCalls[name];
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    const overlay = el.parentElement!;
    const headPoint = new Vector3(), ballPoint = new Vector3();
    let frame: number;
    const place = () => {
      const pool = (game as Game | null)?.pool;
      const anchor = pool?.cueAnchor(speaker, headPoint);
      if (pool && anchor) {
        const view = overlay.getBoundingClientRect();
        const screen = (point: Vector3) => ({ x: view.width * (1 + point.x) / 2, y: view.height * (1 - point.y) / 2 });
        const head = screen(anchor);
        const size = { width: el.offsetWidth, height: el.offsetHeight };
        const obstacles: BubbleRect[] = [];
        for (const hud of overlay.querySelectorAll(".pool-cue, .pool-aside, .pool-counter, .game-exit, .pool-help")) {
          const rect = hud.getBoundingClientRect();
          obstacles.push({ x: rect.x - view.x - 4, y: rect.y - view.y - 4, width: rect.width + 8, height: rect.height + 8 });
        }
        const projectedRadius = pool.projectBall(ballPoint);
        if (projectedRadius > 0) {
          const ball = screen(ballPoint);
          // Allow room for the tail as well as eight pixels of clear water around the ball.
          const radius = projectedRadius * view.height / 2 + 18;
          obstacles.push({ x: ball.x - radius, y: ball.y - radius, width: radius * 2, height: radius * 2 });
        }
        const sideways = view.height <= 490 && view.width > view.height
          && overlay.parentElement!.classList.contains("has-touch");
        const bubble = placePoolBubble(head, size, view, obstacles, sideways);
        const tail = poolBubbleTail(bubble, head, size);
        el.style.transform = `translate(${bubble.x}px, ${bubble.y}px)`;
        el.style.setProperty("--pool-tail-x", `${tail.x}px`);
        el.style.setProperty("--pool-tail-y", `${tail.y}px`);
        el.style.setProperty("--pool-tail-angle", `${tail.angle}rad`);
        el.dataset.side = bubble.side;
      }
      frame = requestAnimationFrame(place);
    };
    place();
    return () => cancelAnimationFrame(frame);
  }, [name, speaker]);
  return <div className="pool-call" ref={ref} data-call={name} data-speaker={speaker} role="status">
    <strong lang={TL}>{text}</strong><small lang={HL}>{poolCallGloss(name)}</small>
  </div>;
}

export function PoolOverlay({ touch }: { touch: boolean }) {
  const { cue, aside, rally, call, help, directionCredit, notice, canHit, pulse, personal, streak, result } = usePool();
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
    <div className="pool-overlay" data-rally={rally} onKeyDown={(e) => {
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
        {help && <div className="pool-help pool-instruction" data-help={help} data-direction-credit={directionCredit}>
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
