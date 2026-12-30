import { useEffect, useState } from "react";
import { L } from "./i18n";

const GUARD = "ewTown";
/** Every way out of a screen (the X of a sheet or a talk, a small game's exit) carries the game pad's mark; three of them only a class. */
const WAYS = "[data-pad-back], .rs-x, .quest-close, .street-head button";

function onTop(e: HTMLElement) {
  const r = e.getBoundingClientRect(), at = r.width && r.height ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null;
  return !!at && e.contains(at);
}

/** Puts away what lies on top, by its own X. False: nothing is open. */
function putAway() {
  // (a word's card has no X: it goes as with Escape. The open menu folds by its own button)
  if (document.querySelector(".wpop")) {
    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    return true;
  }
  const ways = [...document.querySelectorAll<HTMLElement>(WAYS)].reverse().filter(onTop);
  const way = ways.find((e) => e.closest(".npc-info-card")) ?? ways[0] ?? document.querySelector<HTMLElement>(".toolbar.menu-open .ride-menu");
  way?.click();
  return !!way;
}

/** A page that was loaded anew in the town still has the town's extra step in its history: elsewhere Back needs no such step. */
export function dropBackStep() {
  if (history.state?.[GUARD]) history.back();
}

/** The phone's Back in the town: it puts away what is open, and from the street it leaves only when pressed twice. */
export function BackKey() {
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    let timer = 0;
    const step = () => { if (!history.state?.[GUARD]) history.pushState({ [GUARD]: true }, ""); };
    const stay = () => { clearTimeout(timer); setAsking(false); step(); };
    const back = () => {
      if (history.state?.[GUARD]) return;
      if (putAway()) { stay(); return; }
      setAsking(true);
      timer = window.setTimeout(stay, 4000);
    };
    step();
    window.addEventListener("popstate", back);
    window.addEventListener("pointerdown", stay, true);
    window.addEventListener("keydown", stay, true);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("popstate", back);
      window.removeEventListener("pointerdown", stay, true);
      window.removeEventListener("keydown", stay, true);
      dropBackStep();
    };
  }, []);
  return asking ? <div className="toasts" role="status" style={{ top: "42dvh", width: "max-content", maxWidth: "calc(100vw - 32px)" }}><div className="toast info"><div className="t-text"><b>{L("Paspausk „Atgal“ dar kartą, jei nori išeiti")}</b></div></div></div> : null;
}
