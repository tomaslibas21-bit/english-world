// The town guide's card in the 3D town (game/coach.ts): one hint, when its thing first matters, low in the picture and
// out of the way of the task card, the map, the controls and the talk / enter prompt. It never takes the keys or
// blocks a tap on the town. Its colours are the game's own variables, so it follows a course's theme (styles.css
// `.coach`). The same words are listed under "Kaip žaisti?" (Panels.tsx Help: `coachWords`).
import { useEffect, useState } from "react";
import { useStore } from "../state/store";
import { coach, type CoachStep } from "../game/coach";
import { useRadio } from "../radio";
import { Icon, type IconName } from "./icons";
import { L } from "./i18n";

export const COACH_ICON: Record<CoachStep, IconName> = { walk: "walk", run: "next", jump: "chevronUp", talk: "mic", list: "clapper", car: "car", boat: "sunset", water: "drop", surf: "star", radio: "radio" };

/** A hint's title and what it says, with the keys on a computer or the on-screen controls on a phone. */
export function coachWords(step: CoachStep, touch: boolean): [string, string] {
  switch (step) {
    case "walk": return [L("Vaikščiok"), touch ? L("Vesk vairalazdę kairėje. Pirštu tempk vaizdą – apsidairysi.") : L("Rodyklės arba W A S D. Tempk pele – apsidairysi.")];
    case "run": return [L("Bėk"), touch ? L("Eidamas tiesiai pats pradedi bėgti risčia. Patrauk vairalazdę iki krašto – bėgsi greičiau.") : L("Eidamas tiesiai pats pradedi bėgti risčia. Laikyk Shift – bėgsi greičiau.")];
    case "jump": return [L("Pašok"), touch ? L("Mygtukas dešinėje – pašokti. Du kartus – salto, tris – aukštas dvigubas salto. Užšok ant suoliuko.") : L("Tarpas – pašokti. Du kartus – salto, tris – aukštas dvigubas salto. Užšok ant suoliuko.")];
    case "talk": return [L("Kalbėkis"), touch ? L("Prieik prie žmogaus ir bakstelėk „Kalbėti“. Užduoties kortelė rodo, pas ką eiti, o „Nuvesk mane“ nuveda.") : L("Prieik prie žmogaus ir spausk E. Užduoties kortelė rodo, pas ką eiti, o „Nuvesk mane“ nuveda.")];
    case "list": return [L("Visos situacijos"), L("Šis mygtukas dešinėje atveria visų situacijų sąrašą. Pasirink bet kurią – iškart atsidursi pokalbyje.")];
    case "car": return [L("Važiuok"), touch ? L("Prieik prie kabrioleto ir bakstelėk mygtuką – sėsi prie vairo. Vairalazdė vairuoja, STOP stabdo.") : L("Prieik prie kabrioleto ir spausk E – sėsi prie vairo. Rodyklės vairuoja, Tarpas stabdo, E – išlipti.")];
    case "boat": return [L("Plauk valtimi"), touch ? L("Prieik prie valties ir bakstelėk mygtuką – įlipsi. Vairalazdė vairuoja.") : L("Prieik prie valties ir spausk E – įlipsi. Rodyklės vairuoja, E – išlipti.")];
    case "water": return [L("Jūra"), touch ? L("Bristi galima tol, kol negilu, – toliau plauksi. Mygtukas su rodykle žemyn – panerti.") : L("Bristi galima tol, kol negilu, – toliau plauksi. Tarpas – panerti, Shift – plaukti greičiau.")];
    case "surf": return [L("Banglenčių pamoka"), touch ? L("Prie La Ola lentų paplūdimyje bakstelėk „Banglentė“ – Nayeli išmokys pagauti bangą. Ji siūlys ir pokalbio pabaigoje.") : L("Prie La Ola lentų paplūdimyje spausk E – Nayeli išmokys pagauti bangą. Ji siūlys ir pokalbio pabaigoje.")];
    case "radio": return [L("Radijas"), touch ? L("Radijo mygtukas dešinėje: kurso dainos, kol vaikštai.") : L("R arba radijo mygtukas dešinėje: kurso dainos, kol vaikštai.")];
  }
}

export function Guide({ visible, compact, photoDock = false }: { visible: boolean; compact: boolean; photoDock?: boolean }) {
  const c = useStore((s) => s.hud.coach);
  const touch = useStore((s) => s.hud.showTouch);
  const radioOn = useRadio((s) => s.on);
  // the radio's hint is done when the radio is switched on (by its button or R)
  useEffect(() => { if (radioOn) coach.did("radio"); }, [radioOn, c?.step]);
  return c && <GuideCard key={`${c.step}-${photoDock}`} {...c} visible={visible} touch={touch} compact={compact || photoDock} photoDock={photoDock} />;
}

function GuideCard({ step, ok, visible, touch, compact, photoDock }: { step: CoachStep; ok: boolean; visible: boolean; touch: boolean; compact: boolean; photoDock: boolean }) {
  const [expanded, setExpanded] = useState(false);
  if (!visible) return null;
  const [title, body] = coachWords(step, touch);
  const icon = <span className="coach-icon" aria-hidden><Icon name={ok ? "check" : COACH_ICON[step]} size={24} strokeWidth={2} /></span>;
  return (
    <div className={"coach" + (ok ? " ok" : "") + (compact ? " coach-compact" : "") + (photoDock ? " coach-photo-dock" : "")} role="status" aria-live="polite">
      {compact ? <button className="coach-toggle" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        {icon}<b>{title}</b><Icon name={expanded ? "chevronUp" : "chevronDown"} size={16} />
      </button> : icon}
      {(!compact || expanded) && <>
        <div className="coach-text">
          {!compact && <b>{title}</b>}
          <p>{body}</p>
        </div>
        <div className="coach-row">
          <button className="coach-skip" onClick={() => coach.finish()}>{L("Daugiau nerodyti")}</button>
          <button className="btn small coach-next" onClick={() => coach.next()}>{L("Gerai")}</button>
        </div>
      </>}
    </div>
  );
}
