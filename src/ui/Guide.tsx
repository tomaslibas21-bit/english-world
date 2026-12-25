// The town guide's card in the 3D town (game/coach.ts): one hint, when its thing first matters, low in the picture and
// out of the way of the task card, the map, the controls and the talk / enter prompt. It never takes the keys or
// blocks a tap on the town. Its colours are the game's own variables, so it follows a course's theme (styles.css
// `.coach`). The same words are listed under "Kaip žaisti?" (Panels.tsx Help: `coachWords`).
import { useEffect, useState } from "react";
import { useStore, type HudState } from "../state/store";
import { coach, type CoachStep } from "../game/coach";
import { useRadio } from "../radio";
import { Icon, type IconName } from "./icons";
import { SURF_HINT_KEYS, SURF_HINT_TOUCH, SURF_LESSON } from "../content/surf-town";

export const COACH_ICON: Record<CoachStep, IconName> = { walk: "walk", run: "next", jump: "chevronUp", talk: "mic", list: "clapper", car: "car", boat: "sunset", water: "drop", surf: "star", radio: "radio" };

/** A hint's title and what it says, with the keys on a computer or the on-screen controls on a phone. */
export function coachWords(step: CoachStep, touch: boolean): [string, string] {
  switch (step) {
    case "walk": return ["Vaikščiok", touch ? "Vesk vairalazdę kairėje. Pirštu tempk vaizdą – apsidairysi." : "Rodyklės arba W A S D. Tempk pele – apsidairysi."];
    case "run": return ["Bėk", touch ? "Kai eini tiesiai, savaime pradedi bėgti risčia. Patrauk vairalazdę iki krašto – bėgsi greičiau." : "Kai eini tiesiai, savaime pradedi bėgti risčia. Laikyk Shift – bėgsi greičiau."];
    case "jump": return ["Pašok", touch ? "Mygtukas dešinėje – pašokti. Du kartus – salto, tris – aukštas dvigubas salto. Užšok ant suoliuko." : "Tarpas – pašokti. Du kartus – salto, tris – aukštas dvigubas salto. Užšok ant suoliuko."];
    case "talk": return ["Kalbėkis", touch ? "Prieik prie žmogaus ir bakstelėk „Kalbėti“. Užduoties kortelė rodo, pas ką eiti, o „Nuvesk mane“ nuveda." : "Prieik prie žmogaus ir spausk E. Užduoties kortelė rodo, pas ką eiti, o „Nuvesk mane“ nuveda."];
    case "list": return ["Visos situacijos", "Šis mygtukas dešinėje atveria visų situacijų sąrašą. Pasirink bet kurią – iškart atsidursi pokalbyje."];
    case "car": return ["Važiuok", touch ? "Prieik prie kabrioleto ir bakstelėk mygtuką – sėsi prie vairo. Vairalazdė vairuoja, STOP stabdo." : "Prieik prie kabrioleto ir spausk E – sėsi prie vairo. Rodyklės vairuoja, Tarpas stabdo, E – išlipti."];
    case "boat": return ["Plauk valtimi", touch ? "Prieik prie valties ir bakstelėk mygtuką – įlipsi. Vairalazdė vairuoja." : "Prieik prie valties ir spausk E – įlipsi. Rodyklės vairuoja, E – išlipti."];
    case "water": return ["Jūra", touch ? "Bristi galima tol, kol negilu. Giliau jau plauksi. Mygtukas su rodykle žemyn – panerti." : "Bristi galima tol, kol negilu. Giliau jau plauksi. Tarpas – panerti, Shift – plaukti greičiau."];
    case "surf": return [SURF_LESSON.lt, (touch ? SURF_HINT_TOUCH : SURF_HINT_KEYS).lt];
    case "radio": return ["Radijas", touch ? "Radijo mygtukas dešinėje: kurso dainos, kol vaikštai." : "R arba radijo mygtukas dešinėje: kurso dainos, kol vaikštai."];
  }
}

export function Guide({ visible, portrait, walking, namedTalk, photoDock = false }: { visible: boolean; portrait: boolean; walking: boolean; namedTalk: boolean; photoDock?: boolean }) {
  const c = useStore((s) => s.hud.coach);
  const touch = useStore((s) => s.hud.showTouch);
  const radioOn = useRadio((s) => s.on);
  // the radio's hint is done when the radio is switched on (by its button or R)
  useEffect(() => { if (radioOn) coach.did("radio"); }, [radioOn, c?.step]);
  if (!c) return null;
  const { step } = c;
  const compact = photoDock || portrait && ((namedTalk && (walking || (step !== "walk" && step !== "list")))
    || (walking && (step === "run" || step === "jump" || step === "radio")));
  return <GuideCard key={`${step}-${photoDock}`} c={c} visible={visible} touch={touch} compact={compact} photoDock={photoDock} />;
}

function GuideCard({ c, visible, touch, compact, photoDock }: { c: NonNullable<HudState["coach"]>; visible: boolean; touch: boolean; compact: boolean; photoDock: boolean }) {
  const [expanded, setExpanded] = useState(false);
  if (!visible) return null;
  const [title, body] = coachWords(c.step, touch);
  const icon = <span className="coach-icon" aria-hidden><Icon name={c.ok ? "check" : COACH_ICON[c.step]} size={24} strokeWidth={2} /></span>;
  return (
    <div className={"coach" + (c.ok ? " ok" : "") + (compact ? " coach-compact" : "") + (photoDock ? " coach-photo-dock" : "")} role="status" aria-live="polite">
      {compact ? <>
        <button className="coach-toggle" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {icon}<b>{title}</b><Icon name={expanded ? "chevronUp" : "chevronDown"} size={14} />
        </button>
        {expanded && <p className="coach-body">{body}</p>}
      </> : <>{icon}<div className="coach-text"><b>{title}</b><p>{body}</p></div></>}
      {(!photoDock || expanded) && <div className="coach-row">
        <button className="coach-skip" onClick={() => coach.finish()}>Daugiau nerodyti</button>
        <button className="btn small coach-next" onClick={() => coach.next()}>Gerai</button>
      </div>}
    </div>
  );
}
