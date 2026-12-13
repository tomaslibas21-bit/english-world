import { NPCS } from "../content/npcs";
import { SITUATION_BY_ID } from "../content/situations/catalog";
import type { Progress } from "../state/progress";
import type { HudState } from "../state/store";
import { Icon } from "./icons";
import { ObjectiveArrow } from "./ObjectiveArrow";
import "./firstPassport.css";

const PASSPORT = "s65a-passport";

/** Keep this first invitation independent of the walk coach, task timer and phone orientation.
 * Leaving the scene early does not count as finishing the exchange. */
export function firstPassport(hud: HudState, progress: Progress) {
  return hud.minimap.zone === "airport" && hud.objective?.sitId === PASSPORT
    && !hud.objective.followUp && !progress.sits[PASSPORT]?.completions;
}

export function FirstPassport({ hud, label, onWalk }: { hud: HudState; label: string; onWalk: () => void }) {
  const { dist, angle } = hud.objective!;
  const sit = SITUATION_BY_ID[PASSPORT];
  const atCounter = hud.prompt?.kind === "talk" && dist !== null && dist <= 2;
  return (
    <div className="objective-card first-passport" data-pad-aux>
      <div className="passport-heading">
        <strong>{sit.topic.lt}</strong>
        <span>{NPCS[sit.npc].name}</span>
      </div>
      <div className="passport-route">
        {dist !== null && <span className="dist">{angle !== null && <ObjectiveArrow angle={angle} />}{dist} m</span>}
        {!hud.walking && !atCounter && <button className="btn small" title="G" onClick={onWalk}>
          <Icon name="walk" size={17} /> {label}
        </button>}
      </div>
    </div>
  );
}
